"use client";

import React, { useState, useEffect } from "react";
import { Loader2, Wallet } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { recordDebtPaymentAction } from "@/lib/actions/payments-actions";
import { formatCurrency } from "@/lib/formats";

interface SettleDebtModalProps {
  payment: any | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function SettleDebtModal({
  payment,
  open,
  onOpenChange,
  onSuccess,
}: SettleDebtModalProps) {
  const balance = Number(payment?.balanceRemaining || 0);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [reference, setReference] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && payment) {
      setAmount(balance > 0 ? balance.toFixed(2) : "");
      setMethod("CASH");
      setReference("");
    }
  }, [open, payment, balance]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;

    const numericAmount = parseFloat(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Ingresa un monto de abono válido");
      return;
    }

    setSubmitting(true);
    try {
      const res = await recordDebtPaymentAction({
        parentPaymentId: payment.id,
        amount: numericAmount,
        method,
        reference: reference.trim() || undefined,
      });

      if (res.success) {
        toast.success(
          res.remainingBalance === 0
            ? "Deuda saldada por completo"
            : `Abono registrado. Saldo restante: ${formatCurrency(res.remainingBalance ?? 0)}`
        );
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error(res.error || "No se pudo registrar el abono");
      }
    } catch {
      toast.error("Error al procesar el abono");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border border-border rounded-xl max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Wallet className="size-4 text-primary" />
            Saldar deuda pendiente
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Registra un abono para el comprobante{" "}
            <span className="font-mono font-medium text-foreground">
              {payment?.invoiceNumber || "S/N"}
            </span>{" "}
            de {payment?.member?.fullName || "Socio"}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-warning/30 bg-warning-subtle p-3.5 flex items-center justify-between">
            <span className="text-xs font-medium text-warning">Saldo pendiente</span>
            <span className="text-base font-mono font-semibold text-warning tabular-nums">
              {formatCurrency(balance)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="debt-amount" className="text-xs font-medium text-muted-foreground">
                Monto a abonar (S/)
              </Label>
              <Input
                id="debt-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={balance > 0 ? balance.toFixed(2) : undefined}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="font-mono font-semibold tabular-nums"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Método de pago
              </Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Efectivo</SelectItem>
                  <SelectItem value="YAPE">Yape</SelectItem>
                  <SelectItem value="PLIN">Plin</SelectItem>
                  <SelectItem value="CARD">Tarjeta (POS)</SelectItem>
                  <SelectItem value="TRANSFER">Transferencia</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="debt-ref" className="text-xs font-medium text-muted-foreground">
              Referencia / N° operación (opcional)
            </Label>
            <Input
              id="debt-ref"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Ej. OP-902134"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting} className="gap-2">
              {submitting && <Loader2 className="size-4 animate-spin" />}
              Registrar abono
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
