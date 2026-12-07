"use client";

import React from "react";
import { LayoutGrid, List } from "lucide-react";
import { FilterBar } from "@/components/app";
import { cn } from "@/lib/utils";

interface InventoryControlBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  viewMode: "grid" | "list";
  onViewModeChange: (mode: "grid" | "list") => void;
}

const STATUS_OPTIONS = [
  { id: "ALL", label: "Todos" },
  { id: "OPERATIONAL", label: "Operativo" },
  { id: "MAINTENANCE", label: "En Mantenimiento" },
  { id: "OUT_OF_SERVICE", label: "Fuera de Servicio" },
] as const;

export function InventoryControlBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  viewMode,
  onViewModeChange,
}: InventoryControlBarProps) {
  return (
    <FilterBar
      searchValue={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Buscar por equipo, categoría o N° de serie..."
      filters={
        <div className="flex bg-surface-2 p-1 rounded-lg border border-border overflow-x-auto custom-scrollbar">
          {STATUS_OPTIONS.map((st) => (
            <button
              type="button"
              key={st.id}
              onClick={() => onStatusFilterChange(st.id)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer",
                statusFilter === st.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-card",
              )}
            >
              {st.label}
            </button>
          ))}
        </div>
      }
      actions={
        <div className="flex p-1 bg-surface-2 rounded-lg border border-border">
          <button
            type="button"
            onClick={() => onViewModeChange("grid")}
            className={cn(
              "p-1.5 rounded-md text-xs transition-colors cursor-pointer",
              viewMode === "grid"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
            title="Vista Cuadrícula"
            aria-label="Vista Cuadrícula"
          >
            <LayoutGrid className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("list")}
            className={cn(
              "p-1.5 rounded-md text-xs transition-colors cursor-pointer",
              viewMode === "list"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
            title="Vista Lista Tabla"
            aria-label="Vista Lista Tabla"
          >
            <List className="size-4" />
          </button>
        </div>
      }
    />
  );
}
