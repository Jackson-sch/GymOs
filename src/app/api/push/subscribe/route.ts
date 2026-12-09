import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/security";
import { getVapidPublicKey, isWebPushConfigured } from "@/lib/push";

const subscribeSchema = z.object({
  endpoint: z.url(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(6),
  }),
});

export async function GET(req: Request) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const endpoint = searchParams.get("endpoint");

  const count = await prisma.pushSubscription.count({
    where: { userId: session.user.id },
  });

  const subscribed = endpoint
    ? Boolean(
        await prisma.pushSubscription.findFirst({
          where: { userId: session.user.id, endpoint },
          select: { id: true },
        })
      )
    : count > 0;

  return NextResponse.json({
    configured: isWebPushConfigured(),
    publicKey: getVapidPublicKey(),
    subscribed,
    count,
  });
}

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = subscribeSchema.parse(body);
    const userAgent = req.headers.get("user-agent")?.slice(0, 255) || null;

    await prisma.pushSubscription.upsert({
      where: { endpoint: parsed.endpoint },
      create: {
        userId: session.user.id,
        organizationId: session.user.organizationId ?? null,
        endpoint: parsed.endpoint,
        p256dh: parsed.keys.p256dh,
        auth: parsed.keys.auth,
        userAgent,
      },
      update: {
        userId: session.user.id,
        organizationId: session.user.organizationId ?? null,
        p256dh: parsed.keys.p256dh,
        auth: parsed.keys.auth,
        userAgent,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Suscripción push inválida" }, { status: 400 });
    }
    return NextResponse.json({ error: "Error al registrar suscripción push" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { endpoint?: string };
    if (body.endpoint) {
      await prisma.pushSubscription.deleteMany({
        where: { userId: session.user.id, endpoint: body.endpoint },
      });
    } else {
      await prisma.pushSubscription.deleteMany({
        where: { userId: session.user.id },
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Error al cancelar suscripción push" }, { status: 500 });
  }
}
