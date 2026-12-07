"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { differenceInDays, startOfDay, endOfDay } from "date-fns";
import { requireTenant, tenantWhere } from "@/lib/security";
import { evaluateAccessRules } from "@/lib/access-control";
import { getConfigMap } from "@/lib/config";

export async function processCheckIn(
  identifier: string,
  method: "QR" | "NFC" | "PIN" | "MANUAL" = "QR"
) {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER", "RECEPTIONIST"]);
  const orgFilter = tenantWhere(tenant);

  const memberWhere =
    method === "PIN"
      ? { pin: identifier, ...orgFilter }
      : method === "MANUAL"
        ? { id: identifier, ...orgFilter }
        : { qrCode: identifier, ...orgFilter };

  const member = await prisma.member.findFirst({
    where: memberWhere,
    include: {
      memberships: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { plan: true },
      },
    },
  });

  if (!member) {
    return {
      success: false,
      error: method === "PIN" ? "PIN de acceso incorrecto" : "Identificador no válido",
    };
  }

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const [existingAttendance, unpaidPayment, latestAttendance, configMap] = await Promise.all([
    prisma.attendance.findFirst({
      where: {
        memberId: member.id,
        checkIn: { gte: todayStart, lte: todayEnd },
        checkOut: null,
      },
      orderBy: { checkIn: "desc" },
    }),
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

  if (existingAttendance && now.getTime() - existingAttendance.checkIn.getTime() >= 2 * 60_000) {
    await prisma.attendance.update({
      where: { id: existingAttendance.id },
      data: { checkOut: now },
    });

    revalidatePath("/attendance");
    return {
      success: true,
      message: "Check-out registrado",
      type: "checkout",
      member: { id: member.id, fullName: member.fullName, photo: member.photo },
    };
  }

  const membership = member.memberships[0] ?? null;
  const parsedAntiPassback = parseInt(configMap["ANTI_PASSBACK_MINUTES"] || "10", 10);
  const antiPassbackMinutes = Number.isFinite(parsedAntiPassback) ? parsedAntiPassback : 10;
  const blockOnDebt = configMap["BLOCK_DEBT_ACCESS"] !== "false";
  const effectiveBranchId = tenant.branchId ?? member.branchId ?? null;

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
      success: false,
      code: decision.code,
      error: decision.reason,
      member: { id: member.id, fullName: member.fullName, status: member.status },
    };
  }

  const activeMembership = membership!;
  const daysLeft = differenceInDays(activeMembership.endDate, now);
  let remainingSessionsAfter = activeMembership.remainingSessions;

  await prisma.$transaction(async (tx) => {
    await tx.attendance.create({
      data: {
        memberId: member.id,
        method,
        checkIn: now,
        branchId: effectiveBranchId,
      },
    });

    if (activeMembership.plan.totalSessions != null) {
      const updatedMembership = await tx.membership.update({
        where: { id: activeMembership.id },
        data: { remainingSessions: { decrement: 1 } },
        select: { remainingSessions: true },
      });
      remainingSessionsAfter = updatedMembership.remainingSessions;
    }
  });

  revalidatePath("/attendance");
  revalidatePath(`/members/${member.id}`);

  return {
    success: true,
    message: "Check-in realizado",
    type: "checkin",
    daysLeft,
    remainingSessions: remainingSessionsAfter,
    member: { id: member.id, fullName: member.fullName, photo: member.photo },
    membership: { plan: activeMembership.planId, endDate: activeMembership.endDate },
  };
}

export async function getCheckInStats() {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const today = new Date();
  const todayStart = startOfDay(today);
  const todayEnd = endOfDay(today);

  const [checkedIn, totalActive, pendingPayments] = await Promise.all([
    prisma.attendance.count({
      where: { checkIn: { gte: todayStart, lte: todayEnd }, checkOut: null, member: orgFilter },
    }),
    prisma.member.count({ where: { status: "ACTIVE", ...orgFilter } }),
    prisma.payment.count({ where: { status: { in: ["PENDING", "PARTIAL"] }, ...orgFilter } }),
  ]);

  return {
    checkedIn,
    totalActive,
    pendingPayments,
    occupancyRate: totalActive > 0 ? ((checkedIn / totalActive) * 100).toFixed(1) : "0",
  };
}

export async function assignMemberPin(memberId: string, pin: string) {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
  const member = await prisma.member.findFirst({
    where: { id: memberId, ...tenantWhere(tenant) },
    select: { id: true },
  });
  if (!member) {
    return { success: false, error: "Socio no encontrado en tu organización" };
  }

  if (!pin || pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin)) {
    return { success: false, error: "El PIN debe contener entre 4 y 6 números" };
  }

  const existing = await prisma.member.findUnique({
    where: { pin },
  });

  if (existing && existing.id !== memberId) {
    return { success: false, error: "Este PIN ya está en uso por otro socio" };
  }

  await prisma.member.update({
    where: { id: memberId },
    data: { pin },
  });

  revalidatePath("/members");
  revalidatePath("/kiosk");
  return { success: true, message: "PIN de acceso asignado exitosamente" };
}
