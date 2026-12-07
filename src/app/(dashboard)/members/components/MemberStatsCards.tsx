"use client";

import React from "react";
import { AlertTriangle, UserCheck, UserPlus, Users, UserX } from "lucide-react";
import { StatCard, type StatDeltaTone } from "@/components/app";
import { cn } from "@/lib/utils";

interface MemberStatsProps {
  stats: {
    totalCount: number;
    activeCount: number;
    newThisMonth: number;
    expiringCount: number;
    inactiveCount: number;
    activePct: number;
  };
  activeFilter?: string;
  onSelectFilter?: (filter: string) => void;
}

export function MemberStatsCards({
  stats,
  activeFilter,
  onSelectFilter,
}: MemberStatsProps) {
  const cards: Array<{
    id: string;
    label: string;
    value: React.ReactNode;
    delta: string;
    deltaTone: StatDeltaTone;
    icon: React.ComponentType<{ className?: string }>;
    clickable: boolean;
  }> = [
    {
      id: "ALL",
      label: "Socios registrados",
      value: stats.totalCount,
      delta: "Total base",
      deltaTone: "neutral",
      icon: Users,
      clickable: true,
    },
    {
      id: "ACTIVE",
      label: "Membresías vigentes",
      value: stats.activeCount,
      delta: `${stats.activePct}% activos`,
      deltaTone: "success",
      icon: UserCheck,
      clickable: true,
    },
    {
      id: "NEW",
      label: "Nuevos este mes",
      value: `+${stats.newThisMonth}`,
      delta: "Mes en curso",
      deltaTone: "info",
      icon: UserPlus,
      clickable: false,
    },
    {
      id: "EXPIRING",
      label: "Por vencer (7 días)",
      value: stats.expiringCount,
      delta: stats.expiringCount > 0 ? "Atención" : "Al día",
      deltaTone: stats.expiringCount > 0 ? "warning" : "neutral",
      icon: AlertTriangle,
      clickable: true,
    },
    {
      id: "INACTIVE",
      label: "Sin vigencia",
      value: stats.inactiveCount,
      delta: "Inactivos",
      deltaTone: stats.inactiveCount > 0 ? "danger" : "neutral",
      icon: UserX,
      clickable: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4">
      {cards.map((card) => {
        const isSelected = card.clickable && activeFilter === card.id;
        const cardNode = (
          <StatCard
            label={card.label}
            value={card.value}
            delta={card.delta}
            deltaTone={card.deltaTone}
            icon={card.icon}
            className={cn(
              "text-left w-full transition-colors",
              card.clickable && "hover:border-primary/40",
              isSelected && "ring-2 ring-primary/30 border-primary"
            )}
          />
        );

        if (card.clickable) {
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectFilter?.(card.id)}
              className="text-left focus:outline-none rounded-xl"
            >
              {cardNode}
            </button>
          );
        }

        return <div key={card.id}>{cardNode}</div>;
      })}
    </div>
  );
}
