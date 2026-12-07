"use client";

import React from "react";
import { Users, Cake, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  ActivityRing,
  LivePulse,
  NumberTicker,
  Section,
  SpotlightCard,
  StatCard,
} from "@/components/app";

const getOccupancyLevel = (pct: number) => {
  if (pct >= 85) {
    return {
      label: "Aforo Concurrido",
      badgeVariant: "destructive" as const,
      ringTone: "text-danger",
      pulseTone: "danger" as const,
    };
  }
  if (pct >= 50) {
    return {
      label: "Aforo Moderado",
      badgeVariant: "warning" as const,
      ringTone: "text-warning",
      pulseTone: "warning" as const,
    };
  }
  return {
    label: "Aforo Óptimo",
    badgeVariant: "success" as const,
    ringTone: "text-primary",
    pulseTone: "primary" as const,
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
      {/* Live Room Occupancy Ring Card */}
      <SpotlightCard className="relative overflow-hidden p-5 space-y-5 text-card-foreground">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-mesh opacity-60" />

        <div className="relative flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LivePulse tone={level.pulseTone} />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Aforo en Vivo
            </span>
          </div>
          <Badge variant={level.badgeVariant}>{level.label}</Badge>
        </div>

        <div className="relative flex items-center justify-between gap-4">
          <ActivityRing
            value={occupancyPct / 100}
            size={108}
            stroke={9}
            toneClassName={level.ringTone}
            className="shrink-0"
          >
            <NumberTicker
              value={occupancy}
              className="font-display text-3xl font-semibold text-foreground leading-none"
            />
            <span className="text-xs font-mono text-muted-foreground mt-0.5">
              / {maxCapacity}
            </span>
          </ActivityRing>

          <div className="space-y-1.5 min-w-0 text-right">
            <p className="font-display text-2xl font-semibold tabular-nums text-foreground">
              {occupancyPct}%
            </p>
            <p className="text-xs text-muted-foreground leading-snug">
              Socios activos entrenando en sala
            </p>
          </div>
        </div>
      </SpotlightCard>

      {/* Quick Access Stats */}
      <div className="grid grid-cols-2 gap-4 stagger">
        <StatCard
          label="Ingresos Hoy"
          value={<NumberTicker value={stats.totalToday || 0} />}
          icon={Users}
        />
        <StatCard
          label="Cumpleaños"
          value={<NumberTicker value={stats.birthdaysToday || 0} />}
          icon={Cake}
          deltaTone="info"
        />
      </div>

      {/* Distribution by Plan */}
      <Section
        title="Distribución de Socios"
        icon={Zap}
        action={<Badge variant="neutral">Por plan</Badge>}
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
