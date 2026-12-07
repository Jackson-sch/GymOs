"use client";

import React from "react";
import { 
  TrendingUp, 
  Weight, 
  Activity, 
  Calendar,
  ChevronRight,
  Target,
  Scale,
  CheckCircle2,
  Dumbbell,
  Clock,
  Camera
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { StackedAreaChart } from "@/components/charts/StackedAreaChart";
import { cn } from "@/lib/utils";
import { PageHeader, StatCard, Section } from "@/components/app";

const getChange = (current: number, prev: number) => {
  if (!prev) return null;
  const diff = current - prev;
  return {
    value: Math.abs(diff).toFixed(1),
    isIncrease: diff > 0,
  };
};
import { Badge } from "@/components/ui/badge";
import Image from "next/image";

interface ProgressClientProps {
  initialData: any;
}

export function ProgressClient({ initialData }: ProgressClientProps) {
  const { bodyMetrics, attendances, workoutLogs } = initialData;

  const latest = bodyMetrics[0] || {};
  const previous = bodyMetrics[1] || {};

  const weightChange = getChange(latest.weight, previous.weight);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Mi Progreso"
        description="Monitorea tus cambios físicos y actividad de entrenamiento"
        badge="Evolución Física"
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Peso Actual"
          value={latest.weight ? `${latest.weight} kg` : "-- kg"}
          delta={weightChange ? `${weightChange.isIncrease ? "+" : "-"}${weightChange.value} kg` : undefined}
          deltaTone={weightChange ? (weightChange.isIncrease ? "danger" : "success") : undefined}
          icon={Weight}
        />
        <StatCard
          label="Grasa Corporal"
          value={latest.bodyFat ? `${latest.bodyFat}%` : "-- %"}
          icon={Activity}
        />
        <StatCard
          label="Entrenamientos"
          value={`${workoutLogs.length} sesiones`}
          icon={Target}
        />
        <StatCard
          label="Asistencias"
          value={`${attendances.length} visitas`}
          icon={Calendar}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weight Chart */}
        <Section title="Evolución de Peso" description="Histórico de peso corporal">
          <div className="w-full">
            {bodyMetrics.length > 0 ? (
              <StackedAreaChart
                data={bodyMetrics.map((m: any) => ({
                  name: format(parseISO(m.measuredAt), "d MMM", { locale: es }) + ` (${m.id.substring(0, 3)})`,
                  value: m.weight
                })).reverse()}
              />
            ) : (
              <div className="h-56 rounded-xl border border-dashed border-border bg-surface flex items-center justify-center text-xs text-muted-foreground italic">
                Sin datos suficientes para graficar
              </div>
            )}
          </div>
        </Section>

        {/* Workout History List */}
        <Section title="Historial de Entrenamiento" description="Sesiones completadas">
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {workoutLogs.length > 0 ? (
              workoutLogs.map((log: any) => (
                <div key={log.id} className="flex items-center justify-between p-3.5 rounded-xl bg-surface border border-border hover:bg-surface-2 transition-colors">
                  <div className="flex items-center gap-3.5">
                    <div className="bg-primary/10 p-2 rounded-lg border border-primary/25">
                      <Clock className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">{format(parseISO(log.date), "d 'de' MMMM", { locale: es })}</p>
                      <p className="text-xs text-muted-foreground">{format(parseISO(log.date), "yyyy")}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/25 font-mono text-xs">
                      {log._count?.exercises || 0} Ejercicios
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 rounded-xl border border-dashed border-border bg-surface text-xs text-muted-foreground italic">
                Aún no has registrado entrenamientos
              </div>
            )}
          </div>
        </Section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Measurements List */}
        <Section title="Historial de Medidas" description="Evaluaciones corporales">
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {bodyMetrics.length > 0 ? (
              bodyMetrics.map((m: any) => (
                <div key={m.id} className="flex items-center justify-between p-3.5 rounded-xl bg-surface border border-border hover:bg-surface-2 transition-colors">
                  <div className="flex items-center gap-3.5">
                    <div className="bg-surface-2 p-2 rounded-lg border border-border">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">{format(parseISO(m.measuredAt), "d 'de' MMMM", { locale: es })}</p>
                      <p className="text-xs text-muted-foreground">{format(parseISO(m.measuredAt), "yyyy")}</p>
                    </div>
                  </div>
                  <div className="flex gap-5 text-right">
                    <div>
                      <p className="text-sm font-semibold font-mono text-foreground tabular-nums">{m.weight} kg</p>
                      <p className="text-xs text-muted-foreground">Peso</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold font-mono text-foreground tabular-nums">{m.bodyFat}%</p>
                      <p className="text-xs text-muted-foreground">Grasa</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 rounded-xl border border-dashed border-border bg-surface text-xs text-muted-foreground italic">
                Aún no hay mediciones corporales registradas
              </div>
            )}
          </div>
        </Section>

        {/* Attendance Log */}
        <Section title="Registro de Asistencia" description="Ingresos recientes al gimnasio">
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {attendances.length > 0 ? (
              attendances.map((a: any) => (
                <div key={a.id} className="p-3.5 rounded-xl bg-surface border border-border flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-success-subtle flex items-center justify-center border border-success/30 shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-success" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground capitalize truncate">{format(parseISO(a.checkIn), "EEEE d 'de' MMMM", { locale: es })}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Entrada: {format(parseISO(a.checkIn), "HH:mm")}</span>
                      {a.checkOut && (
                        <span>Salida: {format(parseISO(a.checkOut), "HH:mm")}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 rounded-xl border border-dashed border-border bg-surface text-xs text-muted-foreground italic">
                No tienes asistencias registradas este mes
              </div>
            )}
          </div>
        </Section>
      </div>

      {/* Visual Progress Gallery */}
      <Section title="Galería de Progreso Visual" description="Comparativa fotográfica por medición">
        {bodyMetrics.some((m: any) => m.photoFrontUrl || m.photoBackUrl || m.photoSideUrl) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {bodyMetrics.flatMap((metric: any) => {
              if (!(metric.photoFrontUrl || metric.photoBackUrl || metric.photoSideUrl)) return [];
              return [
              <div key={metric.id} className="p-4 rounded-xl border border-border flex flex-col gap-3 bg-surface">
                <div className="flex justify-between items-center text-xs font-semibold px-3 py-1.5 bg-background border border-border rounded-lg">
                  <span className="text-foreground">{format(parseISO(metric.measuredAt), "dd MMM yyyy", { locale: es })}</span>
                  <span className="text-primary font-mono tabular-nums">{metric.weight ? `${metric.weight} kg` : ""}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {metric.photoFrontUrl ? (
                    <div className="relative aspect-square rounded-lg overflow-hidden bg-surface-2 border border-border">
                      <Image src={metric.photoFrontUrl} alt="Frontal" fill sizes="(max-width: 768px) 33vw, 20vw" className="object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-popover/90 border-t border-border p-1 text-xs font-medium text-center text-foreground">Frontal</div>
                    </div>
                  ) : <div className="aspect-square bg-surface-2 rounded-lg flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border text-center p-1">Sin Frontal</div>}
                  {metric.photoBackUrl ? (
                    <div className="relative aspect-square rounded-lg overflow-hidden bg-surface-2 border border-border">
                      <Image src={metric.photoBackUrl} alt="Espalda" fill sizes="(max-width: 768px) 33vw, 20vw" className="object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-popover/90 border-t border-border p-1 text-xs font-medium text-center text-foreground">Espalda</div>
                    </div>
                  ) : <div className="aspect-square bg-surface-2 rounded-lg flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border text-center p-1">Sin Espalda</div>}
                  {metric.photoSideUrl ? (
                    <div className="relative aspect-square rounded-lg overflow-hidden bg-surface-2 border border-border">
                      <Image src={metric.photoSideUrl} alt="Perfil" fill sizes="(max-width: 768px) 33vw, 20vw" className="object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-popover/90 border-t border-border p-1 text-xs font-medium text-center text-foreground">Perfil</div>
                    </div>
                  ) : <div className="aspect-square bg-surface-2 rounded-lg flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border text-center p-1">Sin Perfil</div>}
                </div>
              </div>
              ];
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed border-border rounded-xl bg-surface">
            <Camera className="w-8 h-8 mb-2.5 text-muted-foreground/60" />
            <p className="text-sm font-medium text-foreground">Sin fotos de progreso registradas</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">Tus fotos corporales subidas en cada medición se mostrarán aquí para evaluar tu transformación.</p>
          </div>
        )}
      </Section>
    </div>
  );
}
