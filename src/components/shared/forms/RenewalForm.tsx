"use client";

import React, { type SyntheticEvent } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { renewMembershipAction } from "@/lib/actions/membership-actions";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  ShieldCheck,
  Clock,
  Loader2,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/formats";
import { cn } from "@/lib/utils";

interface RenewalFormProps {
  member: any;
  plans: any[];
  onSuccess: () => void;
}

const PAYMENT_METHODS = [
  { value: "CASH", label: "Efectivo" },
  { value: "CARD", label: "Tarjeta" },
  { value: "TRANSFER", label: "Transferencia" },
  { value: "YAPE", label: "Yape" },
  { value: "PLIN", label: "Plin" },
];

export function RenewalForm({ member, plans, onSuccess }: RenewalFormProps) {
  const currentMembership = member.memberships?.[0];
  const initialPlanId = React.useMemo(() => {
    const currentPlanId = currentMembership?.planId || currentMembership?.plan?.id;
    if (currentPlanId && plans.some((p) => p.id === currentPlanId && p.isActive)) {
      return currentPlanId;
    }
    return "";
  }, [currentMembership, plans]);

  const hasActiveFutureMembership = Boolean(
    currentMembership &&
      currentMembership.status === "ACTIVE" &&
      currentMembership.endDate &&
      new Date(currentMembership.endDate).getTime() > Date.now()
  );

  const [selectedPlanId, setSelectedPlanId] = React.useState<string>(initialPlanId);
  const [startMode, setStartMode] = React.useState<"AUTO" | "TODAY">("AUTO");
  const [paymentMethod, setPaymentMethod] = React.useState<string>("");
  const [discountInput, setDiscountInput] = React.useState<string>("");
  const [amountPaidInput, setAmountPaidInput] = React.useState<string>("");
  const [notes, setNotes] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    const currentPlanId =
      member.memberships?.[0]?.planId || member.memberships?.[0]?.plan?.id;
    if (currentPlanId && plans.some((p) => p.id === currentPlanId && p.isActive)) {
      setSelectedPlanId(currentPlanId);
    }
  }, [member, plans]);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId);

  const computedStartDate = React.useMemo(() => {
    if (
      startMode === "AUTO" &&
      hasActiveFutureMembership &&
      currentMembership?.endDate
    ) {
      return new Date(currentMembership.endDate);
    }
    return new Date();
  }, [startMode, hasActiveFutureMembership, currentMembership]);

  const endDate = selectedPlan
    ? new Date(computedStartDate.getTime() + selectedPlan.durationDays * 86400000)
    : null;

  const basePrice = Number(selectedPlan?.price ?? 0);
  const parsedDiscount = Math.max(0, Number(discountInput || 0));
  const netPrice = Math.max(0, Number((basePrice - parsedDiscount).toFixed(2)));
  const parsedAmountPaid =
    amountPaidInput !== "" ? Math.min(netPrice, Math.max(0, Number(amountPaidInput))) : netPrice;
  const pendingBalance =
    paymentMethod && Number.isFinite(parsedAmountPaid)
      ? Math.max(0, Number((netPrice - parsedAmountPaid).toFixed(2)))
      : 0;

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedPlanId) {
      toast.error("Selecciona un plan");
      return;
    }

    setLoading(true);
    try {
      const result = await renewMembershipAction({
        memberId: member.id,
        planId: selectedPlanId,
        paymentMethod: paymentMethod || undefined,
        startMode,
        discount: parsedDiscount > 0 ? parsedDiscount : undefined,
        amountPaid:
          paymentMethod && amountPaidInput !== "" ? parsedAmountPaid : undefined,
        notes: notes || undefined,
      });

      if (result.success) {
        toast.success("Membresía renovada exitosamente");
        onSuccess();
      } else {
        toast.error(result.error || "Error al renovar");
      }
    } catch {
      toast.error("Error inesperado");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Current Status */}
      <div className="bg-surface border border-border rounded-xl p-4 space-y-2.5">
        <p className="text-xs font-semibold text-muted-foreground">Estado Actual</p>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">{member.fullName}</span>
          {currentMembership ? (
            <Badge
              variant="outline"
              className={`rounded-full text-xs px-2.5 ${
                currentMembership.status === "ACTIVE"
                  ? "bg-success-subtle text-success border-success/30"
                  : "bg-warning-subtle text-warning border-warning/30"
              }`}
            >
              {currentMembership.status === "ACTIVE" ? "Activo" : "Vencido"}
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="rounded-full text-xs px-2.5 bg-danger-subtle text-danger border-danger/30"
            >
              Sin Plan
            </Badge>
          )}
        </div>
        {currentMembership && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            <span>
              Plan: {currentMembership.plan?.name || "—"} · Vence:{" "}
              {formatDate(currentMembership.endDate)}
            </span>
          </div>
        )}
      </div>

      {hasActiveFutureMembership && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            Inicio del nuevo periodo
          </Label>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-2 border border-border">
            <button
              type="button"
              onClick={() => setStartMode("AUTO")}
              className={cn(
                "py-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                startMode === "AUTO"
                  ? "bg-card text-foreground shadow-1 ring-highlight"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Al vencer la actual
            </button>
            <button
              type="button"
              onClick={() => setStartMode("TODAY")}
              className={cn(
                "py-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                startMode === "TODAY"
                  ? "bg-card text-foreground shadow-1 ring-highlight"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Hoy (Cambio / Upgrade)
            </button>
          </div>
        </div>
      )}

      {/* Plan Selection */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">Nuevo Plan</Label>
        <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
          <SelectTrigger className="bg-background border-border text-foreground rounded-lg h-10 w-full">
            <SelectValue placeholder="Seleccionar plan..." />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border text-popover-foreground">
            {plans.flatMap((plan) => {
              if (!plan.isActive) return [];
              const days = plan.durationDays;
              const periodLabel =
                days >= 28 && days <= 31
                  ? "Mensual"
                  : days >= 85 && days <= 95
                    ? "Trimestral"
                    : days >= 175 && days <= 185
                      ? "Semestral"
                      : days >= 360
                        ? "Anual"
                        : `${days} días`;

              return [
                <SelectItem key={plan.id} value={plan.id}>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-success" />
                    <span className="font-semibold">{plan.name}</span>
                    <span className="text-xs font-medium text-primary px-2 py-0.5 rounded-md bg-primary/10">
                      {periodLabel}
                    </span>
                    <span className="text-muted-foreground">
                      — {formatCurrency(plan.price)} ({days} días)
                    </span>
                  </div>
                </SelectItem>,
              ];
            })}
          </SelectContent>
        </Select>
      </div>

      {/* Plan Preview */}
      {selectedPlan && (
        <div className="bg-success-subtle border border-success/30 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-success" />
              <p className="text-xs font-semibold text-success">Resumen de Renovación</p>
            </div>
            {pendingBalance > 0 && (
              <Badge variant="warning" className="font-mono tabular-nums">
                Saldo pendiente: {formatCurrency(pendingBalance)}
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Inicio</p>
              <p className="font-medium font-mono tabular-nums">
                {formatDate(computedStartDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Vencimiento</p>
              <p className="font-medium font-mono tabular-nums">
                {formatDate(endDate || "")}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Duración</p>
              <p className="font-medium text-foreground">
                {selectedPlan.durationDays >= 28 && selectedPlan.durationDays <= 31
                  ? "Mensual (30 días)"
                  : selectedPlan.durationDays >= 85 && selectedPlan.durationDays <= 95
                    ? "Trimestral (90 días)"
                    : selectedPlan.durationDays >= 175 && selectedPlan.durationDays <= 185
                      ? "Semestral (180 días)"
                      : selectedPlan.durationDays >= 360
                        ? "Anual (365 días)"
                        : `${selectedPlan.durationDays} días`}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Total neto</p>
              <p className="font-semibold font-mono tabular-nums text-success">
                {formatCurrency(netPrice)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Payment Method & Optional Discount / Partial */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Método de Pago</Label>
          <Select value={paymentMethod} onValueChange={setPaymentMethod}>
            <SelectTrigger className="bg-background border-border text-foreground rounded-lg h-10 w-full">
              <SelectValue placeholder="Registrar pago (opcional)..." />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border text-popover-foreground">
              {PAYMENT_METHODS.map((pm) => (
                <SelectItem key={pm.value} value={pm.value}>
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-muted-foreground" />
                    <span>{pm.label}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedPlan && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Descuento S/ (opcional)
              </Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                placeholder="0.00"
                className="h-10 font-mono"
              />
            </div>

            {paymentMethod && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Monto recibido S/ (dejar vacío = total)
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  max={netPrice}
                  value={amountPaidInput}
                  onChange={(e) => setAmountPaidInput(e.target.value)}
                  placeholder={netPrice.toFixed(2)}
                  className="h-10 font-mono"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Notes */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">Notas (opcional)</Label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ej: Renovación con descuento del 10%..."
          className="bg-background border-border rounded-lg min-h-20 resize-none"
        />
      </div>

      {/* Submit */}
      <Button
        type="submit"
        disabled={loading || !selectedPlanId}
        className="w-full h-11 rounded-lg text-xs font-semibold gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Procesando...
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4" />
            Confirmar Renovación
          </>
        )}
      </Button>
    </form>
  );
}
