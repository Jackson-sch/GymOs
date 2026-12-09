"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { serialize } from "@/lib/utils";
import { requireTenant, tenantWhere } from "@/lib/security";
import { startOfDay } from "date-fns";
import { evaluateAccessRules } from "@/lib/access-control";
import { getConfigMap } from "@/lib/config";
import { createAuditLog } from "@/lib/audit";
import { capitalizeProperName } from "@/lib/formats";
import { nextInvoiceNumber } from "@/lib/invoice-sequence";
import { sendPushToOrganizationStaff } from "@/lib/push";
import type { PaymentMethod } from "@prisma/client";

const DAY_PASS_METHODS: ReadonlySet<string> = new Set([
  "CASH",
  "CARD",
  "TRANSFER",
  "YAPE",
  "PLIN",
  "CULQI",
  "MERCADOPAGO",
]);

function toDayPassPaymentMethod(raw: string): PaymentMethod {
  const upper = raw.trim().toUpperCase();
  return (DAY_PASS_METHODS.has(upper) ? upper : "CASH") as PaymentMethod;
}



export async function getRecentAttendanceAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const attendance = await prisma.attendance.findMany({
      where: { member: tenantWhere(tenant) },
      take: 300,
      orderBy: {
        checkIn: "desc",
      },
      include: {
        member: {
          include: {
            memberships: {
              where: {
                status: "ACTIVE",
              },
              include: {
                plan: true
              }
            }
          }
        },
        class: true
      }
    });
    
    return { success: true, data: serialize(attendance) };
  } catch (error) {
    console.error("Error fetching attendance:", error);
    return { success: false, error: "No se pudo obtener la asistencia" };
  }
}

export async function getCurrentOccupancyAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    // Definimos un umbral razonable (ej: las últimas 15 horas) para evitar contar registros antiguos del seed
    const fifteenHoursAgo = new Date(Date.now() - 15 * 60 * 60 * 1000);
    
    const count = await prisma.attendance.count({
      where: {
        member: tenantWhere(tenant),
        checkOut: null,
        checkIn: {
          gte: fifteenHoursAgo
        }
      },
    });
    return { success: true, count };
  } catch (error) {
    console.error("Error fetching occupancy:", error);
    return { success: false, error: "No se pudo obtener la ocupación" };
  }
}

export async function getAttendanceDashboardStatsAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const orgFilter = tenantWhere(tenant);
    const today = new Date();
    const todayStart = startOfDay(today);
    const todayMonth = today.getMonth();
    const todayDay = today.getDate();

    const [totalToday, activeMembersWithBirthdays, planDist] = await Promise.all([
      // Total check-ins today
      prisma.attendance.count({
        where: { checkIn: { gte: todayStart }, member: orgFilter }
      }),
      // Members with birthdays today
      prisma.member.findMany({
        where: {
          ...orgFilter,
          status: "ACTIVE",
          birthDate: { not: null }
        },
        select: { birthDate: true }
      }),
      // Plan distribution of active attendances
      prisma.attendance.findMany({
        where: { checkOut: null, member: orgFilter },
        include: {
          member: {
            include: {
              memberships: {
                where: { status: "ACTIVE" },
                include: { plan: true }
              }
            }
          }
        }
      })
    ]);

    const birthdaysTodayCount = activeMembersWithBirthdays.filter(m => m.birthDate && m.birthDate.getMonth() === todayMonth && m.birthDate.getDate() === todayDay).length;

    // Group plan distribution
    const planCounts: Record<string, number> = {};
    planDist.forEach(att => {
      const planName = att.member.memberships?.[0]?.plan?.name || "Sin Plan";
      planCounts[planName] = (planCounts[planName] || 0) + 1;
    });

    return {
      success: true,
      stats: {
        totalToday,
        birthdaysToday: birthdaysTodayCount,
        planDistribution: Object.entries(planCounts).map(([name, value]) => ({ name, value }))
      }
    };
  } catch (error) {
    console.error("Error fetching attendance stats:", error);
    return { success: false, error: "No se pudo obtener las estadísticas" };
  }
}

export async function registerAttendanceAction(
  memberId: string,
  method: "QR" | "MANUAL" = "MANUAL"
) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);

    const member = await prisma.member.findFirst({
      where: { id: memberId, ...orgFilter },
      include: {
        memberships: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: { plan: true },
        },
      },
    });

    if (!member) return { success: false, error: "Socio no encontrado" };

    const now = new Date();
    const [unpaidPayment, latestAttendance, configMap] = await Promise.all([
      prisma.payment.findFirst({
        where: {
          memberId: member.id,
          ...orgFilter,
          status: "PARTIAL",
          balanceRemaining: { gt: 0 },
        },
        select: { id: true },
      }),
      prisma.attendance.findFirst({
        where: { memberId: member.id },
        orderBy: { checkIn: "desc" },
        select: { checkIn: true },
      }),
      getConfigMap(["ANTI_PASSBACK_MINUTES", "BLOCK_DEBT_ACCESS"]),
    ]);

    const parsedAntiPassback = parseInt(configMap["ANTI_PASSBACK_MINUTES"] || "10", 10);
    const antiPassbackMinutes = Number.isFinite(parsedAntiPassback) ? parsedAntiPassback : 10;
    const blockOnDebt = configMap["BLOCK_DEBT_ACCESS"] !== "false";
    const effectiveBranchId = member.branchId ?? tenant.branchId ?? null;
    const membership = member.memberships[0] ?? null;

    const decision = evaluateAccessRules({
      memberStatus: member.status,
      membership: membership
        ? {
            status: membership.status,
            endDate: membership.endDate,
            remainingSessions: membership.remainingSessions,
            plan: {
              totalSessions: membership.plan.totalSessions,
              allowedBranchIds: membership.plan.allowedBranchIds,
              accessStartHour: membership.plan.accessStartHour,
              accessEndHour: membership.plan.accessEndHour,
            },
          }
        : null,
      now,
      branchId: effectiveBranchId,
      hasUnpaidDebt: Boolean(unpaidPayment),
      blockOnDebt,
      lastCheckInAt: latestAttendance?.checkIn ?? null,
      antiPassbackMinutes,
    });

    if (!decision.allowed) {
      return { success: false, code: decision.code, error: decision.reason };
    }

    const newAttendance = await prisma.$transaction(async (tx) => {
      const attendance = await tx.attendance.create({
        data: {
          memberId: member.id,
          method,
          checkIn: now,
          branchId: effectiveBranchId,
        },
      });

      if (membership && membership.plan.totalSessions != null) {
        await tx.membership.update({
          where: { id: membership.id },
          data: { remainingSessions: { decrement: 1 } },
        });
      }

      return attendance;
    });

    revalidatePath("/attendance");
    revalidatePath(`/members/${member.id}`);
    revalidatePath("/dashboard");

    if (member.organizationId) {
      sendPushToOrganizationStaff(member.organizationId, {
        title: "Check-in registrado",
        body: `${member.fullName} ingresó al gimnasio (${method}).`,
        url: "/attendance",
        tag: `gymos-checkin-${member.id}`,
      }).catch(() => {});
    }

    return { success: true, data: serialize(newAttendance) };
  } catch (error) {
    console.error("Error registering attendance:", error);
    return { success: false, error: "Error al registrar asistencia" };
  }
}

export async function processKioskCheckInAction(code: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);

    const member = await prisma.member.findFirst({
      where: {
        ...orgFilter,
        OR: [{ dni: code }, { qrCode: code }, { pin: code }],
      },
      include: {
        memberships: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: { plan: true },
        },
      },
    });

    if (!member) {
      return { success: false, status: "NOT_FOUND", error: "Socio no encontrado" };
    }

    const now = new Date();
    const [unpaidPayment, latestAttendance, configMap] = await Promise.all([
      prisma.payment.findFirst({
        where: {
          memberId: member.id,
          ...orgFilter,
          status: "PARTIAL",
          balanceRemaining: { gt: 0 },
        },
        select: { id: true },
      }),
      prisma.attendance.findFirst({
        where: { memberId: member.id },
        orderBy: { checkIn: "desc" },
        select: { checkIn: true },
      }),
      getConfigMap(["ANTI_PASSBACK_MINUTES", "BLOCK_DEBT_ACCESS"]),
    ]);

    const parsedAntiPassback = parseInt(configMap["ANTI_PASSBACK_MINUTES"] || "10", 10);
    const antiPassbackMinutes = Number.isFinite(parsedAntiPassback) ? parsedAntiPassback : 10;
    const blockOnDebt = configMap["BLOCK_DEBT_ACCESS"] !== "false";
    const effectiveBranchId = tenant.branchId ?? member.branchId ?? null;
    const membership = member.memberships[0] ?? null;

    const decision = evaluateAccessRules({
      memberStatus: member.status,
      membership: membership
        ? {
            status: membership.status,
            endDate: membership.endDate,
            remainingSessions: membership.remainingSessions,
            plan: {
              totalSessions: membership.plan.totalSessions,
              allowedBranchIds: membership.plan.allowedBranchIds,
              accessStartHour: membership.plan.accessStartHour,
              accessEndHour: membership.plan.accessEndHour,
            },
          }
        : null,
      now,
      branchId: effectiveBranchId,
      hasUnpaidDebt: Boolean(unpaidPayment),
      blockOnDebt,
      lastCheckInAt: latestAttendance?.checkIn ?? null,
      antiPassbackMinutes,
    });

    if (!decision.allowed) {
      return {
        success: true,
        status: "DENIED",
        code: decision.code,
        member: { fullName: member.fullName, photo: member.photo },
        reason: decision.reason,
      };
    }

    const methodUsed = member.pin === code ? "PIN" : "QR";
    const activeMembership = membership!;

    await prisma.$transaction(async (tx) => {
      await tx.attendance.create({
        data: {
          memberId: member.id,
          method: methodUsed,
          checkIn: now,
          branchId: effectiveBranchId,
        },
      });

      if (activeMembership.plan.totalSessions != null) {
        await tx.membership.update({
          where: { id: activeMembership.id },
          data: { remainingSessions: { decrement: 1 } },
        });
      }
    });

    revalidatePath("/attendance");
    revalidatePath(`/members/${member.id}`);
    revalidatePath("/dashboard");

    if (member.organizationId) {
      sendPushToOrganizationStaff(member.organizationId, {
        title: "Check-in Kiosco",
        body: `${member.fullName} ingresó (${activeMembership.plan.name}).`,
        url: "/attendance",
        tag: `gymos-checkin-${member.id}`,
      }).catch(() => {});
    }

    return {
      success: true,
      status: "GRANTED",
      member: {
        fullName: member.fullName,
        photo: member.photo,
        planName: activeMembership.plan.name,
      },
    };
  } catch (error) {
    console.error("Error processing kiosk check-in:", error);
    return { success: false, status: "ERROR", error: "Error del servidor" };
  }
}

export async function autoCheckoutStaleAttendancesAction(maxHours = 4) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const safeHours = Math.min(24, Math.max(1, Math.trunc(maxHours)));
    const cutoff = new Date(Date.now() - safeHours * 3_600_000);

    const stale = await prisma.attendance.findMany({
      where: {
        member: tenantWhere(tenant),
        checkOut: null,
        checkIn: { lte: cutoff },
      },
      select: { id: true, checkIn: true },
    });

    if (stale.length > 0) {
      await prisma.$transaction(
        stale.map((item) =>
          prisma.attendance.update({
            where: { id: item.id },
            data: { checkOut: new Date(item.checkIn.getTime() + safeHours * 3_600_000) },
          })
        )
      );

      await createAuditLog({
        action: "ATTENDANCE_AUTO_CHECKOUT",
        entity: "Attendance",
        newData: { closedCount: stale.length, maxHours: safeHours },
      });
    }

    revalidatePath("/attendance");
    return { success: true, closedCount: stale.length };
  } catch (error) {
    console.error("[autoCheckoutStaleAttendancesAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error en auto check-out",
    };
  }
}

export async function markClassAttendanceAction(data: {
  classId: string;
  memberId: string;
  attended: boolean;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const gymClass = await prisma.class.findFirst({
      where: { id: data.classId, ...tenantWhere(tenant) },
      select: { id: true, branchId: true },
    });
    if (!gymClass) return { success: false, error: "Clase no encontrada" };
    
    const result = await prisma.$transaction(async (tx) => {
      // 1. Actualizar el estado de la reserva
      const booking = await tx.classBooking.update({
        where: {
          classId_memberId: {
            classId: data.classId,
            memberId: data.memberId
          }
        },
        data: {
          status: data.attended ? "ATTENDED" : "CONFIRMED"
        }
      });

      // 2. Crear o eliminar el registro de asistencia correspondiente
      if (data.attended) {
        await tx.attendance.create({
          data: {
            memberId: data.memberId,
            classId: data.classId,
            method: "MANUAL",
            notes: "Asistencia a clase registrada por entrenador"
          }
        });
      } else {
        await tx.attendance.deleteMany({
          where: {
            memberId: data.memberId,
            classId: data.classId
          }
        });
      }

      return booking;
    });

    revalidatePath("/attendance");
    revalidatePath(`/portal/trainer/classes/${data.classId}/attendance`);
    
    return { success: true, data: serialize(result) };
  } catch (error: any) {
    console.error("Error marking class attendance:", error);
    return { success: false, error: "Error al registrar asistencia" };
  }
}

export async function registerCheckoutAction(attendanceId: string) {
  try {
    const tenant = await requireTenant([
      "ADMIN",
      "SUPER_ADMIN",
      "TRAINER",
      "RECEPTIONIST",
    ]);
    const existing = await prisma.attendance.findFirst({
      where: {
        id: attendanceId,
        checkOut: null,
        member: tenantWhere(tenant),
      },
      select: { id: true, memberId: true },
    });

    if (!existing) {
      return {
        success: false,
        error: "Registro activo no encontrado o ya tiene salida marcada",
      };
    }

    await prisma.attendance.update({
      where: { id: existing.id },
      data: { checkOut: new Date() },
    });

    revalidatePath("/attendance");
    revalidatePath(`/members/${existing.memberId}`);
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Error registering checkout:", error);
    return { success: false, error: "No se pudo registrar la salida" };
  }
}

export async function registerDayPassAction(input: {
  fullName: string;
  dni?: string;
  phone?: string;
  amount: number;
  method: string;
  notes?: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);
    const cleanName = capitalizeProperName(input.fullName || "");
    const amount = Number(input.amount);

    if (cleanName.length < 2) {
      return { success: false, error: "Ingresa el nombre completo del visitante" };
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return { success: false, error: "El monto del pase diario debe ser mayor a 0" };
    }

    const cleanDni = input.dni?.trim() || undefined;
    const cleanPhone = input.phone?.trim() || "000000000";
    const now = new Date();
    const orgId = tenant.organizationId ?? null;
    const branchId = tenant.branchId ?? null;

    const result = await prisma.$transaction(async (tx) => {
      let member = cleanDni
        ? await tx.member.findFirst({
            where: { dni: cleanDni, ...orgFilter },
          })
        : null;

      if (!member) {
        member = await tx.member.create({
          data: {
            fullName: cleanName,
            dni: cleanDni || null,
            phone: cleanPhone,
            status: "ACTIVE",
            organizationId: orgId,
            branchId,
            notes: "Visitante - Pase diario",
          },
        });
      }

      const invoiceNumber = await nextInvoiceNumber(tx, orgId);
      await tx.payment.create({
        data: {
          memberId: member.id,
          amount,
          amountDue: amount,
          balanceRemaining: 0,
          method: toDayPassPaymentMethod(input.method || "CASH"),
          status: "COMPLETED",
          invoiceNumber,
          notes: input.notes?.trim() || "Pase diario (Full Day)",
          paidAt: now,
          createdById: tenant.user.id,
          organizationId: orgId,
          branchId: member.branchId ?? branchId,
        },
      });

      await tx.attendance.create({
        data: {
          memberId: member.id,
          method: "MANUAL",
          checkIn: now,
          branchId: member.branchId ?? branchId,
          notes: `Pase diario (${invoiceNumber})`,
        },
      });

      return { memberName: member.fullName, invoiceNumber };
    });

    revalidatePath("/attendance");
    revalidatePath("/payments");
    revalidatePath("/members");
    revalidatePath("/dashboard");

    return { success: true, data: result };
  } catch (error) {
    console.error("Error registering day pass:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "No se pudo registrar el pase diario",
    };
  }
}
