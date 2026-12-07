"use client";

import React from "react";
import { User, TrendingUp, Dumbbell, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";

interface MemberProfileTabNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const TABS = [
  { id: "GENERAL", label: "Expediente & Membresía", icon: User },
  { id: "PROGRESS", label: "Progreso Físico", icon: TrendingUp },
  { id: "ROUTINE", label: "Rutina Prescrita", icon: Dumbbell },
  { id: "PAYMENTS", label: "Historial de Pagos", icon: Receipt },
] as const;

export function MemberProfileTabNav({ activeTab, onTabChange }: MemberProfileTabNavProps) {
  return (
    <nav
      aria-label="Secciones del perfil del socio"
      className="flex items-center gap-1 overflow-x-auto no-scrollbar border-t border-border bg-surface px-4 sm:px-6 py-2"
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "shrink-0 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer",
              isActive
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-surface-2",
            )}
          >
            <tab.icon className="size-3.5 shrink-0" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
