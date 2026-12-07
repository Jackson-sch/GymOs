"use client";

import React from "react";
import {
  Activity,
  Award,
  Building2,
  DollarSign,
  Repeat,
  TrendingUp,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Section, StatCard } from "@/components/app";
import { formatCurrency } from "@/lib/formats";

export interface AdvancedAnalyticsData {
  mrr: number;
  arpu: number;
  churnRatePct: number;
  retentionRatePct: number;
  estimatedLtv: number;
  activeMembershipsCount: number;
  pnl: {
    membershipRevenue: number;
    posRevenue: number;
    operatingExpenses: number;
    payrollExpenses: number;
    grossRevenue: number;
    totalExpenses: number;
    netProfit: number;
    marginPct: number;
  };
  classOccupancyPct: number;
  totalClassesAnalyzed: number;
  trainerPerformance: Array<{
    id: string;
    fullName: string;
    classesCount: number;
    bookingsCount: number;
  }>;
  cohorts: Array<{
    month: string;
    cohortSize: number;
    retainedCount: number;
    retentionPct: number;
  }>;
  branchComparison: Array<{
    id: string;
    name: string;
    activeMembers: number;
    revenue: number;
    checkins: number;
  }>;
}

export function AdvancedAnalyticsPanel({
  data,
}: {
  data: AdvancedAnalyticsData | null | undefined;
}) {
  if (!data) {
    return (
      <EmptyState
        icon={Activity}
        title="Sin analítica disponible"
        description="Aún no hay suficientes movimientos para calcular métricas SaaS."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="MRR Normalizado"
          value={formatCurrency(data.mrr)}
          icon={Repeat}
          delta={`${data.activeMembershipsCount} activas`}
          deltaTone="info"
          hint={`ARPU: ${formatCurrency(data.arpu)}`}
        />
        <StatCard
          label="Retención / Churn (30d)"
          value={`${data.retentionRatePct}%`}
          icon={Users}
          delta={`Churn ${data.churnRatePct}%`}
          deltaTone={data.churnRatePct <= 8 ? "success" : "warning"}
        />
        <StatCard
          label="LTV Estimado"
          value={formatCurrency(data.estimatedLtv)}
          icon={TrendingUp}
          deltaTone="success"
          hint="Valor de vida por socio"
        />
        <StatCard
          label="Margen Neto (P&L Mes)"
          value={`${data.pnl.marginPct}%`}
          icon={DollarSign}
          delta={formatCurrency(data.pnl.netProfit)}
          deltaTone={data.pnl.netProfit >= 0 ? "success" : "danger"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Section
          title="Estado de Resultados (P&L del Mes)"
          description="Consolidado de ingresos (membresías + POS) menos egresos operativos y nómina"
          className="lg:col-span-6"
        >
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-2.5">
              <span className="text-muted-foreground">Ingresos por Membresías</span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {formatCurrency(data.pnl.membershipRevenue)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-2.5">
              <span className="text-muted-foreground">Ingresos POS (Productos)</span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {formatCurrency(data.pnl.posRevenue)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-2.5">
              <span className="text-muted-foreground">Egresos Operativos</span>
              <span className="font-mono font-semibold text-destructive tabular-nums">
                - {formatCurrency(data.pnl.operatingExpenses)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-2.5">
              <span className="text-muted-foreground">Nómina Pagada</span>
              <span className="font-mono font-semibold text-destructive tabular-nums">
                - {formatCurrency(data.pnl.payrollExpenses)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-primary/30 bg-surface-2 px-4 py-3">
              <span className="font-semibold text-foreground">Utilidad Neta</span>
              <span className="text-base font-mono font-semibold text-primary tabular-nums">
                {formatCurrency(data.pnl.netProfit)}
              </span>
            </div>
          </div>
        </Section>

        <Section
          title="Retención por Cohortes (Últimos 4 meses)"
          description="Porcentaje de socios captados por mes que permanecen activos hoy"
          className="lg:col-span-6"
        >
          <div className="space-y-3">
            {data.cohorts.map((c) => (
              <div
                key={c.month}
                className="rounded-lg border border-border bg-surface p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground capitalize">{c.month}</span>
                  <span className="font-mono text-muted-foreground tabular-nums">
                    {c.retainedCount}/{c.cohortSize} activos ({c.retentionPct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.min(100, c.retentionPct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Section
          title="Clases & Rendimiento de Entrenadores"
          description={`Ocupación promedio de clases (60d): ${data.classOccupancyPct}% sobre ${data.totalClassesAnalyzed} sesiones`}
          action={<Award className="size-4 text-primary" />}
          className="lg:col-span-6"
        >
          {data.trainerPerformance.length === 0 ? (
            <EmptyState
              icon={Award}
              title="Sin sesiones recientes"
              description="No hay clases registradas en los últimos 60 días."
            />
          ) : (
            <div className="space-y-2">
              {data.trainerPerformance.map((tr) => (
                <div
                  key={tr.id}
                  className="rounded-lg border border-border bg-surface px-3.5 py-2.5 flex items-center justify-between text-xs"
                >
                  <span className="font-semibold text-foreground">{tr.fullName}</span>
                  <div className="flex items-center gap-2 font-mono tabular-nums">
                    <Badge variant="neutral">{tr.classesCount} clases</Badge>
                    <Badge variant="info">{tr.bookingsCount} reservas</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section
          title="Comparativo entre Sedes"
          description="Socios activos, recaudación del mes y asistencias por sucursal"
          action={<Building2 className="size-4 text-primary" />}
          className="lg:col-span-6"
        >
          {data.branchComparison.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="Sin sedes registradas"
              description="Agrega sedes en Administración para ver el comparativo."
            />
          ) : (
            <div className="space-y-2">
              {data.branchComparison.map((branch) => (
                <div
                  key={branch.id}
                  className="rounded-lg border border-border bg-surface px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <span className="font-semibold text-foreground">{branch.name}</span>
                  <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                    <Badge variant="neutral">{branch.activeMembers} socios</Badge>
                    <Badge variant="info">{branch.checkins} check-ins</Badge>
                    <Badge variant="success">{formatCurrency(branch.revenue)}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}
