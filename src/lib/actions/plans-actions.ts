"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { serialize } from "@/lib/utils";
import { requireTenant, tenantWhere } from "@/lib/security";

export async function getPlansAction() {
  try {
    const tenant = await requireTenant();
    const plans = await prisma.plan.findMany({
      where: tenantWhere(tenant),
      orderBy: { price: "asc" },
      include: {
        _count: {
          select: {
            memberships: {
              where: { status: "ACTIVE" }
            }
          }
        }
      }
    });
    
    return { success: true, data: serialize(plans) };
  } catch (error) {
    console.error("Error fetching plans:", error);
    return { success: false, error: "Error al cargar planes" };
  }
}

export async function getPlanMembersAction(planId: string) {
  try {
    const tenant = await requireTenant();
    const memberships = await prisma.membership.findMany({
      where: {
        planId,
        status: "ACTIVE",
        member: tenantWhere(tenant),
      },
      distinct: ["memberId"],
      include: {
        member: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const uniqueMembers = memberships
      .map((m) => m.member)
      .filter((member): member is NonNullable<typeof member> => Boolean(member));

    return { success: true, data: serialize(uniqueMembers) };
  } catch (error) {
    console.error("Error fetching plan members:", error);
    return { success: false, error: "Error al cargar los socios del plan" };
  }
}

export interface PlanInput {
  name: string;
  description?: string;
  price: string | number;
  durationDays: string | number;
  category?: string;
  allowedClasses?: boolean;
  maxFreezeDays?: string | number;
  color?: string;
  totalSessions?: string | number | null;
  allowedBranchIds?: string[];
  accessStartHour?: string | number | null;
  accessEndHour?: string | number | null;
}

function parseOptionalInt(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseOptionalHour(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : parseInt(value, 10);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(23, Math.max(0, parsed));
}

export async function createPlanAction(data: PlanInput) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const plan = await prisma.plan.create({
      data: {
        name: data.name,
        description: data.description || "",
        price: typeof data.price === 'string' ? parseFloat(data.price) : data.price,
        durationDays: typeof data.durationDays === 'string' ? parseInt(data.durationDays) : data.durationDays,
        category: data.category || "GENERAL",
        allowedClasses: data.allowedClasses === true,
        maxFreezeDays: typeof data.maxFreezeDays === 'string' ? parseInt(data.maxFreezeDays || "0") : (data.maxFreezeDays || 0),
        color: data.color || "primary",
        totalSessions: parseOptionalInt(data.totalSessions),
        allowedBranchIds: Array.isArray(data.allowedBranchIds) ? data.allowedBranchIds : [],
        accessStartHour: parseOptionalHour(data.accessStartHour),
        accessEndHour: parseOptionalHour(data.accessEndHour),
        organizationId: tenant.organizationId ?? null,
      },
    });
    revalidatePath("/memberships");
    return { success: true, data: serialize(plan) };
  } catch (error) {
    return { success: false, error: "Error al crear plan" };
  }
}

export async function updatePlanAction(id: string, data: PlanInput) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existing = await prisma.plan.findFirst({ where: { id, ...tenantWhere(tenant) } });
    if (!existing) return { success: false, error: "Plan no encontrado" };

    const plan = await prisma.plan.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description || "",
        price: typeof data.price === 'string' ? parseFloat(data.price) : data.price,
        durationDays: typeof data.durationDays === 'string' ? parseInt(data.durationDays) : data.durationDays,
        category: data.category,
        allowedClasses: data.allowedClasses === true,
        maxFreezeDays: typeof data.maxFreezeDays === 'string' ? parseInt(data.maxFreezeDays || "0") : (data.maxFreezeDays || 0),
        totalSessions: parseOptionalInt(data.totalSessions),
        allowedBranchIds: Array.isArray(data.allowedBranchIds)
          ? data.allowedBranchIds
          : existing.allowedBranchIds,
        accessStartHour: parseOptionalHour(data.accessStartHour),
        accessEndHour: parseOptionalHour(data.accessEndHour),
      },
    });
    revalidatePath("/memberships");
    return { success: true, data: serialize(plan) };
  } catch (error) {
    return { success: false, error: "Error al actualizar plan" };
  }
}

export async function deletePlanAction(id: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existing = await prisma.plan.findFirst({ where: { id, ...tenantWhere(tenant) } });
    if (!existing) return { success: false, error: "Plan no encontrado" };

    await prisma.plan.delete({ where: { id } });
    revalidatePath("/memberships");
    return { success: true };
  } catch (error) {
    return { success: false, error: "No se puede eliminar (tiene socios suscritos)" };
  }
}

export async function getMembershipsStatsAction() {
  try {
    const tenant = await requireTenant();
    const orgFilter = tenantWhere(tenant);
    const [totalMembers, activeMemberships, allMemberships, plans] = await Promise.all([
      prisma.member.count({ where: { status: "ACTIVE", ...orgFilter } }),
      prisma.membership.findMany({
        where: { status: "ACTIVE", member: orgFilter },
        include: { plan: true }
      }),
      prisma.membership.findMany({
        where: { member: orgFilter },
        select: { memberId: true }
      }),
      prisma.plan.findMany({
        where: orgFilter,
        include: {
          _count: {
            select: { memberships: true }
          }
        }
      })
    ]);

    // 1. Best Seller
    const bestSeller = plans.sort((a, b) => b._count.memberships - a._count.memberships)[0]?.name || "N/A";

    // 2. Projected Income (Sum of active memberships prices)
    const projectedIncome = activeMemberships.reduce((acc, m) => acc + Number(m.price), 0);

    // 3. Renewal Rate
    const memberMembershipCounts = allMemberships.reduce<Record<string, number>>((acc, m) => {
      acc[m.memberId] = (acc[m.memberId] || 0) + 1;
      return acc;
    }, {});

    const membersWithMoreThanOne = Object.values(memberMembershipCounts).filter(
      (count) => count > 1
    ).length;
    const totalMembersWithMembership = Object.keys(memberMembershipCounts).length;
    const renewalRate = totalMembersWithMembership > 0 
      ? (membersWithMoreThanOne / totalMembersWithMembership) * 100 
      : 0;

    // 4. Conversion (Active Members / Total Members)
    const totalPossibleMembers = await prisma.member.count({ where: orgFilter });
    const conversionRate = totalPossibleMembers > 0 
      ? (totalMembers / totalPossibleMembers) * 100 
      : 0;

    return {
      success: true,
      data: {
        bestSeller,
        projectedIncome,
        renewalRate,
        conversionRate
      }
    };
  } catch (error) {
    console.error("Error fetching membership stats:", error);
    return { success: false, error: "Error al cargar estadísticas" };
  }
}
