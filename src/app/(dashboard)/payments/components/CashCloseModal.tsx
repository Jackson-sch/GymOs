"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Calculator, History, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  createCashCloseAction,
  getCashCloseHistoryAction,
  getCashClosePreviewAction,
} from "@/lib/actions/cash-close-actions";
import { computeCashCloseTotals } from "@/lib/invoice-sequence";
import { formatCurrency, formatDate } from "@/lib/formats";
import { cn } from "@/lib/utils";

interface CashCloseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface PreviewData {
  periodStart: string;
  periodEnd: string;
  paymentsCount: number;
  suggestedOpeningCash: number;
  cashTotal: number;
  cardTotal: number;
  transferTotal: number;
  yapePlinTotal: number;
  expensesTotal: number;
  grandCollected: number;
}

export function CashCloseModal({ open, onOpenChange, onSuccess }: CashCloseModalProps) {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [openingCash, setOpeningCash] = useState("0");
  const [countedCash, setCountedCash] = useState("0");
  const [notes, setNotes] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [previewRes, historyRes] = await Promise.all([
        getCashClosePreviewAction(),
        getCashCloseHistoryAction(6),
      ]);

      if (previewRes.success && previewRes.data) {
        const data = previewRes.data;
        setPreview(data);
        const suggestedOpen = Number(data.suggestedOpeningCash || 0);
        const expectedDefault = Math.max(
          0,
          suggestedOpen + Number(data.cashTotal || 0) - Number(data.expensesTotal || 0)
        );
        setOpeningCash(suggestedOpen.toFixed(2));
        setCountedCash(expectedDefault.toFixed(2));
      } else {
        toast.error(previewRes.error || "No se pudo previsualizar la caja");
      }

      if (historyRes.success && Array.isArray(historyRes.data)) {
        setHistory(historyRes.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setNotes("");
      loadData();
    }
  }, [open, loadData]);

  const totals = useMemo(() => {
    const openVal = parseFloat(openingCash) || 0;
    const countedVal = parseFloat(countedCash) || 0;
    return computeCashCloseTotals({
      openingCash: openVal,
      cashTotal: preview?.cashTotal ?? 0,
      expensesTotal: preview?.expensesTotal ?? 0,
      countedCash: countedVal,
    });
  }, [openingCash, countedCash, preview]);

  const handleCreateClose = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await createCashCloseAction({
        openingCash: parseFloat(openingCash) || 0,
        countedCash: parseFloat(countedCash) || 0,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        toast.success("Cierre de caja registrado correctamente");
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error(res.error || "No se pudo registrar el cierre");
      }
    } catch {
      toast.error("Error inesperado al cerrar caja");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border border-border w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Calculator className="size-4 text-primary" />
            Cierre de caja diario
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Arqueo de ingresos no cerrados, egresos operativos y efectivo contado en caja.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="size-5 animate-spin text-primary" />
            <span className="text-xs">Calculando movimientos pendientes de cierre...</span>
          </div>
        ) : (
          <form onSubmit={handleCreateClose} className="space-y-5">
            {preview && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    Desde{" "}
                    <strong className="text-foreground font-mono">
                      {formatDate(preview.periodStart, "d MMM, HH:mm")}
                    </strong>
                  </span>
                  <Badge variant="neutral" className="font-mono tabular-nums">
                    {preview.paymentsCount} comprobantes abiertos
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-xs text-muted-foreground">Efectivo</p>
                    <p className="text-sm font-mono font-semibold text-foreground tabular-nums mt-0.5">
                      {formatCurrency(preview.cashTotal)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-xs text-muted-foreground">Yape / Plin</p>
                    <p className="text-sm font-mono font-semibold text-foreground tabular-nums mt-0.5">
                      {formatCurrency(preview.yapePlinTotal)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-xs text-muted-foreground">Tarjeta POS</p>
                    <p className="text-sm font-mono font-semibold text-foreground tabular-nums mt-0.5">
                      {formatCurrency(preview.cardTotal)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-xs text-muted-foreground">Transferencia</p>
                    <p className="text-sm font-mono font-semibold text-foreground tabular-nums mt-0.5">
                      {formatCurrency(preview.transferTotal)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-xs text-muted-foreground">Egresos período</p>
                    <p className="text-sm font-mono font-semibold text-destructive tabular-nums mt-0.5">
                      - {formatCurrency(preview.expensesTotal)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-primary/30 bg-surface-2 p-3">
                    <p className="text-xs text-muted-foreground">Total cobrado</p>
                    <p className="text-sm font-mono font-semibold text-primary tabular-nums mt-0.5">
                      {formatCurrency(preview.grandCollected)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="opening-cash" className="text-xs font-medium text-muted-foreground">
                  Efectivo inicial en caja (S/)
                </Label>
                <Input
                  id="opening-cash"
                  type="number"
                  step="0.01"
                  min="0"
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  className="font-mono font-semibold tabular-nums"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="counted-cash" className="text-xs font-medium text-muted-foreground">
                  Efectivo físico contado (S/)
                </Label>
                <Input
                  id="counted-cash"
                  type="number"
                  step="0.01"
                  min="0"
                  value={countedCash}
                  onChange={(e) => setCountedCash(e.target.value)}
                  className="font-mono font-semibold tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">Efectivo esperado en caja</p>
                <p className="text-base font-mono font-semibold text-foreground tabular-nums">
                  {formatCurrency(totals.expectedCash)}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-muted-foreground">Diferencia (arqueo)</p>
                <p
                  className={cn(
                    "text-base font-mono font-semibold tabular-nums",
                    totals.difference === 0
                      ? "text-success"
                      : totals.difference > 0
                        ? "text-info"
                        : "text-destructive"
                  )}
                >
                  {totals.difference > 0 ? "+" : ""}
                  {formatCurrency(totals.difference)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="close-notes" className="text-xs font-medium text-muted-foreground">
                Observaciones (opcional)
              </Label>
              <Textarea
                id="close-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas del turno, billetes faltantes o entregas..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Lock className="size-4" />
                )}
                Confirmar cierre de caja
              </Button>
            </DialogFooter>
          </form>
        )}

        {history.length > 0 && (
          <div className="pt-4 border-t border-border space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <History className="size-3.5" />
              Últimos cierres registrados
            </div>
            <div className="space-y-2">
              {history.map((item) => {
                const diff = Number(item.difference || 0);
                return (
                  <div
                    key={item.id}
                    className="rounded-lg border border-border bg-surface px-3 py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {item.closedBy?.name || "Responsable"} ·{" "}
                        <span className="font-mono text-muted-foreground">
                          {formatDate(item.createdAt, "d MMM, HH:mm")}
                        </span>
                      </p>
                      <p className="text-muted-foreground font-mono tabular-nums">
                        {item._count?.payments ?? 0} pagos · Esperado{" "}
                        {formatCurrency(item.expectedCash)} · Contado{" "}
                        {formatCurrency(item.countedCash)}
                      </p>
                    </div>
                    <Badge
                      variant={diff === 0 ? "success" : diff > 0 ? "info" : "destructive"}
                      className="font-mono tabular-nums shrink-0"
                    >
                      {diff > 0 ? "+" : ""}
                      {formatCurrency(diff)}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
