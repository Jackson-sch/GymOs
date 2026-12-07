"use server";

import { prisma } from "@/lib/prisma";
import { 
  startOfMonth, 
  endOfMonth, 
  startOfDay, 
  endOfDay,
  startOfWeek,
  endOfWeek,
  subMonths,
  subDays,
  eachDayOfInterval,
  format,
  isWithinInterval
} from "date-fns";
import { requireTenant, tenantWhere } from "@/lib/security";
import {
  computeChurnAndLtv,
  computeMonthlyNormalizedMrr,
  computeOccupancyPct,
  computeProfitAndLoss,
} from "@/lib/analytics-math";
import { roundCurrency } from "@/lib/invoice-sequence";

export async function getDashboardKPIs(branchId?: string) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const weekStart = startOfWeek(now);
  const weekEnd = endOfWeek(now);

  const bFilter = branchId && branchId !== "ALL" ? { branchId } : {};

  const [
    activeMembers, 
    newMembersThisMonth, 
    revenueThisMonth, 
    revenueLastMonth, 
    expensesThisMonth,
    expensesLastMonth,
    attendanceToday, 
    attendanceThisWeek, 
    expiringThisWeek, 
    classesToday, 
    totalMembers
  ] = await Promise.all([
    prisma.member.count({ where: { status: "ACTIVE", ...orgFilter, ...bFilter } }),
    prisma.member.count({ where: { createdAt: { gte: monthStart, lte: monthEnd }, ...orgFilter, ...bFilter } }),
    prisma.payment.aggregate({
      where: { status: "COMPLETED", paidAt: { gte: monthStart, lte: monthEnd }, ...orgFilter, ...bFilter },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: { 
        status: "COMPLETED", 
        paidAt: { 
          gte: subMonths(monthStart, 1), 
          lte: subMonths(monthEnd, 1) 
        },
        ...orgFilter,
        ...bFilter
      },
      _sum: { amount: true },
    }),
    prisma.expense.aggregate({
      where: { status: "COMPLETED", date: { gte: monthStart, lte: monthEnd }, ...orgFilter },
      _sum: { amount: true },
    }),
    prisma.expense.aggregate({
      where: { 
        status: "COMPLETED", 
        date: { 
          gte: subMonths(monthStart, 1), 
          lte: subMonths(monthEnd, 1) 
        },
        ...orgFilter,
      },
      _sum: { amount: true },
    }),
    prisma.attendance.count({
      where: { checkIn: { gte: todayStart, lte: todayEnd }, member: orgFilter, ...bFilter },
    }),
    prisma.attendance.count({
      where: { checkIn: { gte: weekStart, lte: weekEnd }, member: orgFilter, ...bFilter },
    }),
    prisma.membership.count({
      where: {
        status: "ACTIVE",
        endDate: { gte: now, lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
        member: { ...orgFilter, ...bFilter },
      },
    }),
    prisma.class.count({
      where: {
        startTime: { gte: todayStart, lte: todayEnd },
        status: { not: "CANCELLED" },
        ...orgFilter,
        ...bFilter,
      },
    }),
    prisma.member.count({ where: { ...orgFilter, ...bFilter } }),
  ]);

  const currentRevenue = revenueThisMonth._sum.amount ? Number(revenueThisMonth._sum.amount) : 0;
  const lastRevenue = revenueLastMonth._sum.amount ? Number(revenueLastMonth._sum.amount) : 0;
  
  const currentExpenses = expensesThisMonth._sum.amount ? Number(expensesThisMonth._sum.amount) : 0;
  const lastExpenses = expensesLastMonth._sum.amount ? Number(expensesLastMonth._sum.amount) : 0;

  const currentNet = currentRevenue - currentExpenses;
  const lastNet = lastRevenue - lastExpenses;

  const revenueGrowth = lastNet > 0 ? ((currentNet - lastNet) / lastNet) * 100 : 0;

  return {
    activeMembers,
    newMembersThisMonth,
    revenueThisMonth: currentNet,
    revenueGrowth: revenueGrowth.toFixed(1),
    attendanceToday,
    attendanceThisWeek,
    expiringThisWeek,
    classesToday,
    totalMembers,
    retentionRate: totalMembers > 0 ? ((activeMembers / totalMembers) * 100).toFixed(1) : "0",
  };
}

export async function getRevenueByMonth(startDate?: Date, endDate?: Date) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const end = endDate || new Date();
  const start = startDate || subMonths(end, 11);
  const data = [];
  
  // Calculate months between start and end
  let current = startOfMonth(start);
  while (current <= end) {
    const monthStart = startOfMonth(current);
    const monthEnd = endOfMonth(current);
    
    const [revenueResult, expenseResult] = await Promise.all([
      prisma.payment.aggregate({
        where: { status: "COMPLETED", paidAt: { gte: monthStart, lte: monthEnd }, ...orgFilter },
        _sum: { amount: true },
      }),
      prisma.expense.aggregate({
        where: { status: "COMPLETED", date: { gte: monthStart, lte: monthEnd }, ...orgFilter },
        _sum: { amount: true },
      })
    ]);

    const revenue = revenueResult._sum.amount ? Number(revenueResult._sum.amount) : 0;
    const expenses = expenseResult._sum.amount ? Number(expenseResult._sum.amount) : 0;
    
    data.push({
      month: format(monthStart, "MMM yyyy"),
      revenue: revenue - expenses,
      grossRevenue: revenue,
      expenses: expenses,
    });

    current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
  }
  
  return data;
}

export async function getAttendanceByDay(startDate?: Date, endDate?: Date) {
  const tenant = await requireTenant();
  const end = endDate || new Date();
  const start = startDate || subDays(end, 29);
  
  const attendances = await prisma.attendance.findMany({
    where: { checkIn: { gte: start, lte: end }, member: tenantWhere(tenant) },
    select: { checkIn: true },
  });
  
  const daysData = eachDayOfInterval({ start, end });
  
  return daysData.map(day => {
    const dayStart = startOfDay(day);
    const dayEnd = endOfDay(day);
    const count = attendances.filter(a => 
      isWithinInterval(a.checkIn, { start: dayStart, end: dayEnd })
    ).length;
    
    return {
      date: format(day, "dd MMM"),
      dayOfWeek: format(day, "EEE"),
      count,
    };
  });
}

export async function getMembershipsByPlan() {
  const tenant = await requireTenant();
  const memberships = await prisma.membership.findMany({
    where: { status: "ACTIVE", member: tenantWhere(tenant) },
    include: { plan: true },
  });
  
  const planCounts: Record<string, number> = {};
  const planColors: Record<string, string> = {};
  
  for (const m of memberships) {
    const planName = m.plan.name;
    planCounts[planName] = (planCounts[planName] || 0) + 1;
    
    if (m.plan.color) {
      planColors[planName] = m.plan.color;
    }
  }
  
  return Object.entries(planCounts).map(([plan, count]) => ({
    plan,
    count,
    color: planColors[plan] || "#888888",
  }));
}

export async function getMembersByStatus() {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const [active, inactive, suspended] = await Promise.all([
    prisma.member.count({ where: { status: "ACTIVE", ...orgFilter } }),
    prisma.member.count({ where: { status: "INACTIVE", ...orgFilter } }),
    prisma.member.count({ where: { status: "SUSPENDED", ...orgFilter } }),
  ]);
  
  return [
    { status: "Activos", count: active, color: "#22c55e" },
    { status: "Inactivos", count: inactive, color: "#6b7280" },
    { status: "Suspendidos", count: suspended, color: "#ef4444" },
  ];
}

export async function getTopMembers(limit = 10, startDate?: Date, endDate?: Date) {
  const tenant = await requireTenant();
  const orgFilter = tenantWhere(tenant);
  const start = startDate || startOfMonth(new Date());
  const end = endDate || new Date();
  
  const attendances = await prisma.attendance.groupBy({
    by: ["memberId"],
    where: { checkIn: { gte: start, lte: end }, member: orgFilter },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: limit,
  });
  
  const memberIds = attendances.map(a => a.memberId);
  const members = await prisma.member.findMany({
    where: { id: { in: memberIds }, ...orgFilter },
  });
  
  const memberMap = new Map(members.map(m => [m.id, m]));
  type TopMemberItem = (typeof members)[number] & { visitCount: number };

  return attendances.reduce<TopMemberItem[]>((acc, a) => {
    const member = memberMap.get(a.memberId);
    if (member && member.id) {
      acc.push({
        ...member,
        visitCount: a._count.id,
      });
    }
    return acc;
  }, []);
}

export async function getAdvancedAnalyticsAction() {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
  const orgFilter = tenantWhere(tenant);
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const thirtyDaysAgo = subDays(now, 30);

  const [
    activeMemberships,
    churnedCount,
    paymentRevAgg,
    posRevAgg,
    operatingExpAgg,
    payrollExpAgg,
    recentClasses,
    branches,
    recentMembers,
  ] = await Promise.all([
    prisma.membership.findMany({
      where: { status: "ACTIVE", member: orgFilter },
      select: {
        price: true,
        memberId: true,
        plan: { select: { durationDays: true } },
      },
    }),
    prisma.membership.count({
      where: {
        status: { in: ["EXPIRED", "CANCELLED"] },
        endDate: { gte: thirtyDaysAgo, lte: now },
        member: orgFilter,
      },
    }),
    prisma.payment.aggregate({
      where: {
        status: { in: ["COMPLETED", "PARTIAL"] },
        paidAt: { gte: monthStart, lte: monthEnd },
        ...orgFilter,
      },
      _sum: { amount: true },
    }),
    prisma.productSale.aggregate({
      where: {
        soldAt: { gte: monthStart, lte: monthEnd },
        ...orgFilter,
      },
      _sum: { total: true },
    }),
    prisma.expense.aggregate({
      where: {
        status: "COMPLETED",
        date: { gte: monthStart, lte: monthEnd },
        payroll: { is: null },
        ...orgFilter,
      },
      _sum: { amount: true },
    }),
    prisma.payroll.aggregate({
      where: {
        status: "PAID",
        createdAt: { gte: monthStart, lte: monthEnd },
        ...orgFilter,
      },
      _sum: { amount: true },
    }),
    prisma.class.findMany({
      where: {
        ...orgFilter,
        startTime: { gte: subDays(now, 60), lte: now },
        status: { not: "CANCELLED" },
      },
      include: {
        trainer: { select: { id: true, fullName: true } },
        bookings: {
          where: { status: { in: ["CONFIRMED", "ATTENDED"] } },
          select: { id: true },
        },
      },
    }),
    prisma.branch.findMany({
      where: { ...orgFilter, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.member.findMany({
      where: {
        ...orgFilter,
        createdAt: { gte: startOfMonth(subMonths(now, 3)) },
      },
      select: { id: true, status: true, createdAt: true },
    }),
  ]);

  const mrr = computeMonthlyNormalizedMrr(
    activeMemberships.map((m) => ({
      price: Number(m.price || 0),
      durationDays: m.plan?.durationDays || 30,
    }))
  );

  const activeCount = activeMemberships.length;
  const arpu = activeCount > 0 ? roundCurrency(mrr / activeCount) : 0;
  const { churnRatePct, retentionRatePct, estimatedLtv } = computeChurnAndLtv({
    churnedInPeriod: churnedCount,
    activeAtStart: activeCount + churnedCount,
    arpu,
  });

  const pnl = computeProfitAndLoss({
    membershipRevenue: Number(paymentRevAgg._sum.amount || 0),
    posRevenue: Number(posRevAgg._sum.total || 0),
    operatingExpenses: Number(operatingExpAgg._sum.amount || 0),
    payrollExpenses: Number(payrollExpAgg._sum.amount || 0),
  });

  let totalCapacity = 0;
  let totalBooked = 0;
  const trainerMap = new Map<
    string,
    { id: string; fullName: string; classesCount: number; bookingsCount: number }
  >();

  for (const cls of recentClasses) {
    totalCapacity += cls.maxCapacity;
    const booked = cls.bookings.length;
    totalBooked += booked;

    const current = trainerMap.get(cls.trainerId) ?? {
      id: cls.trainer.id,
      fullName: cls.trainer.fullName,
      classesCount: 0,
      bookingsCount: 0,
    };
    current.classesCount += 1;
    current.bookingsCount += booked;
    trainerMap.set(cls.trainerId, current);
  }

  const classOccupancyPct = computeOccupancyPct(totalBooked, totalCapacity);
  const trainerPerformance = Array.from(trainerMap.values())
    .sort((a, b) => b.bookingsCount - a.bookingsCount)
    .slice(0, 6);

  const cohorts = Array.from({ length: 4 }, (_, offset) => {
    const cohortMonth = startOfMonth(subMonths(now, 3 - offset));
    const cohortEnd = endOfMonth(cohortMonth);
    const membersInCohort = recentMembers.filter(
      (m) => m.createdAt >= cohortMonth && m.createdAt <= cohortEnd
    );
    const retainedCount = membersInCohort.filter((m) => m.status === "ACTIVE").length;
    const cohortSize = membersInCohort.length;
    return {
      month: format(cohortMonth, "MMM yyyy"),
      cohortSize,
      retainedCount,
      retentionPct: cohortSize > 0 ? Math.round((retainedCount / cohortSize) * 1000) / 10 : 0,
    };
  });

  const branchComparison = await Promise.all(
    branches.map(async (branch) => {
      const [activeMembers, paySum, posSum, checkins] = await Promise.all([
        prisma.member.count({
          where: { ...orgFilter, branchId: branch.id, status: "ACTIVE" },
        }),
        prisma.payment.aggregate({
          where: {
            ...orgFilter,
            branchId: branch.id,
            status: { in: ["COMPLETED", "PARTIAL"] },
            paidAt: { gte: monthStart, lte: monthEnd },
          },
          _sum: { amount: true },
        }),
        prisma.productSale.aggregate({
          where: {
            ...orgFilter,
            branchId: branch.id,
            soldAt: { gte: monthStart, lte: monthEnd },
          },
          _sum: { total: true },
        }),
        prisma.attendance.count({
          where: {
            branchId: branch.id,
            checkIn: { gte: monthStart, lte: monthEnd },
            member: orgFilter,
          },
        }),
      ]);

      return {
        id: branch.id,
        name: branch.name,
        activeMembers,
        revenue: roundCurrency(
          Number(paySum._sum.amount || 0) + Number(posSum._sum.total || 0)
        ),
        checkins,
      };
    })
  );

  return {
    mrr,
    arpu,
    churnRatePct,
    retentionRatePct,
    estimatedLtv,
    activeMembershipsCount: activeCount,
    pnl: {
      membershipRevenue: roundCurrency(Number(paymentRevAgg._sum.amount || 0)),
      posRevenue: roundCurrency(Number(posRevAgg._sum.total || 0)),
      operatingExpenses: roundCurrency(Number(operatingExpAgg._sum.amount || 0)),
      payrollExpenses: roundCurrency(Number(payrollExpAgg._sum.amount || 0)),
      ...pnl,
    },
    classOccupancyPct,
    totalClassesAnalyzed: recentClasses.length,
    trainerPerformance,
    cohorts,
    branchComparison,
  };
}

