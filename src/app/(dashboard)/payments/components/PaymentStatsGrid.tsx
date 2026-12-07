"use client";

import React from "react";
import { DollarSign, Receipt, Smartphone, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/app";
import { formatCurrency } from "@/lib/formats";

interface PaymentStatsGridProps {
  metrics: {
    todayTotal: number;
    todayCount: number;
    monthTotal: number;
    monthCount: number;
    topMethod: string;
    avgTicket: number;
  };
}

export function PaymentStatsGrid({ metrics }: PaymentStatsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Ingresos de hoy"
        value={formatCurrency(metrics.todayTotal)}
        delta={`${metrics.todayCount} cobros hoy`}
        deltaTone="success"
        icon={DollarSign}
      />
      <StatCard
        label="Ingresos este mes"
        value={formatCurrency(metrics.monthTotal)}
        delta={`${metrics.monthCount} en el mes`}
        deltaTone="info"
        icon={TrendingUp}
      />
      <StatCard
        label="Método de pago top"
        value={metrics.topMethod}
        delta="Mayor preferencia"
        deltaTone="neutral"
        icon={Smartphone}
      />
      <StatCard
        label="Ticket promedio"
        value={formatCurrency(metrics.avgTicket)}
        delta="Promedio mensual"
        deltaTone="warning"
        icon={Receipt}
      />
    </div>
  );
}
