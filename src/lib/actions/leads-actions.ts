"use server";

import { revalidatePath } from "next/cache";
import { addDays } from "date-fns";
import { z } from "zod";
import type { LeadStage } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenant, tenantWhere } from "@/lib/security";
import { createAuditLog } from "@/lib/audit";
import { serialize } from "@/lib/utils";
import { capitalizeProperName } from "@/lib/formats";

const createLeadSchema = z.object({
  fullName: z.string().trim().min(2, "Nombre completo requerido").transform(capitalizeProperName),
  phone: z.string().trim().min(6, "Teléfono válido requerido"),
  email: z
    .string()
    .trim()
    .email("Correo inválido")
    .optional()
    .or(z.literal("")),
  source: z.string().trim().min(1).default("WALK_IN"),
  notes: z.string().trim().max(500).optional(),
});

const updateStageSchema = z.object({
  leadId: z.string().min(1),
  stage: z.enum([
    "NEW",
    "CONTACTED",
    "TRIAL_SCHEDULED",
    "NEGOTIATION",
    "CONVERTED",
    "LOST",
  ]),
  note: z.string().trim().max(400).optional(),
});

export async function getLeadsAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);

    const leads = await prisma.lead.findMany({
      where: orgFilter,
      orderBy: { createdAt: "desc" },
      include: {
        assignedTo: { select: { id: true, name: true } },
        activities: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    });

    const total = leads.length;
    const trialCount = leads.filter((l) => l.stage === "TRIAL_SCHEDULED").length;
    const convertedCount = leads.filter((l) => l.stage === "CONVERTED").length;
    const activePipeline = leads.filter(
      (l) => !["CONVERTED", "LOST"].includes(l.stage)
    ).length;
    const conversionRate =
      total > 0 ? Math.round((convertedCount / total) * 1000) / 10 : 0;

    return {
      success: true,
      data: serialize(leads),
      stats: {
        total,
        activePipeline,
        trialCount,
        convertedCount,
        conversionRate,
      },
    };
  } catch (error) {
    console.error("[getLeadsAction] Error:", error);
    return { success: false, error: "Error al cargar prospectos" };
  }
}

export async function createLeadAction(input: {
  fullName: string;
  phone: string;
  email?: string;
  source?: string;
  notes?: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    if (!tenant.organizationId) {
      return { success: false, error: "Organización requerida para registrar prospectos" };
    }

    const parsed = createLeadSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Datos inválidos",
      };
    }

    const lead = await prisma.$transaction(async (tx) => {
      const created = await tx.lead.create({
        data: {
          organizationId: tenant.organizationId!,
          branchId: tenant.branchId ?? null,
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          email: parsed.data.email ? parsed.data.email : null,
          source: parsed.data.source || "WALK_IN",
          notes: parsed.data.notes || null,
          stage: "NEW",
          assignedToId: tenant.user.id,
        },
      });

      await tx.leadActivity.create({
        data: {
          leadId: created.id,
          type: "CREATED",
          note: `Prospecto captado por ${parsed.data.source || "WALK_IN"}`,
          createdById: tenant.user.id,
        },
      });

      return created;
    });

    await createAuditLog({
      action: "LEAD_CREATE",
      entity: "Lead",
      entityId: lead.id,
      newData: { fullName: lead.fullName, source: lead.source },
    });

    revalidatePath("/leads");
    return { success: true, data: serialize(lead) };
  } catch (error) {
    console.error("[createLeadAction] Error:", error);
    return { success: false, error: "Error al crear prospecto" };
  }
}

export async function updateLeadStageAction(input: {
  leadId: string;
  stage: LeadStage;
  note?: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const parsed = updateStageSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Etapa inválida" };
    }

    const existing = await prisma.lead.findFirst({
      where: { id: parsed.data.leadId, ...tenantWhere(tenant) },
    });
    if (!existing) {
      return { success: false, error: "Prospecto no encontrado" };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextLead = await tx.lead.update({
        where: { id: existing.id },
        data: { stage: parsed.data.stage },
      });

      await tx.leadActivity.create({
        data: {
          leadId: existing.id,
          type: "STAGE_CHANGE",
          note:
            parsed.data.note?.trim() ||
            `Cambio de etapa: ${existing.stage} -> ${parsed.data.stage}`,
          createdById: tenant.user.id,
        },
      });

      return nextLead;
    });

    await createAuditLog({
      action: "LEAD_STAGE_UPDATE",
      entity: "Lead",
      entityId: existing.id,
      oldData: { stage: existing.stage },
      newData: { stage: parsed.data.stage },
    });

    revalidatePath("/leads");
    return { success: true, data: serialize(updated) };
  } catch (error) {
    console.error("[updateLeadStageAction] Error:", error);
    return { success: false, error: "Error al actualizar etapa" };
  }
}

export async function issueTrialPassAction(input: { leadId: string; days?: number }) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const existing = await prisma.lead.findFirst({
      where: { id: input.leadId, ...tenantWhere(tenant) },
    });
    if (!existing) {
      return { success: false, error: "Prospecto no encontrado" };
    }

    const safeDays = Math.min(14, Math.max(1, Math.trunc(input.days ?? 3)));
    const expiresAt = addDays(new Date(), safeDays);

    const updated = await prisma.$transaction(async (tx) => {
      const nextLead = await tx.lead.update({
        where: { id: existing.id },
        data: {
          stage: "TRIAL_SCHEDULED",
          trialPassExpiresAt: expiresAt,
        },
      });

      await tx.leadActivity.create({
        data: {
          leadId: existing.id,
          type: "TRIAL_PASS",
          note: `Pase de prueba emitido por ${safeDays} días`,
          createdById: tenant.user.id,
        },
      });

      return nextLead;
    });

    await createAuditLog({
      action: "LEAD_TRIAL_PASS",
      entity: "Lead",
      entityId: existing.id,
      newData: { days: safeDays, trialPassExpiresAt: expiresAt },
    });

    revalidatePath("/leads");
    return { success: true, data: serialize(updated) };
  } catch (error) {
    console.error("[issueTrialPassAction] Error:", error);
    return { success: false, error: "Error al emitir pase de prueba" };
  }
}

export async function convertLeadToMemberAction(leadId: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const existing = await prisma.lead.findFirst({
      where: { id: leadId, ...tenantWhere(tenant) },
    });

    if (!existing) {
      return { success: false, error: "Prospecto no encontrado" };
    }
    if (existing.convertedMemberId) {
      return { success: false, error: "Este prospecto ya fue convertido a socio" };
    }

    if (existing.email) {
      const emailCollision = await prisma.member.findUnique({
        where: { email: existing.email },
        select: { id: true },
      });
      if (emailCollision) {
        return {
          success: false,
          error: `Ya existe un socio registrado con el correo ${existing.email}`,
        };
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const member = await tx.member.create({
        data: {
          fullName: capitalizeProperName(existing.fullName),
          phone: existing.phone,
          email: existing.email || null,
          status: "ACTIVE",
          notes: existing.notes ? `Origen CRM (${existing.source}): ${existing.notes}` : `Origen CRM (${existing.source})`,
          organizationId: existing.organizationId,
          branchId: existing.branchId ?? tenant.branchId ?? null,
        },
      });

      const lead = await tx.lead.update({
        where: { id: existing.id },
        data: {
          stage: "CONVERTED",
          convertedMemberId: member.id,
        },
      });

      await tx.leadActivity.create({
        data: {
          leadId: existing.id,
          type: "CONVERTED",
          note: `Convertido a socio activo (${member.id})`,
          createdById: tenant.user.id,
        },
      });

      return { member, lead };
    });

    await createAuditLog({
      action: "LEAD_CONVERT",
      entity: "Lead",
      entityId: existing.id,
      newData: { convertedMemberId: result.member.id },
    });

    revalidatePath("/leads");
    revalidatePath("/members");

    return {
      success: true,
      memberId: result.member.id,
      data: serialize(result.lead),
    };
  } catch (error) {
    console.error("[convertLeadToMemberAction] Error:", error);
    return { success: false, error: "Error al convertir prospecto a socio" };
  }
}
