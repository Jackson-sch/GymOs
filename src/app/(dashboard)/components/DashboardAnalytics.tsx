"use client";

import React from "react";
import { Activity, Flame, PieChart, TrendingUp } from "lucide-react";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import { RadialDonutChart } from "@/components/charts/RadialDonutChart";
import { StackedAreaChart } from "@/components/charts/StackedAreaChart";
import { Badge } from "@/components/ui/badge";
import { LivePulse, Section } from "@/components/app";
import { cn } from "@/lib/utils";
import { RecentActivityCard } from "./RecentActivityCard";

interface DashboardAnalyticsProps {
  revenueData: any[];
  planData: any[];
  weeklyData: any[];
  activityData: any[];
  heatmapData: any;
  occupancy: { percentage: number; count: number };
  selectedBranchName: string;
}

export function DashboardAnalytics({
  revenueData,
  planData,
  weeklyData,
  activityData,
  heatmapData,
  occupancy,
  selectedBranchName,
}: DashboardAnalyticsProps) {
  return (
    <>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-stretch">
        <Section
          title="Recaudación de ingresos"
          description="Evolución financiera consolidada"
          icon={TrendingUp}
          action={<Badge variant="neutral">Últimos 6 meses</Badge>}
          className="xl:col-span-7 min-w-0"
        >
          <div className="w-full overflow-hidden">
            <StackedAreaChart
              data={revenueData.map((d: any) => ({ name: d.key, value: d.value }))}
              tooltipLabel="S/."
            />
          </div>
        </Section>

        <Section
          title="Planes populares"
          description="Composición de membresías activas"
          icon={PieChart}
          className="xl:col-span-5 min-w-0"
        >
          <div className="w-full overflow-hidden">
            <RadialDonutChart data={planData} />
          </div>
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-stretch">
        <Section
          title="Tendencia semanal de accesos"
          description="Tráfico diario de asistencia"
          icon={Activity}
          className="xl:col-span-7 min-w-0"
        >
          <div className="w-full overflow-hidden">
            <StackedAreaChart data={weeklyData} />
          </div>
        </Section>

        <RecentActivityCard activityData={activityData} />
      </div>

      <Section
        title="Mapa de calor de concurrencia"
        description={`Horas pico de asistencia en ${selectedBranchName}`}
        icon={Flame}
        action={
          <div className="flex items-center gap-3 text-left sm:text-right">
            <LivePulse
              tone={
                occupancy.percentage > 80
                  ? "danger"
                  : occupancy.percentage > 50
                    ? "warning"
                    : "primary"
              }
            />
            <div>
              <p className="text-xs text-muted-foreground">Capacidad actual</p>
              <p
                className={cn(
                  "text-xs font-mono tabular-nums font-semibold",
                  occupancy.percentage > 80
                    ? "text-danger"
                    : occupancy.percentage > 50
                      ? "text-warning"
                      : "text-success"
                )}
              >
                {occupancy.percentage}% ocupación ({occupancy.count} en sala)
              </p>
            </div>
          </div>
        }
      >
        <div className="w-full overflow-hidden">
          <ActivityHeatmap data={heatmapData} />
        </div>
      </Section>
    </>
  );
}
