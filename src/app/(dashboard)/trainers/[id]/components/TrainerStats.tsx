"use client";

import React from "react";
import { Calendar, Trophy, Users, Target } from "lucide-react";
import { StatCard } from "@/components/app";

interface TrainerStatsProps {
  classesThisWeek: any[];
  completedClasses: number;
  uniqueMembers: number;
  commissionPct: number | null;
}

export function TrainerStats({
  classesThisWeek,
  completedClasses,
  uniqueMembers,
  commissionPct,
}: TrainerStatsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard label="Clases Semanales" value={classesThisWeek.length} icon={Calendar} />
      <StatCard label="Clases Dictadas" value={completedClasses} icon={Trophy} />
      <StatCard label="Alumnos Únicos" value={uniqueMembers} icon={Users} />
      <StatCard
        label="Comisión Actual"
        value={commissionPct ? `${commissionPct}%` : "10%"}
        icon={Target}
      />
    </div>
  );
}
