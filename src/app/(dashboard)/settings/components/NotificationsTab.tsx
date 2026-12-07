"use client";

import Link from "next/link";
import { Mail, Smartphone, Bell, ReceiptText, Cake, BarChart3, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Section } from "@/components/app";

interface NotificationsTabProps {
  formState: Record<string, string>;
  handleChange: (key: string, value: string) => void;
}

const NOTIFICATION_ITEMS = [
  {
    key: "NOTIFY_WELCOME",
    title: "Emails de Bienvenida",
    description:
      "Enviar automáticamente credenciales y código QR al registrar un nuevo socio en el gimnasio.",
    icon: Mail,
    category: "EMAIL",
  },
  {
    key: "NOTIFY_EXPIRY",
    title: "Recordatorios de Vencimiento (WhatsApp)",
    description:
      "Enviar alerta automática 3 días antes de la fecha fin de membresía vía Meta WhatsApp API.",
    icon: Smartphone,
    category: "WHATSAPP",
  },
  {
    key: "NOTIFY_PAYMENT_RECEIPT",
    title: "Recibo Digital Instantáneo (Email)",
    description:
      "Enviar comprobante de pago en PDF por correo electrónico al procesar un cobro o suscripción.",
    icon: ReceiptText,
    category: "EMAIL",
  },
  {
    key: "NOTIFY_BIRTHDAY",
    title: "Saludo Automático de Cumpleaños",
    description:
      "Enviar mensaje personalizado de felicitación por WhatsApp el día del cumpleaños del socio.",
    icon: Cake,
    category: "WHATSAPP",
  },
  {
    key: "NOTIFY_DAILY_SUMMARY",
    title: "Informe Diario para Administración",
    description:
      "Recibir correo a medianoche con el resumen de caja, ingresos totales y nuevos socios del día.",
    icon: BarChart3,
    category: "ADMIN",
  },
];

export function NotificationsTab({ formState, handleChange }: NotificationsTabProps) {
  return (
    <Section
      title="Notificaciones & Mensajería"
      description="Reglas de automatización y notificaciones para socios y administración"
      action={
        <Badge variant="info" className="gap-1.5">
          <Bell className="size-3" /> 5 Disparadores Activos
        </Badge>
      }
    >
      <div className="space-y-6">
        <div className="space-y-3">
          {NOTIFICATION_ITEMS.map((item) => {
            const Icon = item.icon;
            const isEnabled =
              formState[item.key] === "true" || formState[item.key] === undefined;

            return (
              <div
                key={item.key}
                className="flex items-center justify-between p-4 rounded-xl bg-surface border border-border hover:border-primary/40 transition-colors gap-4"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="size-9 rounded-lg bg-card border border-border flex items-center justify-center shrink-0">
                    <Icon className="size-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                      <Badge variant="neutral" className="font-mono">
                        {item.category}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-medium text-muted-foreground hidden sm:inline">
                    {isEnabled ? "Activado" : "Inactivo"}
                  </span>
                  <Switch
                    checked={isEnabled}
                    onCheckedChange={(checked) =>
                      handleChange(item.key, checked ? "true" : "false")
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Banner al Centro de Control de Comunicaciones */}
        <div className="p-5 rounded-xl bg-primary/5 border border-primary/25 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
              <Bell className="size-4 text-primary" /> Centro de Control de Notificaciones
            </h3>
            <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
              Supervisa los registros de auditoría en vivo, verifica el estado de entrega de cada
              mensaje y consulta el historial de comunicaciones enviadas a los socios.
            </p>
          </div>
          <Button asChild size="sm" className="gap-1.5 shrink-0">
            <Link href="/settings/notifications">
              Abrir Centro de Control <ExternalLink className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </Section>
  );
}
