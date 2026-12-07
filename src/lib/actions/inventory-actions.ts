"use server";

import { prisma, Prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { EquipmentStatus } from "@prisma/client";
import { serialize } from "@/lib/utils";
import { requireTenant, tenantWhere } from "@/lib/security";
import { createAuditLog } from "@/lib/audit";

const equipmentSchema = z.object({
  name: z.string().min(2, "Nombre requerido"),
  category: z.string().min(2, "Categoría requerida"),
  photo: z.string().nullish(),
  serialNumber: z.string().nullish(),
  purchaseDate: z.date().nullish().or(z.string().nullish().transform(val => val ? new Date(val) : null)),
  purchasePrice: z.number().nullish().or(z.string().nullish().transform(val => val ? Number(val) : null)),
  status: z.enum(Object.values(EquipmentStatus) as [string, ...string[]]).default(EquipmentStatus.OPERATIONAL),
  lastMaintenance: z.date().nullish().or(z.string().nullish().transform(val => val ? new Date(val) : null)),
  nextMaintenance: z.date().nullish().or(z.string().nullish().transform(val => val ? new Date(val) : null)),
  notes: z.string().nullish(),
});

export type EquipmentInput = z.input<typeof equipmentSchema>;

export async function getEquipmentAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const equipment = await prisma.equipment.findMany({
      where: tenantWhere(tenant),
      orderBy: { createdAt: "desc" },
    });
    return { success: true, data: serialize(equipment) };
  } catch (error) {
    return { success: false, error: "Error al cargar inventario" };
  }
}

export async function getEquipmentKPIs() {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
  const orgFilter = tenantWhere(tenant);
  const [total, maintenance, outOfService] = await Promise.all([
    prisma.equipment.count({ where: orgFilter }),
    prisma.equipment.count({ where: { ...orgFilter, status: "MAINTENANCE" } }),
    prisma.equipment.count({ where: { ...orgFilter, status: "OUT_OF_SERVICE" } }),
  ]);

  return {
    total,
    maintenance,
    outOfService,
    operational: total - maintenance - outOfService
  };
}

export async function getMaintenanceAlerts(_branchId?: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

    const overdue = await prisma.equipment.findMany({
      where: {
        ...tenantWhere(tenant),
        OR: [
          { status: "MAINTENANCE" },
          { nextMaintenance: { lte: nextWeek } }
        ]
      },
      orderBy: { nextMaintenance: "asc" },
      take: 8
    });
    return { success: true, data: serialize(overdue) };
  } catch (error) {
    return { success: false, error: "Error al cargar alertas" };
  }
}

export async function createEquipmentAction(data: EquipmentInput) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const parsed = equipmentSchema.parse(data);
    const equipment = await prisma.equipment.create({
      data: {
        ...parsed,
        organizationId: tenant.organizationId ?? null,
        purchasePrice: parsed.purchasePrice ? new Prisma.Decimal(parsed.purchasePrice) : null,
      } as any,
    });
    revalidatePath("/inventory");
    return { success: true, data: serialize(equipment) };
  } catch (error: any) {
    console.error("Error creating equipment:", error);
    return { success: false, error: error.message || "Error al crear equipo" };
  }
}

export async function updateEquipmentAction(id: string, data: EquipmentInput) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existing = await prisma.equipment.findFirst({ where: { id, ...tenantWhere(tenant) } });
    if (!existing) return { success: false, error: "Equipo no encontrado" };

    const parsed = equipmentSchema.partial().parse(data);
    const equipment = await prisma.equipment.update({
      where: { id },
      data: {
        ...parsed,
        purchasePrice: parsed.purchasePrice ? new Prisma.Decimal(parsed.purchasePrice) : null,
      } as any,
    });
    revalidatePath("/inventory");
    return { success: true, data: serialize(equipment) };
  } catch (error: any) {
    console.error("Error updating equipment:", error);
    return { success: false, error: error.message || "Error al actualizar equipo" };
  }
}

export async function deleteEquipmentAction(id: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existing = await prisma.equipment.findFirst({ where: { id, ...tenantWhere(tenant) } });
    if (!existing) return { success: false, error: "Equipo no encontrado" };

    await prisma.equipment.delete({ where: { id } });
    revalidatePath("/inventory");
    return { success: true };
  } catch (error) {
    return { success: false, error: "No se pudo eliminar el equipo" };
  }
}

const maintenanceLogSchema = z.object({
  equipmentId: z.string().min(1, "Equipo requerido"),
  type: z.string().trim().min(2, "Tipo de mantenimiento requerido"),
  description: z.string().trim().min(2, "Descripción requerida"),
  cost: z.coerce.number().min(0).nullish(),
  performedBy: z.string().trim().nullish(),
  nextScheduledAt: z.string().nullish(),
  newStatus: z
    .enum(["OPERATIONAL", "MAINTENANCE", "OUT_OF_SERVICE"])
    .optional(),
});

export async function recordMaintenanceLogAction(input: {
  equipmentId: string;
  type: string;
  description: string;
  cost?: number | null;
  performedBy?: string | null;
  nextScheduledAt?: string | null;
  newStatus?: EquipmentStatus;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const parsed = maintenanceLogSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Datos de mantenimiento inválidos",
      };
    }

    const existing = await prisma.equipment.findFirst({
      where: { id: parsed.data.equipmentId, ...tenantWhere(tenant) },
    });
    if (!existing) {
      return { success: false, error: "Equipo no encontrado en tu organización" };
    }

    const orgId = existing.organizationId ?? tenant.organizationId;
    if (!orgId) {
      return { success: false, error: "Organización requerida para registrar mantenimiento" };
    }

    const now = new Date();
    const nextDate = parsed.data.nextScheduledAt
      ? new Date(parsed.data.nextScheduledAt)
      : existing.nextMaintenance;

    const txResult = await prisma.$transaction(async (tx) => {
      const log = await tx.maintenanceLog.create({
        data: {
          equipmentId: existing.id,
          organizationId: orgId,
          type: parsed.data.type,
          description: parsed.data.description,
          cost:
            parsed.data.cost != null ? new Prisma.Decimal(parsed.data.cost) : null,
          performedBy: parsed.data.performedBy || tenant.user.name || null,
          performedAt: now,
          nextScheduledAt: nextDate,
        },
      });

      const equipment = await tx.equipment.update({
        where: { id: existing.id },
        data: {
          lastMaintenance: now,
          nextMaintenance: nextDate,
          status: parsed.data.newStatus ?? "OPERATIONAL",
        },
      });

      return { log, equipment };
    });

    await createAuditLog({
      action: "EQUIPMENT_MAINTENANCE",
      entity: "MaintenanceLog",
      entityId: txResult.log.id,
      newData: {
        equipmentId: existing.id,
        type: parsed.data.type,
        nextScheduledAt: nextDate,
        status: txResult.equipment.status,
      },
    });

    revalidatePath("/inventory");
    return { success: true, data: serialize(txResult) };
  } catch (error) {
    console.error("[recordMaintenanceLogAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al registrar mantenimiento",
    };
  }
}

export async function getEquipmentMaintenanceLogsAction(equipmentId: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const logs = await prisma.maintenanceLog.findMany({
      where: {
        equipmentId,
        ...tenantWhere(tenant),
      },
      orderBy: { performedAt: "desc" },
      take: 30,
    });

    return { success: true, data: serialize(logs) };
  } catch (error) {
    console.error("[getEquipmentMaintenanceLogsAction] Error:", error);
    return { success: false, error: "Error al cargar historial de mantenimiento" };
  }
}
