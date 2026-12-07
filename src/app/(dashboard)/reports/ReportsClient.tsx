"use client";

import React, { useState, useReducer, useEffect, useMemo } from "react";
import Papa from "papaparse";
import { StackedAreaChart } from "@/components/charts/StackedAreaChart";
import { RadialDonutChart } from "@/components/charts/RadialDonutChart";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import dynamic from "next/dynamic";
import { useQueryState, parseAsString } from "nuqs";
import { KpiCards } from "./KpiCards";
import { TopMembersRanking } from "./TopMembersRanking";
import { format } from "date-fns";
import {
  FileSpreadsheet,
  BarChart3,
  CreditCard,
  Users,
  Lightbulb,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import { DateRangePicker } from "@/components/shared/DateRangePicker";
import { RosenChart } from "@/components/shared/RosenChart";
import { PageHeader, Section } from "@/components/app";
import { formatCurrency } from "@/lib/formats";
import {
  AdvancedAnalyticsPanel,
  type AdvancedAnalyticsData,
} from "./AdvancedAnalyticsPanel";

const ReportExport = dynamic(() => import("./ReportExport"), {
  ssr: false,
  loading: () => (
    <Button variant="outline" size="sm" disabled>
      Cargando PDF…
    </Button>
  ),
});

export function ReportsClient({
  kpis,
  revenueByMonth,
  attendanceByDay,
  membershipsByPlan,
  membersByStatus,
  topMembers,
  advancedAnalytics,
}: {
  kpis: any;
  revenueByMonth: any[];
  attendanceByDay: any[];
  membershipsByPlan: any[];
  membersByStatus: any[];
  topMembers: any[];
  advancedAnalytics?: AdvancedAnalyticsData | null;
}) {
  const [from, setFrom] = useQueryState("from", parseAsString);
  const [to, setTo] = useQueryState("to", parseAsString);
  const [activeTab, setActiveTab] = useState("overview");

  const [reportState, setReportState] = useReducer(
    (s: any, a: any) => ({ ...s, ...a }),
    {
      mounted: false,
      reportGeneratedDate: "",
      reportFileNameDate: "",
    },
  );
  const { mounted, reportGeneratedDate, reportFileNameDate } = reportState;

  useEffect(() => {
    const now = new Date();
    setReportState({
      mounted: true,
      reportGeneratedDate: now.toLocaleDateString("es-PE"),
      reportFileNameDate: now.toISOString().split("T")[0],
    });
  }, []);

  const revenueData = revenueByMonth.map((d: any) => ({
    name: d.month.substring(0, 3).toUpperCase(),
    value: d.revenue,
  }));

  const rosenRevenueData = revenueByMonth.slice(-5).map((d: any) => ({
    key: d.month,
    value: d.revenue,
  }));

  const planData = membershipsByPlan.map((d: any) => ({
    label: d.plan,
    value: d.count,
    color: d.color || "#8b5cf6",
  }));

  const statusData = membersByStatus.map((d: any) => ({
    label: d.status,
    value: d.count,
    color: d.color,
  }));

  const heatmapData = useMemo(() => {
    const data: number[][] = Array.from({ length: 9 }, () => Array(7).fill(0));
    attendanceByDay.forEach((d: any, i: number) => {
      const dayIndex = i % 7;
      const hourIndex = Math.floor(i / 7) % 9;
      data[hourIndex][dayIndex] = d.count;
    });
    return data;
  }, [attendanceByDay]);

  const handleExport = async (type: string) => {
    if (type === "csv") {
      const revenueSheet = Papa.unparse({
        fields: ["Mes", "Ingresos_Soles"],
        data: revenueByMonth.map((d: any) => [d.month, d.revenue]),
      });

      const plansSheet = Papa.unparse({
        fields: ["Plan", "Cantidad_Miembros"],
        data: membershipsByPlan.map((d: any) => [d.plan, d.count]),
      });

      const attendanceSheet = Papa.unparse({
        fields: ["Fecha", "Asistencias"],
        data: attendanceByDay.map((d: any) => [d.date, d.count]),
      });

      const topMembersSheet = Papa.unparse({
        fields: ["Miembro", "Asistencias", "Ultima_Asistencia"],
        data: topMembers.slice(0, 5).map((d: any) => [
          d.fullName,
          d.attendancesCount || d.visitCount,
          d.lastAttendance
            ? format(new Date(d.lastAttendance), "yyyy-MM-dd HH:mm")
            : "N/A",
        ]),
      });

      const combinedCsv = [
        "=== FLUJO DE INGRESOS MENSUAL ===",
        revenueSheet,
        "=== DISTRIBUCION POR PLANES ===",
        plansSheet,
        "=== ASISTENCIA POR DIA ===",
        attendanceSheet,
        "=== TOP 5 SOCIOS RANKING DE LEALTAD ===",
        topMembersSheet,
      ].join("\n\n");

      const blob = new Blob(["\uFEFF" + combinedCsv], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `analytics-gymos-${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 100);
    }
  };

  const applyQuickPreset = (preset: "7D" | "30D" | "MONTH" | "YEAR") => {
    const end = new Date();
    const start = new Date();
    if (preset === "7D") start.setDate(end.getDate() - 7);
    else if (preset === "30D") start.setDate(end.getDate() - 30);
    else if (preset === "MONTH") start.setDate(1);
    else if (preset === "YEAR") start.setMonth(0, 1);

    setFrom(start.toISOString().slice(0, 10));
    setTo(end.toISOString().slice(0, 10));
  };

  const insights = useMemo(() => {
    const topPlan = [...membershipsByPlan].sort((a: any, b: any) => b.count - a.count)[0];
    const bestMonth = [...revenueByMonth].sort((a: any, b: any) => b.revenue - a.revenue)[0];
    const totalMembersStatus = membersByStatus.reduce(
      (acc: number, s: any) => acc + (s.count || 0),
      0,
    );
    const activeMembers = kpis?.activeMembers ?? 0;
    const activePct =
      totalMembersStatus > 0 ? Math.round((activeMembers / totalMembersStatus) * 100) : 0;

    return {
      topPlanLabel: topPlan ? `${topPlan.plan} (${topPlan.count} socios)` : "Sin datos de planes",
      bestMonthLabel: bestMonth
        ? `${bestMonth.month} (${formatCurrency(Number(bestMonth.revenue || 0))})`
        : "Sin registros",
      activePct,
      growth: kpis?.revenueGrowth ?? 0,
    };
  }, [membershipsByPlan, revenueByMonth, membersByStatus, kpis]);

  return (
    <div className="space-y-6 pb-10 w-full">
      <PageHeader
        eyebrow="Inteligencia de Negocio"
        title="Analytics & Reportes"
        description="Rendimiento operativo, recaudación financiera y retención de socios en tiempo real."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleExport("csv")}
              className="gap-1.5"
            >
              <FileSpreadsheet className="size-4 text-success" />
              Exportar CSV
            </Button>

            {mounted && (
              <ReportExport
                kpis={kpis}
                revenueByMonth={revenueByMonth}
                attendanceByDay={attendanceByDay}
                membershipsByPlan={membershipsByPlan}
                membersByStatus={membersByStatus}
                topMembers={topMembers}
                startDate={from ? new Date(`${from}T00:00:00`) : undefined}
                endDate={to ? new Date(`${to}T23:59:59`) : undefined}
                generatedDate={reportGeneratedDate}
                fileNameDate={reportFileNameDate}
              />
            )}
          </>
        }
      />

      {/* Period Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-surface-2 p-1 rounded-lg border border-border">
            {[
              { id: "7D", label: "7D" },
              { id: "30D", label: "30D" },
              { id: "MONTH", label: "Este Mes" },
              { id: "YEAR", label: "Año" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyQuickPreset(p.id as "7D" | "30D" | "MONTH" | "YEAR")}
                className="px-2.5 py-1 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-card transition-colors cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <DateRangePicker
            from={from}
            to={to}
            onSelectRange={({ from, to }) => {
              setFrom(from);
              setTo(to);
            }}
            placeholder="Filtrar período"
            showPresets={false}
            align="start"
          />

          {(from || to) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setFrom(null);
                setTo(null);
              }}
              className="h-9 gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" />
              Limpiar
            </Button>
          )}
        </div>
      </div>

      {/* Executive Smart Insights Banner */}
      <div className="p-4 rounded-xl bg-surface border border-border flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="size-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <Lightbulb className="size-4 text-primary" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-foreground">
                Resumen Inteligente de Negocio
              </h3>
              <Badge variant="info">Auto-Insight</Badge>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Plan líder: <strong className="text-foreground">{insights.topPlanLabel}</strong>{" "}
              &bull; Pico de ingresos:{" "}
              <strong className="text-foreground">{insights.bestMonthLabel}</strong> &bull; Base
              activa:{" "}
              <strong className="text-foreground font-mono tabular-nums">
                {insights.activePct}%
              </strong>{" "}
              (crecimiento mensual:{" "}
              <strong className="text-primary font-mono tabular-nums">
                +{insights.growth}%
              </strong>
              ).
            </p>
          </div>
        </div>
      </div>

      {/* Top KPI Cards */}
      <KpiCards kpis={kpis} />

      {/* Tabbed Analytics Views */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-surface-2 border border-border p-1 rounded-xl grid grid-cols-2 sm:grid-cols-4 h-auto max-w-2xl w-full">
          <TabsTrigger
            value="overview"
            className="rounded-lg text-xs font-medium gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors"
          >
            <BarChart3 className="size-3.5" />
            Resumen Ejecutivo
          </TabsTrigger>
          <TabsTrigger
            value="finance"
            className="rounded-lg text-xs font-medium gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors"
          >
            <CreditCard className="size-3.5" />
            Finanzas & Planes
          </TabsTrigger>
          <TabsTrigger
            value="saas"
            className="rounded-lg text-xs font-medium gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors"
          >
            <TrendingUp className="size-3.5" />
            Financiero & SaaS
          </TabsTrigger>
          <TabsTrigger
            value="attendance"
            className="rounded-lg text-xs font-medium gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors"
          >
            <Users className="size-3.5" />
            Asistencia & Lealtad
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: RESUMEN EJECUTIVO */}
        <TabsContent value="overview" className="space-y-6 focus-visible:outline-hidden">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <Section
                title="Flujo de Ingresos"
                description="Rendimiento histórico de facturación"
                action={<Badge variant="neutral">Mensual</Badge>}
              >
                <StackedAreaChart
                  data={revenueData}
                  tooltipLabel="Ingresos S/."
                  height={280}
                />
              </Section>
            </div>

            <div className="lg:col-span-4">
              <Section
                title="Estados de Membresía"
                description="Salud actual de la base de socios"
                className="h-full"
              >
                <div className="flex items-center justify-center py-2">
                  <RadialDonutChart data={statusData} />
                </div>
              </Section>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <TopMembersRanking topMembers={topMembers} />
            </div>

            <div className="lg:col-span-7">
              <Section
                title="Ingresos Recientes (Crecimiento Relativo)"
                description="Visualización cuantitativa de los últimos meses de operación"
              >
                <RosenChart data={rosenRevenueData} />
              </Section>
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: FINANZAS & PLANES */}
        <TabsContent value="finance" className="space-y-6 focus-visible:outline-hidden">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Section
                title="Evolución de Recaudación"
                description="Procesamiento financiero del período"
              >
                <StackedAreaChart
                  data={revenueData}
                  tooltipLabel="Recaudación S/."
                  height={320}
                />
              </Section>
            </div>

            <div className="lg:col-span-5">
              <Section
                title="Distribución por Planes"
                description="Composición comercial de membresías"
                className="h-full"
              >
                <div className="flex items-center justify-center py-2">
                  <RadialDonutChart data={planData} />
                </div>
              </Section>
            </div>
          </div>
        </TabsContent>

        {/* TAB 3: FINANCIERO & SAAS */}
        <TabsContent value="saas" className="space-y-6 focus-visible:outline-hidden">
          <AdvancedAnalyticsPanel data={advancedAnalytics} />
        </TabsContent>

        {/* TAB 4: ASISTENCIA & LEALTAD */}
        <TabsContent value="attendance" className="space-y-6 focus-visible:outline-hidden">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <TopMembersRanking topMembers={topMembers} />
            </div>

            <div className="lg:col-span-7">
              <Section
                title="Horas Pico & Mapa de Calor"
                description="Dinámica de ingresos a sala"
                action={<Badge variant="success">Últimos 30 días</Badge>}
              >
                <ActivityHeatmap data={heatmapData} />
              </Section>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
