"use server";

import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { serialize } from "@/lib/utils";
import { capitalizeProperName } from "@/lib/formats";
import { SAAS_PLANS, SAAS_TIER_LIMITS } from "@/lib/saas-plans";
import { addDays } from "date-fns";
import crypto from "node:crypto";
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

function slugifyGymName(input: string): string {
  const base = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "gym";
}

const publicGymRegistrationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "Ingresa tu nombre completo (mínimo 3 caracteres)")
    .transform(capitalizeProperName),
  gymName: z
    .string()
    .trim()
    .min(2, "Ingresa el nombre de tu gimnasio")
    .transform(capitalizeProperName),
  email: z.email({ message: "Ingresa un correo electrónico válido" }),
  phone: z.string().trim().min(6, "Ingresa un número de teléfono válido"),
  password: z.string().min(6, "La clave de acceso debe tener al menos 6 caracteres"),
  planTier: z.enum(["STARTER", "PRO", "ENTERPRISE"]).default("PRO"),
});

export async function registerPublicGymAction(
  data: z.infer<typeof publicGymRegistrationSchema>
) {
  let createdAuthUserId: string | null = null;
  const admin = createAdminClient();

  try {
    const parsed = publicGymRegistrationSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Revisa los datos ingresados.",
      };
    }

    const validated = parsed.data;
    const cleanEmail = validated.email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true },
    });

    if (existingUser) {
      return {
        success: false,
        error: "Este correo ya está registrado. Inicia sesión para acceder a tu panel.",
      };
    }

    const baseSlug = slugifyGymName(validated.gymName);
    let slug = baseSlug;
    const existingSlug = await prisma.organization.findFirst({
      where: {
        OR: [{ slug }, { subdomain: slug }],
      },
      select: { id: true },
    });

    if (existingSlug) {
      slug = `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`;
    }

    const tierLimits = SAAS_TIER_LIMITS[validated.planTier];
    const planMeta = SAAS_PLANS.find((p) => p.tier === validated.planTier);

    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password: validated.password,
      email_confirm: true,
      user_metadata: {
        name: validated.fullName,
        role: "ADMIN",
      },
    });

    if (authError || !authData.user) {
      return {
        success: false,
        error:
          authError?.message ||
          "No se pudo crear tu cuenta de acceso. Verifica si el correo ya existe.",
      };
    }

    createdAuthUserId = authData.user.id;

    const organization = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: validated.gymName,
          slug,
          subdomain: slug,
          email: cleanEmail,
          phone: validated.phone,
          planTier: validated.planTier,
          maxMembers: tierLimits.maxMembers,
          maxTrainers: tierLimits.maxTrainers,
          monthlyPrice: tierLimits.monthlyPrice,
          isActive: true,
        },
      });

      const branch = await tx.branch.create({
        data: {
          organizationId: org.id,
          name: "Sede Principal",
          slug: "sede-principal",
          phone: validated.phone,
          email: cleanEmail,
          isActive: true,
        },
      });

      await tx.user.create({
        data: {
          id: authData.user.id,
          email: cleanEmail,
          name: validated.fullName,
          role: "ADMIN",
          organizationId: org.id,
          branchId: branch.id,
          isActive: true,
          mustChangePassword: false,
        },
      });

      return org;
    });

    return {
      success: true,
      message: `¡${organization.name} ya está listo en GymOS con el plan ${planMeta?.name || validated.planTier}!`,
      data: {
        organizationName: organization.name,
        slug: organization.slug,
        planTier: validated.planTier,
        planName: planMeta?.name || validated.planTier,
        monthlyPrice: tierLimits.monthlyPrice,
        email: cleanEmail,
        adminName: validated.fullName,
      },
    };
  } catch (error: any) {
    if (createdAuthUserId) {
      await admin.auth.admin.deleteUser(createdAuthUserId).catch(() => {});
    }
    return {
      success: false,
      error: error?.message || "No se pudo completar el registro de tu gimnasio.",
    };
  }
}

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
