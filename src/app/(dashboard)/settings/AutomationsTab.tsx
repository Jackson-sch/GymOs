"use client";

import React, { useState } from "react";
import { Sparkles, Zap, Clock, Send, Loader2, AlertTriangle, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  processExpiringMembershipsAction,
  processExpiredMembershipsAction,
  processInactivityReengagementAction,
} from "@/lib/actions/cron-actions";
import { Section } from "@/components/app";

const AUTOMATIONS = [
  {
    id: "expiring",
    name: "Alertas Preventivas de Vencimiento",
    description:
      "Envía un recordatorio por Email/WhatsApp a los socios a 7, 3 y 1 días de vencer su membresía con su botón de pago online.",
    status: "ACTIVADO",
    icon: Clock,
    action: processExpiringMembershipsAction,
  },
  {
    id: "expired",
    name: "Notificación de Membresía Expirada",
    description:
      "Detecta membresías vencidas en el día 0, suspende el código QR de acceso y envía una alerta amigable de renovación.",
    status: "ACTIVADO",
    icon: AlertTriangle,
    action: processExpiredMembershipsAction,
  },
  {
    id: "inactivity",
    name: "Re-engagement por Inactividad (14 Días)",
    description:
      "Detecta deportistas activos que no registran asistencias en 14+ días y les envía un mensaje motivacional de retorno.",
    status: "ACTIVADO",
    icon: Zap,
    action: processInactivityReengagementAction,
  },
];

export function AutomationsTab() {
  const [runningAction, setRunningAction] = useState<string | null>(null);
  const automations = AUTOMATIONS;

  const handleRunManualCron = async (id: string, actionFn: () => Promise<any>) => {
    setRunningAction(id);
    toast.info("Ejecutando motor de automatización...");
    const res = await actionFn();
    setRunningAction(null);

    if (res.success) {
      toast.success(`Ejecutado con éxito. ${res.processed} registros procesados.`);
    } else {
      toast.error(res.error || "Error al ejecutar automatización");
    }
  };

  return (
    <Section
      title="Reglas & Automatizaciones de Marketing"
      description="Configura y prueba en vivo los disparadores automáticos de retención y alertas a socios."
      action={
        <Button
          size="sm"
          onClick={() =>
            handleRunManualCron("all", async () => {
              await processExpiringMembershipsAction();
              await processExpiredMembershipsAction();
              await processInactivityReengagementAction();
              return { success: true, processed: "Todas las reglas" };
            })
          }
          disabled={!!runningAction}
          className="gap-1.5"
        >
          {runningAction === "all" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Play className="size-4" />
          )}
          Ejecutar Todas
        </Button>
      }
    >
      <div className="space-y-4">
        <Badge variant="info" className="gap-1.5">
          <Sparkles className="size-3" />
          Motor de Retención Automatizado
        </Badge>

        <div className="grid grid-cols-1 gap-3.5">
          {automations.map((item) => {
            const Icon = item.icon;
            const isRunning = runningAction === item.id;
            return (
              <div
                key={item.id}
                className="p-5 rounded-xl bg-surface border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="size-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                    <Icon className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-sm font-semibold text-foreground">{item.name}</h3>
                      <Badge variant="success">{item.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <Button
                  onClick={() => handleRunManualCron(item.id, item.action)}
                  disabled={!!runningAction}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 shrink-0"
                >
                  {isRunning ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Send className="size-3.5 text-primary" />
                  )}
                  Probar Disparador
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
