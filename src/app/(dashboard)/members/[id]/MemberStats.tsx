"use client";

import React from "react";
import { Calendar, CreditCard, Clock, Weight } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { StatCard } from "@/components/app";

export function MemberStats({
  attendancesThisMonth,
  currentMembership,
  lastWeight,
}: {
  attendancesThisMonth: number;
  currentMembership: any;
  lastWeight: string | number;
}) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Asistencias Mes"
        value={attendancesThisMonth}
        icon={Calendar}
      />
      <StatCard
        label="Plan Actual"
        value={currentMembership?.plan?.name || "Sin Plan"}
        icon={CreditCard}
      />
      <StatCard
        label="Vencimiento"
        value={
          currentMembership?.endDate
            ? format(new Date(currentMembership.endDate), "dd MMM", { locale: es })
            : "N/A"
        }
        icon={Clock}
      />
      <StatCard
        label="Último Peso"
        value={lastWeight ? `${lastWeight} kg` : "---"}
        icon={Weight}
      />
    </div>
  );
}
