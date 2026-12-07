import twilio from "twilio";
import { getConfig } from "./config";

let twilioClient: twilio.Twilio | null = null;
let twilioPhone: string | null = null;

async function getTwilio() {
  if (twilioClient && twilioPhone) {
    return { client: twilioClient, phone: twilioPhone };
  }
  
  const [accountSid, authToken, phoneNumber] = await Promise.all([
    getConfig("TWILIO_ACCOUNT_SID"),
    getConfig("TWILIO_AUTH_TOKEN"),
    getConfig("TWILIO_PHONE_NUMBER"),
  ]);
  
  if (!accountSid || !authToken || !phoneNumber) {
    throw new Error("Twilio credentials no configuradas");
  }
  
  twilioClient = twilio(accountSid, authToken);
  twilioPhone = phoneNumber;
  
  return { client: twilioClient, phone: twilioPhone };
}

export interface SendSMSOptions {
  to: string;
  body: string;
}

export async function sendSMS({ to, body }: SendSMSOptions) {
  const { client, phone } = await getTwilio();
  
  const formattedTo = to.startsWith("+") ? to : `+51${to}`;
  
  const result = await client.messages.create({
    body,
    from: phone,
    to: formattedTo,
  });

  return result;
}

export async function sendSMSWithLog(options: SendSMSOptions, memberId?: string, type?: string) {
  try {
    const result = await sendSMS(options);
    
    if (memberId) {
      const { prisma } = await import("../lib/prisma");
      await prisma.appNotification.create({
        data: {
          memberId,
          type: type || "INFO",
          title: "SMS Enviado",
          message: options.body,
        },
      });
    }

    try {
      const { recordNotificationDelivery } = await import("./notification-delivery");
      await recordNotificationDelivery({
        memberId: memberId ?? null,
        channel: "SMS",
        recipient: options.to,
        body: options.body,
        status: "SENT",
        providerId: result?.sid ?? null,
      });
    } catch (logErr) {
      console.error("Error recording NotificationLog for SMS:", logErr);
    }
    
    return result;
  } catch (error: unknown) {
    console.error("[SMS Error]: Fallo al enviar SMS", error);
    const errorMsg = error instanceof Error ? error.message : "Error de red";

    if (memberId) {
      try {
        const { prisma } = await import("../lib/prisma");
        await prisma.appNotification.create({
          data: {
            memberId,
            type: "ERROR",
            title: "Fallo de Envío SMS",
            message: `No se pudo enviar el SMS (${errorMsg})`,
          },
        });
      } catch (dbErr) {
        console.error("No se pudo registrar notificación de error SMS:", dbErr);
      }
    }

    try {
      const { recordNotificationDelivery } = await import("./notification-delivery");
      await recordNotificationDelivery({
        memberId: memberId ?? null,
        channel: "SMS",
        recipient: options.to,
        body: options.body,
        status: "FAILED",
        error: errorMsg,
      });
    } catch (logErr) {
      console.error("Error recording failed NotificationLog for SMS:", logErr);
    }

    return { success: false, error: errorMsg || "Fallo al enviar SMS" };
  }
}

