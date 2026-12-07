"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireTenant, tenantWhere } from "@/lib/security";

const bodyMetricSchema = z.object({
  memberId: z.string(),
  weight: z.number().positive().optional(),
  height: z.number().positive().optional(),
  bmi: z.number().optional(),
  bodyFat: z.number().min(0).max(100).optional(),
  muscle: z.number().min(0).max(100).optional(),
  notes: z.string().optional(),
  photoFrontUrl: z.string().optional().nullable(),
  photoBackUrl: z.string().optional().nullable(),
  photoSideUrl: z.string().optional().nullable(),
});

function calculateBMI(weight: number, height: number): number {
  const heightM = height / 100;
  return Number((weight / (heightM * heightM)).toFixed(1));
}

export async function getBodyMetrics(memberId: string) {
  const tenant = await requireTenant();
  if (tenant.role === "MEMBER") {
    const member = await prisma.member.findUnique({ where: { userId: tenant.user.id } });
    if (!member || member.id !== memberId) {
      throw new Error("FORBIDDEN: No tienes acceso a las métricas corporales de otros socios");
    }
  } else {
    const member = await prisma.member.findFirst({ where: { id: memberId, ...tenantWhere(tenant) }, select: { id: true } });
    if (!member) throw new Error("FORBIDDEN: Socio no encontrado en tu organización");
  }
  return await prisma.bodyMetric.findMany({
    where: { memberId },
    orderBy: { measuredAt: "desc" },
  });
}

export async function getLatestBodyMetric(memberId: string) {
  const tenant = await requireTenant();
  if (tenant.role === "MEMBER") {
    const member = await prisma.member.findUnique({ where: { userId: tenant.user.id } });
    if (!member || member.id !== memberId) {
      throw new Error("FORBIDDEN: No tienes acceso a las métricas corporales de otros socios");
    }
  } else {
    const member = await prisma.member.findFirst({ where: { id: memberId, ...tenantWhere(tenant) }, select: { id: true } });
    if (!member) throw new Error("FORBIDDEN: Socio no encontrado en tu organización");
  }
  return await prisma.bodyMetric.findFirst({
    where: { memberId },
    orderBy: { measuredAt: "desc" },
  });
}

export async function createBodyMetric(data: {
  memberId: string;
  weight?: number;
  height?: number;
  bodyFat?: number;
  muscle?: number;
  notes?: string;
  photoFrontUrl?: string | null;
  photoBackUrl?: string | null;
  photoSideUrl?: string | null;
}) {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER", "RECEPTIONIST"]);
  const parsed = bodyMetricSchema.parse(data);
  const member = await prisma.member.findFirst({ where: { id: parsed.memberId, ...tenantWhere(tenant) }, select: { id: true } });
  if (!member) return { success: false, error: "Socio no encontrado en tu organización" };
  
  const bmi = parsed.weight && parsed.height 
    ? calculateBMI(parsed.weight, parsed.height)
    : undefined;
  
  const metric = await prisma.bodyMetric.create({
    data: {
      ...parsed,
      bmi,
    },
  });
  
  revalidatePath(`/members/${parsed.memberId}`);
  return { success: true, data: metric };
}

export async function updateBodyMetric(id: string, data: Partial<z.infer<typeof bodyMetricSchema>>) {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
  const parsed = bodyMetricSchema.partial().parse(data);
  
  const existing = await prisma.bodyMetric.findFirst({ where: { id, member: tenantWhere(tenant) } });
  if (!existing) {
    return { success: false, error: "Métrica no encontrada" };
  }
  
  let bmi = parsed.bmi;
  if (!bmi && parsed.weight && parsed.height) {
    bmi = calculateBMI(parsed.weight, parsed.height);
  }
  
  const metric = await prisma.bodyMetric.update({
    where: { id },
    data: { ...parsed, bmi },
  });
  
  revalidatePath(`/members/${existing.memberId}`);
  return { success: true, data: metric };
}

export async function deleteBodyMetric(id: string) {
  const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
  const existing = await prisma.bodyMetric.findFirst({ where: { id, member: tenantWhere(tenant) } });
  if (!existing) {
    return { success: false, error: "Métrica no encontrada" };
  }
  
  await prisma.bodyMetric.delete({ where: { id } });
  
  revalidatePath(`/members/${existing.memberId}`);
  return { success: true };
}