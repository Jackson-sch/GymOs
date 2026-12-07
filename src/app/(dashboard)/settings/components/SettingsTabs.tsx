"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface Tab {
  id: string;
  label: string;
  icon: LucideIcon;
}

interface SettingsTabsProps {
  tabs: Tab[];
  activeTab: string;
  setActiveTab: (id: string) => void;
  setCurrentPage: (page: number) => void;
}

export function SettingsTabs({
  tabs,
  activeTab,
  setActiveTab,
  setCurrentPage,
}: SettingsTabsProps) {
  return (
    <aside className="xl:col-span-3">
      <nav
        aria-label="Secciones de configuración"
        className="surface-elevated p-2 rounded-2xl flex xl:flex-col gap-1 overflow-x-auto no-scrollbar xl:sticky xl:top-22"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id !== activeTab) setCurrentPage(1);
              }}
              className={cn(
                "group/tab relative shrink-0 xl:w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-[color,background-color] duration-200 text-xs sm:text-sm font-medium text-left cursor-pointer",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground ring-highlight"
                  : "text-muted-foreground hover:text-foreground hover:bg-surface-2"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "hidden xl:block absolute left-0 top-1/2 -translate-y-1/2 w-1 rounded-r-full bg-primary shadow-glow transition-[height,opacity] duration-300 ease-out-expo",
                  isActive ? "h-5 opacity-100" : "h-0 opacity-0"
                )}
              />
              <tab.icon
                className={cn(
                  "size-4 shrink-0 transition-colors",
                  isActive
                    ? "text-sidebar-primary"
                    : "text-muted-foreground group-hover/tab:text-foreground"
                )}
              />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
