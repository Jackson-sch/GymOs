"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createNotification } from "./notification-actions";
import { sendEmailWithLog } from "@/lib/email";
import { sendSMSWithLog } from "@/lib/sms";
import { ClassReminderEmail } from "@/components/emails/ClassReminderEmail";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { getConfig } from "@/lib/config";
import React from "react";
import { serialize } from "@/lib/utils";
import { requireTenant, tenantWhere } from "@/lib/security";
import { evaluateClassBookingEligibility } from "@/lib/class-booking-rules";

export async function getBookings(classId?: string, memberId?: string) {
  const tenant = await requireTenant();
  return await prisma.classBooking.findMany({
    where: {
      ...(classId && { classId }),
      ...(memberId && { memberId }),
      class: tenantWhere(tenant),
    },
    include: { class: true, member: true },
    orderBy: { bookedAt: "desc" },
  });
}

export async function getBookingById(id: string) {
  const tenant = await requireTenant();
  return await prisma.classBooking.findFirst({
    where: { id, class: tenantWhere(tenant) },
    include: { class: true, member: true },
  });
}

export async function createBooking(data: { classId: string; memberId: string }) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  if (tenant.role === "MEMBER") {
    const member = await prisma.member.findUnique({ where: { userId: tenant.user.id } });
    if (!member || member.id !== data.memberId) {
      return { success: false, error: "No tienes permiso para reservar en nombre de otro socio" };
    }
  }

  const [classData, member] = await Promise.all([
    prisma.class.findFirst({
      where: { id: data.classId, ...orgFilter },
      include: {
        _count: { select: { bookings: { where: { status: "CONFIRMED" } } } },
      },
    }),
    prisma.member.findFirst({
      where: { id: data.memberId, ...orgFilter },
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          orderBy: { endDate: "desc" },
          take: 1,
          include: { plan: { select: { allowedClasses: true, totalSessions: true } } },
        },
      },
    }),
  ]);

  if (!classData) {
    return { success: false, error: "Clase no encontrada" };
  }

  if (!member) {
    return { success: false, error: "Socio no encontrado en tu organización" };
  }

  const activeMembership = member.memberships[0] ?? null;
  const eligibility = evaluateClassBookingEligibility({
    classStatus: classData.status,
    classStartTime: classData.startTime,
    now: new Date(),
    memberStatus: member.status,
    membership: activeMembership
      ? {
          status: activeMembership.status,
          endDate: activeMembership.endDate,
          remainingSessions: activeMembership.remainingSessions,
          plan: {
            allowedClasses: activeMembership.plan.allowedClasses,
            totalSessions: activeMembership.plan.totalSessions,
          },
        }
      : null,
  });

  if (!eligibility.allowed) {
    return { success: false, error: eligibility.reason };
  }

  const existing = await prisma.classBooking.findUnique({
    where: { classId_memberId: { classId: data.classId, memberId: data.memberId } },
  });

  if (existing && existing.status !== "CANCELLED") {
    return {
      success: false,
      error:
        existing.status === "WAITLISTED"
          ? "Ya estás en lista de espera para esta clase"
          : "Ya tienes una reserva confirmada para esta clase",
    };
  }

  const isWaitlist = classData._count.bookings >= classData.maxCapacity;
  const nextStatus = isWaitlist ? "WAITLISTED" : "CONFIRMED";

  if (existing) {
    await prisma.classBooking.update({
      where: { id: existing.id },
      data: { status: nextStatus, bookedAt: new Date() },
    });
  } else {
    await prisma.classBooking.create({
      data: {
        classId: data.classId,
        memberId: data.memberId,
        status: nextStatus,
      },
    });
  }

  if (isWaitlist) {
    await createNotification(
      data.memberId,
      "Lista de Espera",
      `Estás en lista de espera para ${classData.name}. Te avisaremos si se libera un cupo.`,
      "INFO"
    );

    revalidatePath("/classes");
    revalidatePath("/portal/classes");
    return { success: true, message: "Te has unido a la lista de espera" };
  }

  // 4. Enviar Confirmación (Email y SMS)
  try {
    const fullClass = await prisma.class.findUnique({
      where: { id: data.classId },
      include: { trainer: true }
    });

    if (fullClass && member.email) {
      const [gymName, gymLogo] = await Promise.all([
        getConfig("GYM_NAME"),
        getConfig("GYM_LOGO"),
      ]);

      // Email
      await sendEmailWithLog({
        to: member.email,
        subject: `Reserva Confirmada: ${fullClass.name}`,
        react: React.createElement(ClassReminderEmail, {
          memberName: member.fullName,
          className: fullClass.name,
          trainerName: fullClass.trainer.fullName,
          startTime: format(fullClass.startTime, "PPPP p", { locale: es }),
          gymName: gymName || undefined,
          gymLogo: gymLogo || undefined,
        }),
        text: `¡Reserva Confirmada! Te esperamos en ${fullClass.name} con ${fullClass.trainer.fullName} hoy a las ${format(fullClass.startTime, "p", { locale: es })}.`
      }, data.memberId, "SUCCESS");

      // SMS
      if (member.phone) {
        await sendSMSWithLog({
          to: member.phone,
          body: `GymOS: Reserva confirmada para ${fullClass.name} hoy a las ${format(fullClass.startTime, "p", { locale: es })}. ¡Te esperamos!`
        }, data.memberId, "SUCCESS");
      }
    }
  } catch (notifError) {
    console.error("Error sending booking notifications:", notifError);
  }
  
  revalidatePath("/classes");
  return { success: true };
}

export async function cancelBooking(id: string) {
  const tenant = await requireTenant();
  const existing = await prisma.classBooking.findFirst({ 
    where: { id, class: tenantWhere(tenant) },
    include: { class: true, member: true }
  });
  
  if (!existing) {
    return { success: false, error: "Reserva no encontrada" };
  }

  if (tenant.role === "MEMBER" && existing.member.userId !== tenant.user.id) {
    return { success: false, error: "No tienes permiso para cancelar esta reserva" };
  }
  
  await prisma.classBooking.update({
    where: { id },
    data: { status: "CANCELLED" },
  });

  // Si era una reserva confirmada, buscar el siguiente en la lista de espera
  if (existing.status === "CONFIRMED") {
    const nextInLine = await prisma.classBooking.findFirst({
      where: {
        classId: existing.classId,
        status: "WAITLISTED"
      },
      orderBy: { bookedAt: "asc" }
    });

    if (nextInLine) {
      await prisma.classBooking.update({
        where: { id: nextInLine.id },
        data: { status: "CONFIRMED" }
      });

      await createNotification(
        nextInLine.memberId,
        "Cupo Confirmado",
        `¡Buenas noticias! Se ha liberado un cupo para ${existing.class.name} y tu reserva ha sido confirmada automáticamente.`,
        "SUCCESS"
      );
    }
  }
  
  revalidatePath("/classes");
  return { success: true };
}

export async function markAttended(id: string) {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER", "RECEPTIONIST"]);
  const existing = await prisma.classBooking.findFirst({ where: { id, class: tenantWhere(tenant) } });
  if (!existing) return { success: false, error: "Reserva no encontrada" };

  await prisma.classBooking.update({
    where: { id },
    data: { status: "ATTENDED" },
  });
  
  revalidatePath("/classes");
  return { success: true };
}

export async function markNoShow(id: string) {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER", "RECEPTIONIST"]);
  const existing = await prisma.classBooking.findFirst({ where: { id, class: tenantWhere(tenant) } });
  if (!existing) return { success: false, error: "Reserva no encontrada" };

  await prisma.classBooking.update({
    where: { id },
    data: { status: "NO_SHOW" },
  });
  
  revalidatePath("/classes");
  return { success: true };
}