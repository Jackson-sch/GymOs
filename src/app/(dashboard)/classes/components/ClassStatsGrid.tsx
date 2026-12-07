"use client";

import React from "react";
import { Calendar as CalendarIcon, Clock, Users, UserCheck } from "lucide-react";
import { StatCard } from "@/components/app";

interface ClassStats {
  todayCount: number;
  totalBookings: number;
  occupancyRate: number;
  totalMins: number;
  trainersCount: number;
}

export function ClassStatsGrid({ stats }: { stats: ClassStats }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Programadas Hoy"
        value={`${stats.todayCount}`}
        delta="Para esta fecha"
        deltaTone="neutral"
        icon={CalendarIcon}
      />
      <StatCard
        label="Reservas Confirmadas"
        value={stats.totalBookings}
        delta={`${stats.occupancyRate}% ocupación`}
        deltaTone="success"
        icon={Users}
      />
      <StatCard
        label="Instructores Activos"
        value={stats.trainersCount}
        delta="Staff disponible"
        deltaTone="info"
        icon={UserCheck}
      />
      <StatCard
        label="Tiempo Total"
        value={`${stats.totalMins} min`}
        delta="Sesiones del día"
        deltaTone="warning"
        icon={Clock}
      />
    </div>
  );
}
