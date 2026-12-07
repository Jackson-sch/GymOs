import { prisma } from "@/lib/prisma";
import type { NotificationChannel } from "@prisma/client";

export interface RecordNotificationDeliveryInput {
  organizationId?: string | null;
  memberId?: string | null;
  channel: NotificationChannel;
  recipient: string;
  subject?: string | null;
  body: string;
  status: "SENT" | "FAILED";
  providerId?: string | null;
  error?: string | null;
}

/**
 * Registra cada intento de envío externo en `notification_logs` para auditoría y reintentos.
 */
export async function recordNotificationDelivery(input: RecordNotificationDeliveryInput) {
  let organizationId = input.organizationId ?? null;

  if (!organizationId && input.memberId) {
    const member = await prisma.member.findUnique({
      where: { id: input.memberId },
      select: { organizationId: true },
    });
    organizationId = member?.organizationId ?? null;
  }

  return await prisma.notificationLog.create({
    data: {
      organizationId,
      memberId: input.memberId ?? null,
      channel: input.channel,
      recipient: input.recipient,
      subject: input.subject ?? null,
      body: input.body,
      status: input.status,
      providerId: input.providerId ?? null,
      error: input.error ?? null,
      attempts: 1,
      sentAt: input.status === "SENT" ? new Date() : null,
    },
  });
}

/**
 * Reintenta notificaciones fallidas (EMAIL / SMS) con menos de 3 intentos acumulados.
 */
export async function retryFailedNotifications(limit = 20) {
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(limit)));
  const candidates = await prisma.notificationLog.findMany({
    where: {
      status: { in: ["FAILED", "RETRYING"] },
      attempts: { lt: 3 },
      channel: { in: ["EMAIL", "SMS"] },
    },
    orderBy: { createdAt: "asc" },
    take: safeLimit,
  });

  let sent = 0;
  let failed = 0;

  for (const log of candidates) {
    try {
      let providerId: string | null = null;

      if (log.channel === "EMAIL") {
        const { sendEmail } = await import("./email");
        const res: any = await sendEmail({
          to: log.recipient,
          subject: log.subject || "Notificación de GymOS",
          text: log.body,
        });
        if (res?.error) {
          throw new Error(res.error.message || "Error al reenviar correo");
        }
        providerId = res?.data?.id ?? null;
      } else if (log.channel === "SMS") {
        const { sendSMS } = await import("./sms");
        const res: any = await sendSMS({
          to: log.recipient,
          body: log.body,
        });
        providerId = res?.sid ?? null;
      }

      await prisma.notificationLog.update({
        where: { id: log.id },
        data: {
          status: "SENT",
          attempts: { increment: 1 },
          providerId,
          error: null,
          sentAt: new Date(),
        },
      });
      sent++;
    } catch (error) {
      const nextAttempts = log.attempts + 1;
      await prisma.notificationLog.update({
        where: { id: log.id },
        data: {
          status: nextAttempts >= 3 ? "FAILED" : "RETRYING",
          attempts: nextAttempts,
          error: error instanceof Error ? error.message.slice(0, 400) : "Error de reintento",
        },
      });
      failed++;
    }
  }

  return {
    processed: candidates.length,
    sent,
    failed,
  };
}
