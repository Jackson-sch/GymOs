import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/security";
import { isWebPushConfigured, sendPushToUser } from "@/lib/push";

export async function POST() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  if (!isWebPushConfigured()) {
    return NextResponse.json(
      { error: "Falta configurar las llaves VAPID en el servidor" },
      { status: 503 }
    );
  }

  const targetUrl =
    session.user.role === "MEMBER"
      ? "/portal"
      : session.user.role === "TRAINER"
        ? "/portal/trainer"
        : session.user.role === "SUPER_ADMIN"
          ? "/super-admin"
          : "/dashboard";

  const result = await sendPushToUser(session.user.id, {
    title: "GymOS · Alertas activas",
    body: "Recibirás notificaciones nativas en tiempo real en este dispositivo.",
    url: targetUrl,
    tag: "gymos-test",
  });

  if (result.sent === 0) {
    return NextResponse.json(
      { error: "No hay dispositivos suscritos para tu usuario aún" },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, sent: result.sent });
}
