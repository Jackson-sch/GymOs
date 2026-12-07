"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireTenant, tenantWhere } from "@/lib/security";

export async function addBodyMetricAction(data: {
  memberId: string;
  weight?: number;
  height?: number;
  bmi?: number;
  bodyFat?: number;
  muscle?: number;
  notes?: string;
  photoFrontUrl?: string;
  photoBackUrl?: string;
  photoSideUrl?: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER", "RECEPTIONIST"]);
    const member = await prisma.member.findFirst({
      where: { id: data.memberId, ...tenantWhere(tenant) },
      select: { id: true },
    });
    if (!member) {
      return { success: false, error: "Socio no encontrado en tu organización" };
    }
    const metric = await prisma.bodyMetric.create({
      data: {
        memberId: data.memberId,
        weight: data.weight || null,
        height: data.height || null,
        bmi: data.bmi || null,
        bodyFat: data.bodyFat || null,
        muscle: data.muscle || null,
        notes: data.notes || null,
        photoFrontUrl: data.photoFrontUrl || null,
        photoBackUrl: data.photoBackUrl || null,
        photoSideUrl: data.photoSideUrl || null,
      }
    });

    revalidatePath(`/members/${data.memberId}`);
    return { success: true, metric };
  } catch (error) {
    console.error("Error adding body metric:", error);
    return { success: false, error: "No se pudo guardar la medida" };
  }
}


