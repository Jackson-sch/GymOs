"use client";

import React from "react";
import { Users, Cake, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { StatCard, Section } from "@/components/app";
import { cn } from "@/lib/utils";

const getOccupancyLevel = (pct: number) => {
  if (pct >= 85) {
    return {
      label: "Aforo Concurrido",
      badgeVariant: "destructive" as const,
      barColor: "bg-danger",
    };
  }
  if (pct >= 50) {
    return {
      label: "Aforo Moderado",
      badgeVariant: "warning" as const,
      barColor: "bg-warning",
    };
  }
  return {
    label: "Aforo Óptimo",
    badgeVariant: "success" as const,
    barColor: "bg-success",
  };
};

export function LiveStatusMonitor({
  occupancy,
  stats,
}: {
  occupancy: number;
  stats: any;
}) {
  const maxCapacity = 100;
  const occupancyPct = Math.min(100, Math.round((occupancy / maxCapacity) * 100));
  const level = getOccupancyLevel(occupancyPct);

  return (
    <div className="lg:col-span-4 space-y-5">
      {/* Live Room Occupancy Meter Card */}
      <Section
        title="Aforo en Vivo"
        action={<Badge variant={level.badgeVariant}>{level.label}</Badge>}
      >
        <div className="space-y-4">
          <div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-4xl font-semibold font-mono tabular-nums tracking-tight text-foreground">
                {occupancy}
              </span>
              <span className="text-xs font-mono tabular-nums font-medium text-muted-foreground">
                / {maxCapacity} máx.
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Socios activos entrenando en sala
            </p>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="w-full h-2.5 bg-surface-2 rounded-full overflow-hidden border border-border">
              <div
                className={cn("h-full rounded-full transition-all duration-500", level.barColor)}
                style={{ width: `${occupancyPct}%` }}
              />
            </div>
            <div className="flex justify-between text-xs font-mono tabular-nums text-muted-foreground">
              <span>0%</span>
              <span className="font-medium text-foreground">{occupancyPct}% lleno</span>
              <span>100%</span>
            </div>
          </div>
        </div>
      </Section>

      {/* Quick Access Stats */}
      <div className="grid grid-cols-2 gap-4">
        <StatCard
          label="Ingresos Hoy"
          value={stats.totalToday || 0}
          icon={Users}
        />
        <StatCard
          label="Cumpleaños"
          value={stats.birthdaysToday || 0}
          icon={Cake}
          deltaTone="info"
        />
      </div>

      {/* Distribution by Plan */}
      <Section
        title="Distribución de Socios"
        action={
          <Badge variant="neutral" className="gap-1">
            <Zap className="size-3 text-primary" />
            Por plan
          </Badge>
        }
      >
        <div className="space-y-3">
          {stats.planDistribution && stats.planDistribution.length > 0 ? (
            stats.planDistribution.map((plan: any) => {
              const planPct =
                occupancy > 0 ? Math.min(100, Math.round((plan.value / occupancy) * 100)) : 0;
              return (
                <div key={plan.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-foreground truncate">{plan.name}</span>
                    <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                      {plan.value} ({planPct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden border border-border">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${planPct}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-muted-foreground text-center py-4">
              Esperando registros de socios en sala...
            </p>
          )}
        </div>
      </Section>
    </div>
  );
}
