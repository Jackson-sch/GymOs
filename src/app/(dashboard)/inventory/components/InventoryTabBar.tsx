"use client";

import React from "react";
import { Dumbbell, Wrench, ShieldAlert, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type TabId = "EQUIPMENT" | "SCHEDULE" | "ALERTS";

interface InventoryTabBarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  totalItems: number;
  overdueCount: number;
  onCreateClick: () => void;
}

export function InventoryTabBar({
  activeTab,
  onTabChange,
  totalItems,
  overdueCount,
  onCreateClick,
}: InventoryTabBarProps) {
  const tabs: { id: TabId; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: "EQUIPMENT", label: `Catálogo (${totalItems})`, icon: Dumbbell },
    { id: "SCHEDULE", label: "Cronograma Mant.", icon: Wrench },
    { id: "ALERTS", label: "Alertas & Incidentes", icon: ShieldAlert, badge: overdueCount },
  ];

  return (
    <div className="flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-3">
      <div className="flex flex-wrap bg-surface-2 p-1 rounded-xl border border-border gap-1 w-full xl:w-auto">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "px-3.5 py-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 flex-1 sm:flex-none justify-center whitespace-nowrap cursor-pointer",
              activeTab === tab.id
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-card",
            )}
          >
            <tab.icon className="size-3.5 shrink-0" />
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <Badge
                variant={activeTab === tab.id ? "neutral" : "destructive"}
                className="font-mono tabular-nums"
              >
                {tab.badge}
              </Badge>
            )}
          </button>
        ))}
      </div>

      <Button onClick={onCreateClick} size="sm" className="h-10 px-4 w-full xl:w-auto shrink-0">
        <Plus className="size-4 mr-1.5 shrink-0" /> Registrar Nuevo Equipo
      </Button>
    </div>
  );
}
