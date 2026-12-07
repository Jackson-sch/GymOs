"use server";

import { prisma } from "@/lib/prisma";
import { serialize } from "@/lib/utils";
import { requireTenant, tenantWhere } from "@/lib/security";

/**
 * Obtiene los logs de auditoría para la vista administrativa con paginación
 */
export async function getAuditLogsAction(params?: {
  page?: number;
  limit?: number;
  action?: string;
  entity?: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);

    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { ...tenantWhere(tenant) };
    if (params?.action && params.action !== "ALL") {
      where.action = params.action;
    }
    if (params?.entity && params.entity !== "ALL") {
      where.entity = params.entity;
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        take: limit,
        skip: skip,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              name: true,
              email: true,
              role: true
            }
          }
        }
      }),
      prisma.auditLog.count({ where })
    ]);

    return { 
      success: true, 
      data: serialize(logs),
      total,
      totalPages: Math.ceil(total / limit)
    };
  } catch (error) {
    return { success: false, error: "Error al obtener logs de auditoría" };
  }
}

export async function getAuditStatsAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const orgFilter = tenantWhere(tenant);
    
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [totalToday, uniqueUsers, topEntities] = await Promise.all([
      prisma.auditLog.count({
        where: { ...orgFilter, createdAt: { gte: startOfToday } }
      }),
      prisma.auditLog.groupBy({
        by: ['userId'],
        where: { ...orgFilter, createdAt: { gte: startOfToday } },
        _count: true
      }),
      prisma.auditLog.groupBy({
        by: ['entity'],
        where: { ...orgFilter, createdAt: { gte: startOfToday } },
        _count: { entity: true },
        orderBy: { _count: { entity: 'desc' } },
        take: 1
      })
    ]);

    return {
      success: true,
      data: {
        totalToday,
        activeAdmins: uniqueUsers.length,
        topEntity: topEntities[0]?.entity || "N/A"
      }
    };
  } catch (error) {
    return { success: false, error: "Error al obtener estadísticas" };
  }
}
