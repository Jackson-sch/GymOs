"use server";

import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { serialize } from "@/lib/utils";
import { capitalizeProperName } from "@/lib/formats";
import { addDays } from "date-fns";
import { z } from "zod";

const publicRegistrationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "El nombre completo es muy corto")
    .transform(capitalizeProperName),
  email: z.email({ message: "Correo electrónico no válido" }),
  phone: z.string().min(6, "Número de teléfono no válido"),
  dni: z.string().min(6, "DNI/Documento no válido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  planId: z.string().optional(),
});

export async function getPublicPlansAction() {
  try {
    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { price: "asc" },
    });
    return { success: true, data: serialize(plans) };
  } catch {
    return { success: false, error: "Error al cargar planes disponibles" };
  }
}

export async function registerPublicMemberAction(
  data: z.infer<typeof publicRegistrationSchema>
) {
  let createdAuthUserId: string | null = null;
  const admin = createAdminClient();

  try {
    const validated = publicRegistrationSchema.parse(data);
    const cleanEmail = validated.email.trim().toLowerCase();

    const existingMember = await prisma.member.findFirst({
      where: {
        OR: [{ email: cleanEmail }, { dni: validated.dni }],
      },
    });

    if (existingMember) {
      return {
        success: false,
        error: "Ya existe un socio registrado con este correo o DNI en el sistema.",
      };
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });
    if (existingUser) {
      return {
        success: false,
        error: "Este correo ya está registrado. Inicia sesión en el portal.",
      };
    }

    const plan = validated.planId
      ? await prisma.plan.findUnique({ where: { id: validated.planId } })
      : null;

    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password: validated.password,
      email_confirm: true,
      user_metadata: {
        name: validated.fullName,
        role: "MEMBER",
      },
    });

    if (authError || !authData.user) {
      return {
        success: false,
        error: authError?.message || "No se pudo crear la cuenta de usuario.",
      };
    }

    createdAuthUserId = authData.user.id;

    await prisma.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: authData.user.id,
          email: cleanEmail,
          name: validated.fullName,
          role: "MEMBER",
          organizationId: plan?.organizationId ?? null,
          isActive: true,
          mustChangePassword: false,
        },
      });

      const member = await tx.member.create({
        data: {
          fullName: validated.fullName,
          email: cleanEmail,
          phone: validated.phone,
          dni: validated.dni,
          status: "ACTIVE",
          userId: authData.user.id,
          organizationId: plan?.organizationId ?? null,
        },
      });

      if (plan) {
        const now = new Date();
        await tx.membership.create({
          data: {
            memberId: member.id,
            planId: plan.id,
            startDate: now,
            endDate: addDays(now, plan.durationDays),
            status: "PENDING",
            price: plan.price,
          },
        });
      }
    });

    return {
      success: true,
      message: "¡Registro exitoso! Bienvenido a la plataforma digital de GymOS.",
    };
  } catch (error: any) {
    if (createdAuthUserId) {
      await admin.auth.admin.deleteUser(createdAuthUserId).catch(() => {});
    }
    return {
      success: false,
      error: error.message || "Error en el procesamiento del registro público",
    };
  }
}
