"use client";

import React from "react";
import { TrendingUp, Users, Calendar, AlertCircle } from "lucide-react";
import { StatCard } from "@/components/app";
import { formatCurrency } from "@/lib/formats";

export function KpiCards({ kpis }: { kpis: any }) {
  const growthVal = Number(kpis.revenueGrowth || 0);
  const growthText = `${growthVal >= 0 ? "+" : ""}${growthVal}% vs mes anterior`;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Miembros Activos"
        value={kpis.activeMembers ?? 0}
        delta={`+${kpis.newMembersThisMonth || 0} este mes`}
        deltaTone="success"
        icon={Users}
      />
      <StatCard
        label="Ingresos del Mes"
        value={formatCurrency(Number(kpis.revenueThisMonth || 0))}
        delta={growthText}
        deltaTone={growthVal >= 0 ? "success" : "danger"}
        icon={TrendingUp}
      />
      <StatCard
        label="Asistencia Hoy"
        value={kpis.attendanceToday || 0}
        hint={`${kpis.attendanceThisWeek || 0} esta semana`}
        icon={Calendar}
      />
      <StatCard
        label="Por Vencer (7 días)"
        value={kpis.expiringThisWeek || 0}
        delta="Renovación recomendada"
        deltaTone={Number(kpis.expiringThisWeek || 0) > 0 ? "warning" : "neutral"}
        icon={AlertCircle}
      />
    </div>
  );
}
