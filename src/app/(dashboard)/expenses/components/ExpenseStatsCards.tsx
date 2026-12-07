"use client";

import React from "react";
import { TrendingDown, Briefcase, Calendar as CalendarIcon } from "lucide-react";
import { formatCurrency } from "@/lib/formats";
import { StatCard } from "@/components/app";

interface ExpenseStatsCardsProps {
  currentMonthExpenses: number;
  totalExpenses: number;
  diff: number;
  topCategory: [string, number] | undefined;
}

export function ExpenseStatsCards({
  currentMonthExpenses,
  totalExpenses,
  diff,
  topCategory,
}: ExpenseStatsCardsProps) {
  const deltaText = `${diff > 0 ? "+" : "-"}${Math.abs(diff).toFixed(1)}% vs mes anterior`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatCard
        label="Gastos este Mes"
        value={formatCurrency(currentMonthExpenses)}
        delta={deltaText}
        deltaTone={diff > 0 ? "danger" : "success"}
        icon={TrendingDown}
      />
      <StatCard
        label="Categoría Mayor Gasto"
        value={topCategory ? formatCurrency(topCategory[1]) : formatCurrency(0)}
        hint={topCategory ? topCategory[0] : "Sin registros"}
        icon={Briefcase}
      />
      <StatCard
        label="Total Histórico Registrado"
        value={formatCurrency(totalExpenses)}
        icon={CalendarIcon}
      />
    </div>
  );
}
