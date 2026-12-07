"use server";

import { revalidatePath } from "next/cache";
import { addDays, subDays } from "date-fns";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTenant, tenantWhere } from "@/lib/security";
import { createAuditLog } from "@/lib/audit";
import { serialize } from "@/lib/utils";
import { sendEmailWithLog } from "@/lib/email";
import { sendSMSWithLog } from "@/lib/sms";

const SEGMENTS = new Set([
  "EXPIRING_7D",
  "EXPIRED",
  "INACTIVE_30D",
  "BIRTHDAYS_MONTH",
  "ALL_ACTIVE",
]);

const createCampaignSchema = z
  .object({
    name: z.string().trim().min(2, "Nombre de campaña requerido"),
    channel: z.enum(["EMAIL", "SMS"]),
    segment: z.string().min(1),
    subject: z.string().trim().optional(),
    body: z.string().trim().min(5, "Escribe un mensaje de al menos 5 caracteres"),
  })
  .refine(
    (d) => d.channel !== "EMAIL" || (d.subject && d.subject.trim().length >= 2),
    { message: "El asunto es obligatorio para campañas por Email", path: ["subject"] }
  );

interface SegmentRecipient {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
}

async function resolveSegmentMembers(
  segment: string,
  orgFilter: Record<string, unknown>
): Promise<SegmentRecipient[]> {
  const now = new Date();

  if (segment === "EXPIRING_7D") {
    const in7Days = addDays(now, 7);
    return await prisma.member.findMany({
      where: {
        ...orgFilter,
        status: "ACTIVE",
        memberships: {
          some: {
            status: "ACTIVE",
            endDate: { gte: now, lte: in7Days },
          },
        },
      },
      select: { id: true, fullName: true, email: true, phone: true },
    });
  }

  if (segment === "EXPIRED") {
    const thirtyDaysAgo = subDays(now, 30);
    return await prisma.member.findMany({
      where: {
        ...orgFilter,
        memberships: {
          some: {
            status: "EXPIRED",
            endDate: { gte: thirtyDaysAgo, lte: now },
          },
          none: { status: "ACTIVE" },
        },
      },
      select: { id: true, fullName: true, email: true, phone: true },
    });
  }

  if (segment === "INACTIVE_30D") {
    const thirtyDaysAgo = subDays(now, 30);
    return await prisma.member.findMany({
      where: {
        ...orgFilter,
        status: "ACTIVE",
        attendances: {
          none: { checkIn: { gte: thirtyDaysAgo } },
        },
      },
      select: { id: true, fullName: true, email: true, phone: true },
    });
  }

  if (segment === "BIRTHDAYS_MONTH") {
    const month = now.getMonth();
    const members = await prisma.member.findMany({
      where: {
        ...orgFilter,
        status: "ACTIVE",
        birthDate: { not: null },
      },
      select: { id: true, fullName: true, email: true, phone: true, birthDate: true },
    });
    return members
      .filter((m) => m.birthDate && m.birthDate.getMonth() === month)
      .map(({ id, fullName, email, phone }) => ({ id, fullName, email, phone }));
  }

  return await prisma.member.findMany({
    where: { ...orgFilter, status: "ACTIVE" },
    select: { id: true, fullName: true, email: true, phone: true },
  });
}

export async function getCampaignsDataAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const orgFilter = tenantWhere(tenant);

    const [campaigns, expiring7d, expired, inactive30d, birthdaysMonth, allActive] =
      await Promise.all([
        prisma.campaign.findMany({
          where: orgFilter,
          orderBy: { createdAt: "desc" },
          take: 30,
          include: {
            createdBy: { select: { id: true, name: true } },
          },
        }),
        resolveSegmentMembers("EXPIRING_7D", orgFilter),
        resolveSegmentMembers("EXPIRED", orgFilter),
        resolveSegmentMembers("INACTIVE_30D", orgFilter),
        resolveSegmentMembers("BIRTHDAYS_MONTH", orgFilter),
        resolveSegmentMembers("ALL_ACTIVE", orgFilter),
      ]);

    const segmentCounts: Record<string, number> = {
      EXPIRING_7D: expiring7d.length,
      EXPIRED: expired.length,
      INACTIVE_30D: inactive30d.length,
      BIRTHDAYS_MONTH: birthdaysMonth.length,
      ALL_ACTIVE: allActive.length,
    };

    const totalDelivered = campaigns.reduce((acc, c) => acc + (c.sentCount || 0), 0);

    return {
      success: true,
      data: serialize(campaigns),
      segmentCounts,
      totalDelivered,
    };
  } catch (error) {
    console.error("[getCampaignsDataAction] Error:", error);
    return { success: false, error: "Error al cargar campañas" };
  }
}

export async function previewSegmentCountAction(segment: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    if (!SEGMENTS.has(segment)) {
      return { success: false, error: "Segmento inválido" };
    }
    const members = await resolveSegmentMembers(segment, tenantWhere(tenant));
    return { success: true, count: members.length };
  } catch {
    return { success: false, error: "Error al previsualizar audiencia" };
  }
}

export async function createAndSendCampaignAction(input: {
  name: string;
  channel: "EMAIL" | "SMS";
  segment: string;
  subject?: string;
  body: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    if (!tenant.organizationId) {
      return { success: false, error: "Organización requerida para enviar campañas" };
    }

    const parsed = createCampaignSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Datos inválidos",
      };
    }

    if (!SEGMENTS.has(parsed.data.segment)) {
      return { success: false, error: "Segmento no soportado" };
    }

    const matched = await resolveSegmentMembers(
      parsed.data.segment,
      tenantWhere(tenant)
    );
    const recipients = matched
      .filter((m) => (parsed.data.channel === "EMAIL" ? Boolean(m.email) : Boolean(m.phone)))
      .slice(0, 100);

    const campaign = await prisma.campaign.create({
      data: {
        organizationId: tenant.organizationId,
        name: parsed.data.name,
        channel: parsed.data.channel,
        segment: parsed.data.segment,
        subject: parsed.data.subject || null,
        body: parsed.data.body,
        status: "DRAFT",
        recipientCount: recipients.length,
        createdById: tenant.user.id,
      },
    });

    let sentCount = 0;
    let failedCount = 0;

    for (const recipient of recipients) {
      const personalizedBody = parsed.data.body.replace(
        /\{\{nombre\}\}/gi,
        recipient.fullName
      );

      if (parsed.data.channel === "EMAIL" && recipient.email) {
        const res: any = await sendEmailWithLog(
          {
            to: recipient.email,
            subject: parsed.data.subject || parsed.data.name,
            text: personalizedBody,
          },
          recipient.id,
          "INFO"
        );
        if (res?.error) failedCount += 1;
        else sentCount += 1;
      } else if (parsed.data.channel === "SMS" && recipient.phone) {
        const res: any = await sendSMSWithLog(
          {
            to: recipient.phone,
            body: personalizedBody,
          },
          recipient.id,
          "INFO"
        );
        if (res?.success === false) failedCount += 1;
        else sentCount += 1;
      }
    }

    const finalStatus =
      recipients.length === 0 || sentCount > 0 ? "SENT" : "FAILED";

    const updated = await prisma.campaign.update({
      where: { id: campaign.id },
      data: {
        status: finalStatus,
        sentCount,
        failedCount,
        sentAt: new Date(),
      },
    });

    await createAuditLog({
      action: "CAMPAIGN_SEND",
      entity: "Campaign",
      entityId: campaign.id,
      newData: {
        name: campaign.name,
        channel: campaign.channel,
        segment: campaign.segment,
        recipientCount: recipients.length,
        sentCount,
        failedCount,
      },
    });

    revalidatePath("/campaigns");
    return {
      success: true,
      data: serialize(updated),
      summary: { recipientCount: recipients.length, sentCount, failedCount },
    };
  } catch (error) {
    console.error("[createAndSendCampaignAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al enviar campaña",
    };
  }
}
