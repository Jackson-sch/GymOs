"use client";

import React from "react";
import { MapPin, Users, UserCheck, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/app";
import { formatCurrency } from "@/lib/formats";

interface BranchNetworkStatsProps {
  totalBranches: number;
  activeCount: number;
  totalMembers: number;
  totalAttendances: number;
  totalRevenue: number;
}

export function BranchNetworkStats({
  totalBranches,
  activeCount,
  totalMembers,
  totalAttendances,
  totalRevenue,
}: BranchNetworkStatsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Red de Sucursales"
        value={`${totalBranches} Sedes`}
        delta={`${activeCount} Activas`}
        deltaTone="success"
        icon={MapPin}
      />
      <StatCard
        label="Socios Distribuidos"
        value={totalMembers.toLocaleString("es-PE")}
        delta="Red Global"
        deltaTone="info"
        icon={Users}
      />
      <StatCard
        label="Asistencias Totales"
        value={totalAttendances.toLocaleString("es-PE")}
        delta="Marcaciones"
        deltaTone="neutral"
        icon={UserCheck}
      />
      <StatCard
        label="Recaudación Consolidada"
        value={formatCurrency(totalRevenue)}
        delta="Facturación Red"
        deltaTone="success"
        icon={TrendingUp}
      />
    </div>
  );
}
