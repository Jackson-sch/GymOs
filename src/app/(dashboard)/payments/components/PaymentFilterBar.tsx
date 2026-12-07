"use client";

import React from "react";
import {
  Banknote,
  Building2,
  CreditCard,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/shared/DateRangePicker";
import { FilterBar } from "@/components/app";
import { cn } from "@/lib/utils";

const METHOD_FILTERS = [
  { id: "ALL", label: "Todos", icon: null },
  { id: "CASH", label: "Efectivo", icon: Banknote },
  { id: "YAPE_PLIN", label: "Yape / Plin", icon: Smartphone },
  { id: "CARD", label: "Tarjeta", icon: CreditCard },
  { id: "TRANSFER", label: "Transferencia", icon: Building2 },
];

interface PaymentFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  dateFrom: string | null;
  dateTo: string | null;
  onDateRangeChange: (range: { from: string | null; to: string | null }) => void;
  selectedMethod: string;
  onMethodChange: (method: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function PaymentFilterBar({
  search,
  onSearchChange,
  dateFrom,
  dateTo,
  onDateRangeChange,
  selectedMethod,
  onMethodChange,
  hasActiveFilters,
  onResetFilters,
}: PaymentFilterBarProps) {
  return (
    <FilterBar
      searchValue={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Buscar por socio, plan o N° de comprobante..."
      filters={
        <>
          <DateRangePicker
            from={dateFrom}
            to={dateTo}
            onSelectRange={onDateRangeChange}
            placeholder="Filtrar por fechas"
            showPresets={false}
            align="start"
          />

          <div className="flex flex-wrap items-center gap-1 bg-surface-2 p-1 rounded-lg border border-border">
            {METHOD_FILTERS.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => onMethodChange(m.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap flex items-center gap-1.5",
                    selectedMethod === m.id
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {Icon && <Icon className="size-3.5" />}
                  {m.label}
                </button>
              );
            })}
          </div>
        </>
      }
      actions={
        hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-9 px-3 rounded-lg text-xs text-muted-foreground hover:text-foreground gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Limpiar
          </Button>
        ) : undefined
      }
    />
  );
}
