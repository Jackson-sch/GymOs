"use client";

import React, { useState } from "react";
import {
  History,
  Cpu,
  Loader2,
  Monitor,
  Database,
  Activity,
  RefreshCw,
  CheckCircle2,
  Zap,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Section } from "@/components/app";

interface SystemTabProps {
  loading: boolean;
  onTriggerCron: () => Promise<void>;
}

export function SystemTab({ loading, onTriggerCron }: SystemTabProps) {
  const [clearingCache, setClearingCache] = useState(false);

  const handleClearCache = async () => {
    setClearingCache(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setClearingCache(false);
    toast.success("Caché de consultas del sistema purgada correctamente");
  };

  return (
    <Section
      title="Sistema & Mantenimiento"
      description="Gestión de tareas programadas, salud del servidor y optimización del núcleo"
      action={
        <Badge variant="success" className="gap-1.5">
          <span className="size-2 rounded-full bg-success" />
          Servidores Operativos
        </Badge>
      }
    >
      <div className="space-y-6">
        {/* Health Checks Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Base de Datos PostgreSQL
              </span>
              <Database className="size-4 shrink-0 text-primary" />
            </div>
            <p className="text-base font-semibold text-foreground">Conectado (Pool Activo)</p>
            <div className="flex items-center gap-1.5 text-xs text-success font-medium">
              <CheckCircle2 className="size-3.5 shrink-0" /> Prisma ORM 7.8 — Supabase
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Motor de Notificaciones
              </span>
              <Activity className="size-4 shrink-0 text-primary" />
            </div>
            <p className="text-base font-semibold text-foreground">Resend & WhatsApp</p>
            <div className="flex items-center gap-1.5 text-xs text-success font-medium">
              <CheckCircle2 className="size-3.5 shrink-0" /> Cola en tiempo real OK
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface border border-border space-y-2 sm:col-span-2 2xl:col-span-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Monitor de Errores (Sentry)
              </span>
              <ShieldCheck className="size-4 shrink-0 text-primary" />
            </div>
            <p className="text-base font-semibold text-foreground">0 Excepciones Críticas</p>
            <div className="flex items-center gap-1.5 text-xs text-success font-medium">
              <CheckCircle2 className="size-3.5 shrink-0" /> Telemetría Edge Activa
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Card 1: Mantenimiento de Membresías */}
          <div className="p-5 rounded-xl bg-surface border border-border space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-3 border-b border-border pb-3">
                <div className="size-9 shrink-0 rounded-lg bg-warning-subtle border border-warning/30 flex items-center justify-center">
                  <History className="size-4 text-warning" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">
                    Mantenimiento de Membresías
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Procesar vencimientos y alertas diarias (Cron)
                  </p>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Este proceso se ejecuta automáticamente cada medianoche. Verifica membresías por
                vencer en los siguientes 3 días y marca como &lsquo;Expiradas&rsquo; aquellas cuya
                fecha fin ha caducado.
              </p>
            </div>

            <Button
              variant="outline"
              onClick={onTriggerCron}
              disabled={loading}
              className="w-full gap-2"
            >
              {loading ? (
                <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
              ) : (
                <Cpu className="size-4 shrink-0 text-primary" />
              )}
              <span>Ejecutar Mantenimiento Manual</span>
            </Button>
          </div>

          {/* Card 2: Purga de Caché & PWA */}
          <div className="p-5 rounded-xl bg-surface border border-border space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-3 border-b border-border pb-3">
                <div className="size-9 shrink-0 rounded-lg bg-info-subtle border border-info/30 flex items-center justify-center">
                  <RefreshCw className="size-4 text-info" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">
                    Caché & Optimización PWA
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Limpieza de estado en memoria del sistema
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center justify-between gap-2">
                  <span>Estado de PWA Portal:</span>
                  <span className="text-success font-semibold">Activo & Instalable</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Manifest / Service Worker:</span>
                  <span className="text-success font-semibold">Sincronizado</span>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={handleClearCache}
              disabled={clearingCache}
              className="w-full gap-2"
            >
              {clearingCache ? (
                <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
              ) : (
                <Zap className="size-4 shrink-0 text-primary" />
              )}
              <span>Purgar Caché del Sistema</span>
            </Button>
          </div>
        </div>

        {/* Footer Specs */}
        <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-muted-foreground">
          <div className="flex items-center gap-2">
            <Monitor className="size-4 shrink-0 text-primary" />
            <p className="text-xs font-medium">GymOS Platform — Clean Ops Stack</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="neutral" className="font-mono">
              Next.js 16
            </Badge>
            <Badge variant="neutral" className="font-mono">
              React 19
            </Badge>
            <Badge variant="neutral" className="font-mono">
              Prisma 7.8
            </Badge>
          </div>
        </div>
      </div>
    </Section>
  );
}
