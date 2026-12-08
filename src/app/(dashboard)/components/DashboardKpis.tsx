"use client";

import React from "react";
import {
  AlertTriangle,
  Calendar,
  CreditCard,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  ActivityRing,
  LivePulse,
  NumberTicker,
  SpotlightCard,
  StatCard,
} from "@/components/app";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/formats";

export interface DashboardStatsData {
  totalMembers?: number;
  revenue?: number;
  attendanceToday?: number;
  newMembers?: number;
  expiringMemberships?: number;
  classesToday?: number;
  activeTrend?: string;
  revenueTrend?: string;
  newMemberTrend?: string;
}

interface DashboardKpisProps {
  stats: DashboardStatsData | null;
  loading: boolean;
  occupancy?: { percentage: number; count: number };
  revenueTrendPoints?: number[];
}

export function DashboardKpis({
  stats,
  loading,
  occupancy,
  revenueTrendPoints,
}: DashboardKpisProps) {
  const occupancyPct = Math.round(occupancy?.percentage ?? 0);
  const occupancyTone =
    occupancyPct > 80 ? "text-danger" : occupancyPct > 50 ? "text-warning" : "text-primary";

  const expiringCount = stats?.expiringMemberships ?? 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 stagger">
      {/* Row 1: Hero Revenue (5 cols) + Live Occupancy (4 cols) + Active Members (3 cols) */}
      <StatCard
        hero
        className="md:col-span-2 xl:col-span-5"
        label="Ingresos del mes"
        value={
          stats?.revenue !== undefined ? (
            <NumberTicker value={stats.revenue} format={formatCurrency} />
          ) : (
            "—"
          )
        }
        icon={CreditCard}
        delta={stats?.revenueTrend ?? "—"}
        deltaTone="success"
        hint="Recaudación consolidada"
        trend={revenueTrendPoints}
        loading={loading}
      />

      <SpotlightCard className="xl:col-span-4 p-5 flex flex-col justify-between gap-4 text-card-foreground">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
            Asistencia hoy
          </span>
          <span className="inline-flex items-center rounded-full border border-primary/35 bg-primary/10 px-2.5 py-0.5">
            <LivePulse tone="primary" label="En vivo" />
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-10 w-20" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="size-19 rounded-full" />
          </div>
        ) : (
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="font-display text-3xl sm:text-4xl font-semibold tabular-nums text-foreground leading-none">
                {stats?.attendanceToday !== undefined ? (
                  <NumberTicker value={stats.attendanceToday} />
                ) : (
                  "—"
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {occupancy?.count ?? 0} socios en sala ahora
              </p>
            </div>

            <ActivityRing
              value={occupancyPct / 100}
              size={76}
              stroke={7}
              toneClassName={occupancyTone}
              className="shrink-0"
            >
              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                {occupancyPct}%
              </span>
            </ActivityRing>
          </div>
        )}
      </SpotlightCard>

      <StatCard
        className="xl:col-span-3"
        label="Socios activos"
        value={
          stats?.totalMembers !== undefined ? (
            <NumberTicker value={stats.totalMembers} />
          ) : (
            "—"
          )
        }
        icon={Users}
        delta={stats?.activeTrend ?? "—"}
        deltaTone="success"
        hint="Membresías vigentes"
        loading={loading}
      />

      {/* Row 2: 3 equal operational KPIs (4 cols each) */}
      <StatCard
        className="xl:col-span-4"
        label="Nuevos socios (mes)"
        value={
          stats?.newMembers !== undefined ? (
            <NumberTicker value={stats.newMembers} format={(n) => `+${n}`} />
          ) : (
            "—"
          )
        }
        icon={TrendingUp}
        delta={stats?.newMemberTrend ?? "—"}
        deltaTone="success"
        loading={loading}
      />

      <StatCard
        className="xl:col-span-4"
        label="Por vencer (7 días)"
        value={
          stats?.expiringMemberships !== undefined ? (
            <NumberTicker value={stats.expiringMemberships} />
          ) : (
            "—"
          )
        }
        icon={AlertTriangle}
        delta={expiringCount > 0 ? "Atención" : "Al día"}
        deltaTone={expiringCount > 0 ? "warning" : "neutral"}
        loading={loading}
      />

      <StatCard
        className="xl:col-span-4"
        label="Clases hoy"
        value={
          stats?.classesToday !== undefined ? (
            <NumberTicker value={stats.classesToday} />
          ) : (
            "—"
          )
        }
        icon={Calendar}
        delta="Programadas"
        deltaTone="info"
        loading={loading}
      />
    </div>
  );
}
