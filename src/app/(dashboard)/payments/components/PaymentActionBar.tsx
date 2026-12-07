"use client";

import React from "react";
import { Calculator, Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PaymentForm } from "@/components/shared/forms/PaymentForm";
import { formatCurrency } from "@/lib/formats";
import { cn } from "@/lib/utils";
import type { PeriodPreset } from "../utils/payment-helpers";

const PERIOD_OPTIONS: Array<{ id: PeriodPreset; label: string }> = [
  { id: "TODAY", label: "Hoy" },
  { id: "MONTH", label: "Este mes" },
  { id: "30D", label: "30 días" },
  { id: "ALL", label: "Histórico" },
];

interface PaymentActionBarProps {
  periodPreset: PeriodPreset;
  hasDateRange: boolean;
  onSelectPeriod: (preset: PeriodPreset) => void;
  filteredCount: number;
  grandTotal: number;
  onExportCsv: () => void;
  onOpenCashClose: () => void;
  isCreateOpen: boolean;
  setIsCreateOpen: (open: boolean) => void;
  members: any[];
  plans: any[];
  trainers: any[];
  onPaymentSuccess: () => void;
}

export function PaymentActionBar({
  periodPreset,
  hasDateRange,
  onSelectPeriod,
  filteredCount,
  grandTotal,
  onExportCsv,
  onOpenCashClose,
  isCreateOpen,
  setIsCreateOpen,
  members,
  plans,
  trainers,
  onPaymentSuccess,
}: PaymentActionBarProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border rounded-xl p-3.5 shadow-xs">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-surface-2 p-1 rounded-lg border border-border">
          {PERIOD_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPeriod(p.id)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
                periodPreset === p.id && !hasDateRange
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="neutral" className="font-mono tabular-nums">
            {filteredCount} cobros
          </Badge>
          <span>
            Total:{" "}
            <strong className="text-foreground font-mono font-semibold tabular-nums">
              {formatCurrency(grandTotal)}
            </strong>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onOpenCashClose}
          className="h-9 rounded-lg text-xs font-medium gap-1.5"
        >
          <Calculator className="size-3.5 text-muted-foreground shrink-0" />
          <span>Cierre de caja</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onExportCsv}
          disabled={filteredCount === 0}
          className="h-9 rounded-lg text-xs font-medium gap-1.5"
        >
          <Download className="size-3.5 text-muted-foreground shrink-0" />
          <span>Exportar CSV</span>
        </Button>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-9 rounded-lg text-xs font-medium gap-1.5">
              <Plus className="size-3.5 shrink-0" />
              <span>Registrar cobro</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border border-border w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Procesar cobro en caja
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Vincula un socio a un plan y registra la transacción financiera.
              </DialogDescription>
            </DialogHeader>
            {isCreateOpen && (
              <PaymentForm
                members={members}
                plans={plans}
                trainers={trainers}
                onSuccess={onPaymentSuccess}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
