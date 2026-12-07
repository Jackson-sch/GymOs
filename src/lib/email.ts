import { Resend } from "resend";
import { getConfig } from "./config";

let resendClient: Resend | null = null;

async function getResend(): Promise<Resend> {
  if (resendClient) return resendClient;
  
  const apiKey = await getConfig("RESEND_API_KEY");
  if (!apiKey) {
    throw new Error("RESEND_API_KEY no configurada");
  }
  
  resendClient = new Resend(apiKey);
  return resendClient;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  react?: React.ReactElement;
  html?: string;
  text?: string;
}

function sanitizeErrorMessage(err: unknown): string {
  if (!err) return "Error desconocido en el servicio de correo";
  if (typeof err === "string") return err.split("\n")[0];
  if (err instanceof Error && err.message) return err.message.split("\n")[0];
  if (typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message.split("\n")[0];
  }
  return "Error de comunicación en envío de correo";
}

export async function sendEmail({ to, subject, react, html, text }: SendEmailOptions) {
  const resend = await getResend();

  // Priorizamos variable de entorno o DB config, con fallback a dominio profesional de GymOS
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ||
    (await getConfig("RESEND_FROM_EMAIL")) ||
    "GymOS <notificaciones@gymos.club>";

  const result = await resend.emails.send({
    from: fromEmail,
    to,
    subject,
    react,
    html: html || undefined,
    text: text || undefined,
  } as Parameters<Resend["emails"]["send"]>[0]);

  return result;
}

export async function sendEmailWithLog(
  options: SendEmailOptions,
  memberId?: string,
  type?: string
) {
  let result: Awaited<ReturnType<typeof sendEmail>> | null = null;
  let errorMsg: string | null = null;

  try {
    result = await sendEmail(options);
    if (result && result.error) {
      errorMsg = sanitizeErrorMessage(result.error);
    }
  } catch (err: unknown) {
    errorMsg = sanitizeErrorMessage(err);
  }

  if (memberId) {
    const { prisma } = await import("../lib/prisma");
    await prisma.appNotification.create({
      data: {
        memberId,
        type: errorMsg ? "ERROR" : type || "SUCCESS",
        title: options.subject,
        message: errorMsg
          ? `Error en envío de correo: ${errorMsg}`
          : options.text || options.subject,
      },
    });
  }

  try {
    const { recordNotificationDelivery } = await import("./notification-delivery");
    await recordNotificationDelivery({
      memberId: memberId ?? null,
      channel: "EMAIL",
      recipient: options.to,
      subject: options.subject,
      body: options.text || options.subject,
      status: errorMsg ? "FAILED" : "SENT",
      providerId: result?.data?.id ?? null,
      error: errorMsg,
    });
  } catch (logErr) {
    console.error("Error recording NotificationLog for email:", logErr);
  }

  if (errorMsg) {
    console.error("❌ Error en sendEmailWithLog:", errorMsg);
  }

  return result;
}