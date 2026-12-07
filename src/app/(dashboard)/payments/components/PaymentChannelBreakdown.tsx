"use client";

import React from "react";
import { Banknote, Building2, CreditCard, Smartphone } from "lucide-react";
import { Section } from "@/components/app";
import { formatCurrency } from "@/lib/formats";
import { cn } from "@/lib/utils";
import type { MethodKey } from "../utils/payment-helpers";

const CHANNEL_META: Array<{
  key: MethodKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  barClass: string;
  badgeClass: string;
}> = [
  {
    key: "CASH",
    label: "Efectivo",
    icon: Banknote,
    barClass: "bg-success",
    badgeClass: "text-success bg-success-subtle",
  },
  {
    key: "YAPE_PLIN",
    label: "Yape / Plin",
    icon: Smartphone,
    barClass: "bg-primary",
    badgeClass: "text-primary bg-primary/10",
  },
  {
    key: "CARD",
    label: "Tarjeta POS",
    icon: CreditCard,
    barClass: "bg-info",
    badgeClass: "text-info bg-info-subtle",
  },
  {
    key: "TRANSFER",
    label: "Transferencia",
    icon: Building2,
    barClass: "bg-warning",
    badgeClass: "text-warning bg-warning-subtle",
  },
];

interface PaymentChannelBreakdownProps {
  totals: Record<MethodKey, { amount: number; count: number }>;
  grandTotal: number;
}

export function PaymentChannelBreakdown({
  totals,
  grandTotal,
}: PaymentChannelBreakdownProps) {
  return (
    <Section
      title="Desglose de caja"
      description="Según filtros activos"
      className="lg:col-span-4 flex flex-col justify-between"
    >
      <div className="space-y-4">
        <div className="space-y-3.5">
          {CHANNEL_META.map((channel) => {
            const stat = totals[channel.key];
            const pct = grandTotal > 0 ? Math.round((stat.amount / grandTotal) * 100) : 0;
            const Icon = channel.icon;

            return (
              <div key={channel.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn("p-1.5 rounded-md shrink-0", channel.badgeClass)}>
                      <Icon className="size-3.5" />
                    </span>
                    <span className="font-medium text-foreground truncate">
                      {channel.label}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono tabular-nums">
                      ({stat.count})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-right shrink-0">
                    <span className="font-mono font-semibold text-foreground tabular-nums">
                      {formatCurrency(stat.amount)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-surface-2 text-xs text-muted-foreground font-mono tabular-nums">
                      {pct}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-300",
                      channel.barClass
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-border flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">
            Total en vista
          </span>
          <span className="text-base font-mono font-semibold text-foreground tabular-nums">
            {formatCurrency(grandTotal)}
          </span>
        </div>
      </div>
    </Section>
  );
}
