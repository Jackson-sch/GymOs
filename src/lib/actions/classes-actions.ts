"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireTenant, tenantWhere } from "@/lib/security";
import { serialize } from "@/lib/utils";
import { createAuditLog } from "@/lib/audit";
import { createNotification } from "@/lib/actions/notification-actions";
import { generateClassOccurrences, isLateCancellation } from "@/lib/class-recurrence";
import {
  evaluateClassBookingEligibility,
  hasScheduleOverlap,
} from "@/lib/class-booking-rules";
import type { Prisma, ClassStatus, BookingStatus } from "@prisma/client";

// --- CLASES ---
export async function getClassesAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const classes = await prisma.class.findMany({
      where: tenantWhere(tenant),
      include: {
        trainer: true,
        _count: { select: { bookings: true } }
      },
      orderBy: { startTime: "asc" }
    });
    return { success: true, data: serialize(classes) };
  } catch (error) {
    return { success: false, error: "Error al cargar clases" };
  }
}

export interface ClassInput {
  name: string;
  description?: string | null;
  startTime: string | Date;
  durationMins: string | number;
  maxCapacity: string | number;
  trainerId: string;
  location?: string | null;
  status?: ClassStatus | string;
  isRecurring?: boolean;
  recurrenceWeeks?: string | number;
  recurrenceDays?: number[];
}

export async function createClassAction(data: ClassInput) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const trainer = await prisma.trainer.findFirst({
      where: { id: data.trainerId, ...tenantWhere(tenant) },
      select: { id: true, organizationId: true, branchId: true },
    });
    if (!trainer) {
      return { success: false, error: "Entrenador no encontrado en tu organización" };
    }
    const orgId = trainer.organizationId ?? tenant.organizationId ?? null;
    const branchId = trainer.branchId ?? tenant.branchId ?? null;

    const duration = typeof data.durationMins === "string" ? parseInt(data.durationMins) : data.durationMins;
    const capacity = typeof data.maxCapacity === "string" ? parseInt(data.maxCapacity) : data.maxCapacity;
    const startDate = new Date(data.startTime);

    if (isNaN(duration) || isNaN(capacity)) {
      return { success: false, error: "Duración o capacidad inválida" };
    }

    if (isNaN(startDate.getTime())) {
      return { success: false, error: "Fecha y hora inválida" };
    }

    const isRecurring = Boolean(
      data.isRecurring && (data.recurrenceWeeks || data.recurrenceDays?.length)
    );
    const weeks =
      typeof data.recurrenceWeeks === "string"
        ? parseInt(data.recurrenceWeeks || "1", 10)
        : (data.recurrenceWeeks ?? 1);

    const occurrences = isRecurring
      ? generateClassOccurrences({
          startTime: startDate,
          durationMins: duration,
          recurrenceWeeks: Number.isFinite(weeks) ? weeks : 1,
          recurrenceDays: data.recurrenceDays,
        })
      : [
          {
            startTime: startDate,
            endTime: new Date(startDate.getTime() + duration * 60000),
            index: 0,
            total: 1,
          },
        ];

    if (occurrences.length === 0) {
      return { success: false, error: "No se generaron sesiones válidas para las fechas indicadas" };
    }

    const minStart = occurrences.reduce(
      (min, o) => (o.startTime < min ? o.startTime : min),
      occurrences[0].startTime
    );
    const maxEnd = occurrences.reduce(
      (max, o) => (o.endTime > max ? o.endTime : max),
      occurrences[0].endTime
    );

    const existingTrainerClasses = await prisma.class.findMany({
      where: {
        trainerId: data.trainerId,
        status: { not: "CANCELLED" },
        startTime: { lt: maxEnd },
        endTime: { gt: minStart },
      },
      select: { id: true, name: true, startTime: true, endTime: true },
    });

    for (const occ of occurrences) {
      const conflict = existingTrainerClasses.find((cls) =>
        hasScheduleOverlap(occ.startTime, occ.endTime, cls.startTime, cls.endTime)
      );
      if (conflict) {
        return {
          success: false,
          error: `El entrenador ya tiene la clase "${conflict.name}" en ese horario`,
        };
      }
    }

    if (isRecurring) {
      const createdClasses = await prisma.$transaction(
        occurrences.map((occ) =>
          prisma.class.create({
            data: {
              name: data.name,
              description: data.description,
              startTime: occ.startTime,
              endTime: occ.endTime,
              durationMins: duration,
              maxCapacity: capacity,
              trainerId: data.trainerId,
              location: data.location || "Sala Principal",
              status: "SCHEDULED",
              isRecurring: true,
              recurrence: {
                index: occ.index,
                total: occ.total,
                days: data.recurrenceDays ?? [],
              },
              organizationId: orgId,
              branchId,
            },
          })
        )
      );

      revalidatePath("/classes");
      return {
        success: true,
        data: serialize(createdClasses[0]),
        count: createdClasses.length,
      };
    }

    // Creación Individual (Estándar)
    const endTime = occurrences[0].endTime;
    const newClass = await prisma.class.create({
      data: {
        name: data.name,
        description: data.description,
        startTime: startDate,
        endTime: endTime,
        durationMins: duration,
        maxCapacity: capacity,
        trainerId: data.trainerId,
        location: data.location || "Sala Principal",
        status: "SCHEDULED",
        organizationId: orgId,
        branchId,
      }
    });

    revalidatePath("/classes");
    return { success: true, data: serialize(newClass) };
  } catch (error) {
    console.error("Error al crear clase:", error);
    return { success: false, error: "Error al crear clase en la base de datos" };
  }
}

export async function updateClassAction(id: string, data: ClassInput) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existingClass = await prisma.class.findFirst({ where: { id, ...tenantWhere(tenant) } });
    if (!existingClass) return { success: false, error: "Clase no encontrada" };

    const duration = typeof data.durationMins === 'string' ? parseInt(data.durationMins) : data.durationMins;
    const capacity = typeof data.maxCapacity === 'string' ? parseInt(data.maxCapacity) : data.maxCapacity;
    const date = new Date(data.startTime);

    if (isNaN(duration) || isNaN(capacity)) {
      return { success: false, error: "Duración o capacidad inválida" };
    }

    if (isNaN(date.getTime())) {
      return { success: false, error: "Fecha y hora inválida" };
    }

    const endTime = new Date(date.getTime() + duration * 60000);

    const updatedClass = await prisma.class.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        startTime: date,
        endTime: endTime,
        durationMins: duration,
        maxCapacity: capacity,
        trainerId: data.trainerId,
        location: data.location,
        status: data.status as ClassStatus | undefined
      }
    });
    revalidatePath("/classes");
    return { success: true, data: serialize(updatedClass) };
  } catch (error) {
    console.error("Error al actualizar clase:", error);
    return { success: false, error: "Error al actualizar clase en la base de datos" };
  }
}

export async function completeClassAction(id: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const existingClass = await prisma.class.findFirst({ where: { id, ...tenantWhere(tenant) } });
    if (!existingClass) return { success: false, error: "Clase no encontrada" };
    
    const result = await prisma.class.update({
      where: { id },
      data: { status: "COMPLETED" }
    });

    revalidatePath("/classes");
    revalidatePath(`/trainers/${result.trainerId}`);
    return { success: true, data: serialize(result) };
  } catch (error) {
    console.error("Error completing class:", error);
    return { success: false, error: "No se pudo finalizar la clase" };
  }
}

export async function deleteClassAction(id: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existingClass = await prisma.class.findFirst({ where: { id, ...tenantWhere(tenant) } });
    if (!existingClass) return { success: false, error: "Clase no encontrada" };

    await prisma.class.delete({ where: { id } });
    revalidatePath("/classes");
    return { success: true };
  } catch (error) {
    return { success: false, error: "No se pudo eliminar la clase" };
  }
}

export async function getClassDetailWithBookingsAction(classId: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const gymClass = await prisma.class.findFirst({
      where: { id: classId, ...tenantWhere(tenant) },
      include: {
        trainer: true,
        bookings: {
          include: {
            member: {
              select: {
                id: true,
                fullName: true,
                photo: true,
                dni: true
              }
            }
          },
          orderBy: { bookedAt: "desc" }
        }
      }
    });

    if (!gymClass) return { success: false, error: "Clase no encontrada" };
    return { success: true, data: serialize(gymClass) };
  } catch (error) {
    return { success: false, error: "Error al obtener detalle de la clase" };
  }
}

// --- RESERVAS (BOOKINGS) ---

async function promoteNextWaitlistedBooking(
  tx: Prisma.TransactionClient,
  classId: string
) {
  const nextInLine = await tx.classBooking.findFirst({
    where: { classId, status: "WAITLISTED" },
    orderBy: { bookedAt: "asc" },
  });
  if (!nextInLine) return null;

  return await tx.classBooking.update({
    where: { id: nextInLine.id },
    data: { status: "CONFIRMED" },
  });
}

async function transitionBookingStatus(
  bookingId: string,
  targetStatus: BookingStatus
) {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST", "TRAINER"]);
  const orgFilter = tenantWhere(tenant);

  const txResult = await prisma.$transaction(async (tx) => {
    const existing = await tx.classBooking.findFirst({
      where: { id: bookingId, class: orgFilter },
      include: { class: true },
    });
    if (!existing) {
      throw new Error("Reserva no encontrada");
    }

    await tx.classBooking.update({
      where: { id: bookingId },
      data: { status: targetStatus },
    });

    const promoted =
      existing.status === "CONFIRMED" && targetStatus === "CANCELLED"
        ? await promoteNextWaitlistedBooking(tx, existing.classId)
        : null;

    const lateCancellation =
      targetStatus === "CANCELLED"
        ? isLateCancellation(existing.class.startTime, new Date())
        : false;

    return { existing, promoted, lateCancellation };
  });

  if (txResult.promoted) {
    await createNotification(
      txResult.promoted.memberId,
      "Cupo Confirmado",
      `¡Buenas noticias! Se liberó un cupo para ${txResult.existing.class.name} y tu reserva fue confirmada automáticamente.`,
      "SUCCESS"
    );
  }

  if (targetStatus === "CANCELLED" || targetStatus === "NO_SHOW") {
    await createAuditLog({
      action: targetStatus === "CANCELLED" ? "BOOKING_CANCEL" : "BOOKING_NO_SHOW",
      entity: "ClassBooking",
      entityId: bookingId,
      newData: {
        classId: txResult.existing.classId,
        memberId: txResult.existing.memberId,
        lateCancellation: txResult.lateCancellation,
        promotedMemberId: txResult.promoted?.memberId ?? null,
      },
    });
  }

  revalidatePath("/classes");
  return {
    success: true as const,
    lateCancellation: txResult.lateCancellation,
    promotedMemberId: txResult.promoted?.memberId ?? null,
  };
}

export async function createBookingAction(classId: string, memberId: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST", "TRAINER"]);
    const orgFilter = tenantWhere(tenant);

    const [gymClass, member] = await Promise.all([
      prisma.class.findFirst({
        where: { id: classId, ...orgFilter },
        include: {
          _count: { select: { bookings: { where: { status: "CONFIRMED" } } } },
        },
      }),
      prisma.member.findFirst({
        where: { id: memberId, ...orgFilter },
        select: {
          id: true,
          status: true,
          memberships: {
            where: { status: "ACTIVE" },
            orderBy: { endDate: "desc" },
            take: 1,
            include: { plan: { select: { allowedClasses: true, totalSessions: true } } },
          },
        },
      }),
    ]);

    if (!gymClass) return { success: false, error: "Clase no encontrada" };
    if (!member) return { success: false, error: "Socio no encontrado en tu organización" };

    const activeMembership = member.memberships[0] ?? null;
    const eligibility = evaluateClassBookingEligibility({
      classStatus: gymClass.status,
      classStartTime: gymClass.startTime,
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
      where: { classId_memberId: { classId, memberId } },
    });

    if (existing && existing.status !== "CANCELLED") {
      return {
        success: false,
        error:
          existing.status === "WAITLISTED"
            ? "El socio ya está en lista de espera"
            : "El socio ya está inscrito",
      };
    }

    const nextStatus: BookingStatus =
      gymClass._count.bookings >= gymClass.maxCapacity ? "WAITLISTED" : "CONFIRMED";

    if (existing) {
      await prisma.classBooking.update({
        where: { id: existing.id },
        data: { status: nextStatus, bookedAt: new Date() },
      });
    } else {
      await prisma.classBooking.create({
        data: { classId, memberId, status: nextStatus },
      });
    }

    if (nextStatus === "WAITLISTED") {
      await createNotification(
        memberId,
        "Lista de Espera",
        `Estás en lista de espera para ${gymClass.name}. Te avisaremos si se libera un cupo.`,
        "INFO"
      );
    }

    revalidatePath("/classes");
    return {
      success: true,
      waitlisted: nextStatus === "WAITLISTED",
      message:
        nextStatus === "WAITLISTED"
          ? "Clase llena: socio agregado a lista de espera"
          : "Socio inscrito correctamente",
    };
  } catch (error) {
    console.error("Error creating booking:", error);
    return { success: false, error: "Error al registrar reserva" };
  }
}

export async function updateBookingStatusAction(bookingId: string, status: BookingStatus) {
  try {
    return await transitionBookingStatus(bookingId, status);
  } catch (error) {
    return {
      success: false as const,
      error: error instanceof Error ? error.message : "Error al actualizar estado",
    };
  }
}

export async function cancelBookingAction(bookingId: string) {
  try {
    return await transitionBookingStatus(bookingId, "CANCELLED");
  } catch (error) {
    return {
      success: false as const,
      error: error instanceof Error ? error.message : "Error al cancelar reserva",
    };
  }
}

export async function markClassNoShowAction(bookingId: string) {
  try {
    return await transitionBookingStatus(bookingId, "NO_SHOW");
  } catch (error) {
    return {
      success: false as const,
      error: error instanceof Error ? error.message : "Error al marcar inasistencia",
    };
  }
}

// Para el ComboBox de búsqueda de socios en el diálogo de clase
export async function getMembersForBookingAction() {
  try {
    const tenant = await requireTenant();
    const members = await prisma.member.findMany({
      where: { status: "ACTIVE", ...tenantWhere(tenant) },
      select: { id: true, fullName: true, dni: true },
      orderBy: { fullName: "asc" }
    });
    return { success: true, data: serialize(members) };
  } catch (error) {
    return { success: false, error: "Error al cargar socios" };
  }
}

export async function bookClassAction(data: { classId: string; memberId: string }) {
  return createBookingAction(data.classId, data.memberId);
}

