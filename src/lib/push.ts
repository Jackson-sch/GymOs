import "server-only";
import {
  sendNotification,
  setVapidDetails,
  type PushSubscription as WebPushSubscription,
} from "web-push";
import { prisma } from "@/lib/prisma";

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

let vapidInitialized = false;

export function getVapidPublicKey(): string {
  return (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
}

export function isWebPushConfigured(): boolean {
  const pub = getVapidPublicKey();
  const priv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  return Boolean(pub && priv);
}

function ensureVapidConfigured(): boolean {
  if (!isWebPushConfigured()) return false;
  if (!vapidInitialized) {
    const subject = (process.env.VAPID_SUBJECT || "mailto:soporte@gymos.app").trim();
    const pub = getVapidPublicKey();
    const priv = (process.env.VAPID_PRIVATE_KEY || "").trim();
    setVapidDetails(subject, pub, priv);
    vapidInitialized = true;
  }
  return true;
}

async function dispatchToSubscriptions(
  subscriptions: Array<{ id: string; endpoint: string; p256dh: string; auth: string }>,
  payload: PushPayload
): Promise<{ sent: number; removed: number }> {
  if (!ensureVapidConfigured() || subscriptions.length === 0) {
    return { sent: 0, removed: 0 };
  }

  const serializedPayload = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/dashboard",
    tag: payload.tag || "gymos-notification",
  });

  let sent = 0;
  const staleIds: string[] = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      const target: WebPushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      };

      try {
        await sendNotification(target, serializedPayload, { TTL: 86_400 });
        sent += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: unknown }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          staleIds.push(sub.id);
        }
      }
    })
  );

  if (staleIds.length > 0) {
    await prisma.pushSubscription
      .deleteMany({ where: { id: { in: staleIds } } })
      .catch(() => {});
  }

  return { sent, removed: staleIds.length };
}

export async function sendPushToUser(userId: string, payload: PushPayload) {
  if (!isWebPushConfigured() || !userId) return { sent: 0, removed: 0 };

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });

  return dispatchToSubscriptions(subscriptions, payload);
}

export async function sendPushToOrganizationStaff(
  organizationId: string,
  payload: PushPayload
) {
  if (!isWebPushConfigured() || !organizationId) return { sent: 0, removed: 0 };

  const subscriptions = await prisma.pushSubscription.findMany({
    where: {
      organizationId,
      user: {
        isActive: true,
        role: { in: ["ADMIN", "RECEPTIONIST", "TRAINER"] },
      },
    },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });

  return dispatchToSubscriptions(subscriptions, payload);
}
