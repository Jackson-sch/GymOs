"use client";

import React, { useEffect, useMemo, useState } from "react";
import { FileCheck2, Loader2 } from "lucide-react";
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
import { issueElectronicDocumentAction } from "@/lib/actions/sunat-actions";
import { computeIgvBreakdown } from "@/lib/sunat-billing";
import { formatCurrency } from "@/lib/formats";

interface SunatDocumentModalProps {
  payment: any | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function SunatDocumentModal({
  payment,
  open,
  onOpenChange,
  onSuccess,
}: SunatDocumentModalProps) {
  const [docType, setDocType] = useState<"BOLETA" | "FACTURA">("BOLETA");
  const [docNumber, setDocNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && payment) {
      setDocType("BOLETA");
      setDocNumber(payment.member?.dni || "");
      setCustomerName(payment.member?.fullName || "Cliente General");
    }
  }, [open, payment]);

  const breakdown = useMemo(
    () => computeIgvBreakdown(Number(payment?.amount || 0)),
    [payment]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;

    setSubmitting(true);
    try {
      const res = await issueElectronicDocumentAction({
        paymentId: payment.id,
        docType,
        customerDocType: docType === "FACTURA" ? "RUC" : "DNI",
        customerDocNumber: docNumber,
        customerName,
      });

      if (res.success && res.data) {
        toast.success(`CPE emitido: ${res.data.fullNumber} (${res.data.status})`);
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error(res.error || "No se pudo emitir el comprobante SUNAT");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border border-border rounded-xl max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <FileCheck2 className="size-4 text-primary" />
            Emitir CPE Electrónico (SUNAT)
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Genera Boleta o Factura electrónica vinculada al pago{" "}
            <span className="font-mono font-medium text-foreground">
              {payment?.invoiceNumber || "S/N"}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Tipo de comprobante
              </Label>
              <Select
                value={docType}
                onValueChange={(v) => setDocType(v as "BOLETA" | "FACTURA")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BOLETA">Boleta (B001)</SelectItem>
                  <SelectItem value="FACTURA">Factura (F001)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sunat-doc" className="text-xs font-medium text-muted-foreground">
                {docType === "FACTURA" ? "RUC (11 dígitos)" : "DNI / CE"}
              </Label>
              <Input
                id="sunat-doc"
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                placeholder={docType === "FACTURA" ? "20123456789" : "71234567"}
                className="font-mono"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sunat-name" className="text-xs font-medium text-muted-foreground">
              {docType === "FACTURA" ? "Razón social" : "Nombre completo"}
            </Label>
            <Input
              id="sunat-name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
            />
          </div>

          <div className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Op. Gravada (Subtotal)</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(breakdown.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>IGV (18%)</span>
              <span className="font-mono tabular-nums">{formatCurrency(breakdown.igv)}</span>
            </div>
            <div className="flex justify-between font-semibold text-foreground pt-1 border-t border-border">
              <span>Importe Total</span>
              <span className="font-mono text-primary tabular-nums">
                {formatCurrency(breakdown.total)}
              </span>
            </div>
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
              {submitting && <Loader2 className="size-4 animate-spin" />}
              Emitir {docType === "FACTURA" ? "Factura" : "Boleta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
