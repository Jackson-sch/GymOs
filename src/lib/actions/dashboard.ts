"use server";

import { prisma } from "@/lib/prisma";
import { startOfMonth, subMonths, format, endOfMonth, startOfDay, endOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { requireTenant, tenantWhere } from "@/lib/security";
import { getConfig } from "@/lib/config";
import { serialize } from "@/lib/utils";

function getBranchWhere(branchId?: string) {
  return branchId && branchId !== "ALL" ? { branchId } : {};
}

export async function getDashboardStats(branchId?: string) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const now = new Date();
  const currentMonthStart = startOfMonth(now);
  const prevMonthStart = startOfMonth(subMonths(now, 1));
  const prevMonthEnd = endOfMonth(subMonths(now, 1));

  const next7Days = new Date();
  next7Days.setDate(next7Days.getDate() + 7);

  const bWhere = getBranchWhere(branchId);
  const scopeWhere = { ...orgFilter, ...bWhere };

  const [
    activeMembers,
    newMembersThisMonth,
    newMembersLastMonth,
    revenueThisMonth,
    revenueLastMonth,
    attendanceToday,
    expiringMembershipsCount,
    classesTodayCount,
  ] = await Promise.all([
    prisma.member.count({ where: { ...scopeWhere, status: "ACTIVE" } }),
    prisma.member.count({
      where: { ...scopeWhere, createdAt: { gte: currentMonthStart } },
    }),
    prisma.member.count({
      where: { ...scopeWhere, createdAt: { gte: prevMonthStart, lte: prevMonthEnd } },
    }),
    prisma.payment.aggregate({
      where: { ...scopeWhere, status: "COMPLETED", paidAt: { gte: currentMonthStart } },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: { ...scopeWhere, status: "COMPLETED", paidAt: { gte: prevMonthStart, lte: prevMonthEnd } },
      _sum: { amount: true },
    }),
    prisma.attendance.count({
      where: {
        ...bWhere,
        member: orgFilter,
        checkIn: {
          gte: startOfDay(new Date()),
          lte: endOfDay(new Date()),
        },
      },
    }),
    prisma.membership.count({
      where: {
        status: "ACTIVE",
        member: scopeWhere,
        endDate: {
          gte: now,
          lte: next7Days,
        },
      },
    }),
    prisma.class.count({
      where: {
        ...scopeWhere,
        startTime: {
          gte: startOfDay(now),
          lte: endOfDay(now),
        },
      },
    }),
  ]);

  const revThis = Number(revenueThisMonth._sum.amount || 0);
  const revPrev = Number(revenueLastMonth._sum.amount || 0);
  const revenueTrend =
    revPrev > 0
      ? `${revThis >= revPrev ? "+" : ""}${(((revThis - revPrev) / revPrev) * 100).toFixed(1)}%`
      : revThis > 0
        ? "+100%"
        : "0%";

  const memThis = newMembersThisMonth;
  const memPrev = newMembersLastMonth;
  const memberTrend =
    memPrev > 0
      ? `${memThis >= memPrev ? "+" : ""}${(((memThis - memPrev) / memPrev) * 100).toFixed(1)}%`
      : memThis > 0
        ? "+100%"
        : "0%";

  return {
    totalMembers: activeMembers,
    revenue: revThis,
    attendanceToday,
    newMembers: memThis,
    expiringMemberships: expiringMembershipsCount,
    classesToday: classesTodayCount,
    revenueTrend,
    activeTrend: memberTrend,
    newMemberTrend: memberTrend,
  };
}

export async function getRevenueData(branchId?: string) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const months = Array.from({ length: 6 }).map((_, i) => subMonths(new Date(), 5 - i));
  const bWhere = getBranchWhere(branchId);

  const revenueByMonth = await Promise.all(
    months.map(async (month) => {
      const result = await prisma.payment.aggregate({
        where: {
          ...orgFilter,
          ...bWhere,
          status: "COMPLETED",
          paidAt: {
            gte: startOfMonth(month),
            lte: endOfMonth(month),
          },
        },
        _sum: { amount: true },
      });
      return {
        key: format(month, "MMM", { locale: es }).toUpperCase(),
        value: Number(result._sum.amount || 0),
      };
    }),
  );

  return revenueByMonth;
}

export async function getPlanComposition(branchId?: string) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const bFilter = branchId && branchId !== "ALL" ? { branchId } : {};

  const plans = await prisma.plan.findMany({
    where: { isActive: true, ...orgFilter },
    include: {
      _count: {
        select: { memberships: { where: { status: "ACTIVE", member: { ...orgFilter, ...bFilter } } } },
      },
    },
  });

  const total = plans.reduce((acc, p) => acc + p._count.memberships, 0);
  const fallbackColors = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
  ];

  return plans.map((p, i) => ({
    label: p.name,
    value: total > 0 ? Math.round((p._count.memberships / total) * 100) : 0,
    color:
      !p.color || p.color.trim().toLowerCase() === "primary"
        ? fallbackColors[i % fallbackColors.length]
        : p.color,
  }));
}

export async function getRecentActivity(branchId?: string) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const bWhere = getBranchWhere(branchId);

  const [auditLogs, attendances] = await Promise.all([
    prisma.auditLog.findMany({
      where: orgFilter,
      take: 10,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        action: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    }),
    prisma.attendance.findMany({
      where: { ...bWhere, member: orgFilter },
      take: 10,
      orderBy: { checkIn: "desc" },
      select: {
        id: true,
        checkIn: true,
        member: { select: { fullName: true } },
      },
    }),
  ]);

  const activities = [
    ...auditLogs.map((log) => ({
      id: log.id,
      user: log.user.name,
      action: log.action.replace(/_/g, " "),
      date: log.createdAt,
      type: log.action.includes("CREATE")
        ? "MEMBER_CREATE"
        : log.action.includes("PAYMENT")
        ? "PAYMENT"
        : "SYSTEM_UPDATE",
      status: "accent" as const,
    })),
    ...attendances.map((att) => ({
      id: att.id,
      user: att.member.fullName,
      action: "Check-in",
      date: att.checkIn,
      type: "ATTENDANCE",
      status: "emerald" as const,
    })),
  ]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 10);

  return activities;
}

export async function getAttendanceHeatmap(branchId?: string) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const bWhere = getBranchWhere(branchId);

  const attendances = await prisma.attendance.findMany({
    where: {
      ...bWhere,
      member: orgFilter,
      checkIn: {
        gte: subMonths(new Date(), 1),
      },
    },
    select: { checkIn: true },
  });

  const heatmap = Array.from({ length: 9 }, () => Array(7).fill(0));

  attendances.forEach((att) => {
    const day = (att.checkIn.getDay() + 6) % 7;
    const hour = att.checkIn.getHours();

    let hIndex = -1;
    if (hour >= 6 && hour < 8) hIndex = 0;
    else if (hour >= 8 && hour < 10) hIndex = 1;
    else if (hour >= 10 && hour < 12) hIndex = 2;
    else if (hour >= 12 && hour < 14) hIndex = 3;
    else if (hour >= 14 && hour < 16) hIndex = 4;
    else if (hour >= 16 && hour < 18) hIndex = 5;
    else if (hour >= 18 && hour < 20) hIndex = 6;
    else if (hour >= 20 && hour < 22) hIndex = 7;
    else if (hour >= 22 || hour < 6) hIndex = 8;

    if (hIndex !== -1) {
      heatmap[hIndex][day]++;
    }
  });

  const maxVal = Math.max(...heatmap.flat()) || 1;
  const normalized = heatmap.map((row) => row.map((val) => val / maxVal));

  return normalized;
}

export async function getWeeklyAttendance(branchId?: string) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const bWhere = getBranchWhere(branchId);

  const data = await Promise.all(
    last7Days.map(async (date) => {
      const count = await prisma.attendance.count({
        where: {
          ...bWhere,
          member: orgFilter,
          checkIn: {
            gte: startOfDay(date),
            lte: endOfDay(date),
          },
        },
      });
      return {
        name: format(date, "EEE", { locale: es }).toUpperCase(),
        value: count,
      };
    }),
  );

  return data;
}

export async function getCurrentOccupancyAction(branchId?: string) {
  try {
    const tenant = await requireTenant();
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const bWhere = getBranchWhere(branchId);

    const [activeCheckins, capacityVal] = await Promise.all([
      prisma.attendance.count({
        where: {
          ...bWhere,
          member: tenantWhere(tenant),
          checkIn: { gte: twoHoursAgo },
        },
      }),
      getConfig("MAX_CAPACITY"),
    ]);

    const maxCapacity = parseInt(capacityVal || "50", 10) || 50;
    const percentage = Math.min(100, Math.round((activeCheckins / maxCapacity) * 100));

    return { success: true, percentage, count: activeCheckins, maxCapacity };
  } catch (error) {
    return { success: false, percentage: 0, count: 0, maxCapacity: 50 };
  }
}

export interface CommandCenterData {
  stats: {
    totalMembers: number;
    revenue: number;
    attendanceToday: number;
    newMembers: number;
    expiringMemberships: number;
    classesToday: number;
    revenueTrend: string;
    activeTrend: string;
    newMemberTrend: string;
  };
  revenueData: { key: string; value: number }[];
  planData: { label: string; value: number; color: string }[];
  activityData: {
    id: string;
    user: string;
    action: string;
    date: string;
    type: string;
    status: "accent" | "emerald";
  }[];
  heatmapData: number[][];
  weeklyData: { name: string; value: number }[];
  maintenanceAlerts: {
    id: string;
    name: string;
    category: string;
    status: string;
    serialNumber: string | null;
  }[];
  occupancy: {
    percentage: number;
    count: number;
    maxCapacity: number;
  };
}

function calcTrend(current: number, previous: number): string {
  if (previous > 0) {
    const pct = (((current - previous) / previous) * 100).toFixed(1);
    return `${current >= previous ? "+" : ""}${pct}%`;
  }
  return current > 0 ? "+100%" : "0%";
}

function buildAttendanceMetrics(attendances: { checkIn: Date }[], now: Date) {
  const todayStartMs = startOfDay(now).getTime();
  const todayEndMs = endOfDay(now).getTime();
  const twoHoursAgoMs = now.getTime() - 2 * 60 * 60 * 1000;

  const heatmap = Array.from({ length: 9 }, () => Array<number>(7).fill(0));
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    return {
      startMs: startOfDay(d).getTime(),
      endMs: endOfDay(d).getTime(),
      name: format(d, "EEE", { locale: es }).toUpperCase(),
      value: 0,
    };
  });

  let attendanceToday = 0;
  let activeCheckins = 0;

  for (const att of attendances) {
    const checkIn = att.checkIn;
    const ms = checkIn.getTime();

    if (ms >= todayStartMs && ms <= todayEndMs) {
      attendanceToday++;
    }
    if (ms >= twoHoursAgoMs) {
      activeCheckins++;
    }

    for (const dayBucket of last7Days) {
      if (ms >= dayBucket.startMs && ms <= dayBucket.endMs) {
        dayBucket.value++;
        break;
      }
    }

    const day = (checkIn.getDay() + 6) % 7;
    const hour = checkIn.getHours();

    let hIndex = 8;
    if (hour >= 6 && hour < 8) hIndex = 0;
    else if (hour >= 8 && hour < 10) hIndex = 1;
    else if (hour >= 10 && hour < 12) hIndex = 2;
    else if (hour >= 12 && hour < 14) hIndex = 3;
    else if (hour >= 14 && hour < 16) hIndex = 4;
    else if (hour >= 16 && hour < 18) hIndex = 5;
    else if (hour >= 18 && hour < 20) hIndex = 6;
    else if (hour >= 20 && hour < 22) hIndex = 7;

    heatmap[hIndex][day]++;
  }

  const maxVal = Math.max(...heatmap.flat()) || 1;
  const heatmapData = heatmap.map((row) => row.map((val) => val / maxVal));
  const weeklyData = last7Days.map(({ name, value }) => ({ name, value }));

  return { attendanceToday, activeCheckins, heatmapData, weeklyData };
}

export async function getCommandCenterData(branchId?: string): Promise<CommandCenterData> {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const bWhere = getBranchWhere(branchId);
  const scopeWhere = { ...orgFilter, ...bWhere };
  const canViewMaintenance = ["ADMIN", "SUPER_ADMIN", "TRAINER"].includes(tenant.role);

  const now = new Date();
  const currentMonthStart = startOfMonth(now);
  const prevMonthStart = startOfMonth(subMonths(now, 1));
  const prevMonthEnd = endOfMonth(subMonths(now, 1));
  const sixMonthsStart = startOfMonth(subMonths(now, 5));
  const currentMonthEnd = endOfMonth(now);
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const oneMonthAgo = subMonths(now, 1);

  const [
    activeMembers,
    recentMembers,
    recentPayments,
    monthAttendances,
    expiringMembershipsCount,
    classesTodayCount,
    plans,
    auditLogs,
    recentAttendances,
    maintenanceAlertsRaw,
    capacityVal,
  ] = await Promise.all([
    prisma.member.count({ where: { ...scopeWhere, status: "ACTIVE" } }),
    prisma.member.findMany({
      where: { ...scopeWhere, createdAt: { gte: prevMonthStart } },
      select: { createdAt: true },
    }),
    prisma.payment.findMany({
      where: {
        ...scopeWhere,
        status: "COMPLETED",
        paidAt: { gte: sixMonthsStart, lte: currentMonthEnd },
      },
      select: { amount: true, paidAt: true },
    }),
    prisma.attendance.findMany({
      where: { ...bWhere, member: orgFilter, checkIn: { gte: oneMonthAgo } },
      select: { checkIn: true },
    }),
    prisma.membership.count({
      where: {
        status: "ACTIVE",
        member: scopeWhere,
        endDate: { gte: now, lte: next7Days },
      },
    }),
    prisma.class.count({
      where: {
        ...scopeWhere,
        startTime: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.plan.findMany({
      where: { isActive: true, ...orgFilter },
      select: {
        name: true,
        color: true,
        _count: {
          select: {
            memberships: { where: { status: "ACTIVE", member: scopeWhere } },
          },
        },
      },
    }),
    prisma.auditLog.findMany({
      where: orgFilter,
      take: 10,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        action: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    }),
    prisma.attendance.findMany({
      where: { ...bWhere, member: orgFilter },
      take: 10,
      orderBy: { checkIn: "desc" },
      select: {
        id: true,
        checkIn: true,
        member: { select: { fullName: true } },
      },
    }),
    canViewMaintenance
      ? prisma.equipment.findMany({
          where: {
            ...orgFilter,
            OR: [{ status: "MAINTENANCE" }, { nextMaintenance: { lte: next7Days } }],
          },
          orderBy: { nextMaintenance: "asc" },
          take: 8,
          select: {
            id: true,
            name: true,
            category: true,
            status: true,
            serialNumber: true,
          },
        })
      : Promise.resolve([]),
    getConfig("MAX_CAPACITY"),
  ]);

  let newMembersThisMonth = 0;
  let newMembersLastMonth = 0;
  const currentMonthStartMs = currentMonthStart.getTime();
  const prevMonthStartMs = prevMonthStart.getTime();
  const prevMonthEndMs = prevMonthEnd.getTime();

  for (const m of recentMembers) {
    const ms = m.createdAt.getTime();
    if (ms >= currentMonthStartMs) {
      newMembersThisMonth++;
    } else if (ms >= prevMonthStartMs && ms <= prevMonthEndMs) {
      newMembersLastMonth++;
    }
  }

  const revenueByMonthMap = new Map<string, number>();
  const months = Array.from({ length: 6 }, (_, i) => subMonths(now, 5 - i));
  for (const month of months) {
    revenueByMonthMap.set(format(month, "yyyy-MM"), 0);
  }
  for (const p of recentPayments) {
    if (!p.paidAt) continue;
    const monthKey = format(p.paidAt, "yyyy-MM");
    if (revenueByMonthMap.has(monthKey)) {
      revenueByMonthMap.set(monthKey, (revenueByMonthMap.get(monthKey) ?? 0) + Number(p.amount || 0));
    }
  }

  const revenueData = months.map((month) => ({
    key: format(month, "MMM", { locale: es }).toUpperCase(),
    value: revenueByMonthMap.get(format(month, "yyyy-MM")) ?? 0,
  }));

  const revThis = revenueByMonthMap.get(format(now, "yyyy-MM")) ?? 0;
  const revPrev = revenueByMonthMap.get(format(subMonths(now, 1), "yyyy-MM")) ?? 0;
  const revenueTrend = calcTrend(revThis, revPrev);
  const memberTrend = calcTrend(newMembersThisMonth, newMembersLastMonth);

  const { attendanceToday, activeCheckins, heatmapData, weeklyData } =
    buildAttendanceMetrics(monthAttendances, now);

  const totalPlanMembers = plans.reduce((acc, p) => acc + p._count.memberships, 0);
  const fallbackColors = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
  ];
  const planData = plans.map((p, i) => ({
    label: p.name,
    value: totalPlanMembers > 0 ? Math.round((p._count.memberships / totalPlanMembers) * 100) : 0,
    color:
      !p.color || p.color.trim().toLowerCase() === "primary"
        ? fallbackColors[i % fallbackColors.length]
        : p.color,
  }));

  const activityData = [
    ...auditLogs.map((log) => ({
      id: log.id,
      user: log.user.name,
      action: log.action.replace(/_/g, " "),
      dateMs: log.createdAt.getTime(),
      date: log.createdAt.toISOString(),
      type: log.action.includes("CREATE")
        ? "MEMBER_CREATE"
        : log.action.includes("PAYMENT")
          ? "PAYMENT"
          : "SYSTEM_UPDATE",
      status: "accent" as const,
    })),
    ...recentAttendances.map((att) => ({
      id: att.id,
      user: att.member.fullName,
      action: "Check-in",
      dateMs: att.checkIn.getTime(),
      date: att.checkIn.toISOString(),
      type: "ATTENDANCE",
      status: "emerald" as const,
    })),
  ]
    .sort((a, b) => b.dateMs - a.dateMs)
    .slice(0, 10)
    .map(({ dateMs: _dateMs, ...rest }) => rest);

  const maxCapacity = parseInt(capacityVal || "50", 10) || 50;
  const occupancyPct = Math.min(100, Math.round((activeCheckins / maxCapacity) * 100));

  return {
    stats: {
      totalMembers: activeMembers,
      revenue: revThis,
      attendanceToday,
      newMembers: newMembersThisMonth,
      expiringMemberships: expiringMembershipsCount,
      classesToday: classesTodayCount,
      revenueTrend,
      activeTrend: memberTrend,
      newMemberTrend: memberTrend,
    },
    revenueData,
    planData,
    activityData,
    heatmapData,
    weeklyData,
    maintenanceAlerts: serialize(maintenanceAlertsRaw),
    occupancy: {
      percentage: occupancyPct,
      count: activeCheckins,
      maxCapacity,
    },
  };
}
