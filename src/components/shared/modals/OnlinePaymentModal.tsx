"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, CreditCard, Lock, Sparkles, CheckCircle2, ShieldCheck, Zap } from "lucide-react";
import { toast } from "sonner";
import { createMercadoPagoPreferenceAction, getCulqiConfigAction, processCulqiChargeAction } from "@/lib/actions/online-payments-actions";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface OnlinePaymentModalProps {
  member: any;
  currentMembership: any;
  plans: any[];
}

declare global {
  interface Window {
    CulqiCheckout?: any;
    Culqi?: any;
  }
}

export function OnlinePaymentModal({ member, currentMembership, plans }: OnlinePaymentModalProps) {
  const [open, setOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    currentMembership?.plan?.id || (plans?.[0]?.id ?? "")
  );
  const [gateway, setGateway] = useState<"MERCADOPAGO" | "CULQI">("MERCADOPAGO");
  const [loading, setLoading] = useState(false);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  useEffect(() => {
    // Cargar script de Culqi dinámicamente si no existe
    if (typeof window !== "undefined" && !document.querySelector("script[src='https://checkout.culqi.com/js/v4']")) {
      const script = document.createElement("script");
      script.src = "https://checkout.culqi.com/js/v4";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const handlePayment = async () => {
    if (!selectedPlan) {
      toast.error("Seleccione un plan válido.");
      return;
    }

    setLoading(true);

    try {
      if (gateway === "MERCADOPAGO") {
        const result = await createMercadoPagoPreferenceAction({
          planId: selectedPlan.id,
          memberId: member.id,
        });

        if (result.success && result.initPoint) {
          toast.loading("Redirigiendo a Mercado Pago Seguro...");
          window.location.href = result.initPoint;
        } else {
          toast.error(result.error || "No se pudo iniciar el pago con Mercado Pago.");
          setLoading(false);
        }
      } else if (gateway === "CULQI") {
        const culqiConfig = await getCulqiConfigAction(selectedPlan.id);

        if (!culqiConfig.success || !culqiConfig.publicKey) {
          toast.error(culqiConfig.error || "Error inicializando Culqi.");
          setLoading(false);
          return;
        }

        if (!window.CulqiCheckout) {
          toast.error("El SDK de pago de Culqi aún no ha cargado. Por favor intente en unos segundos.");
          setLoading(false);
          return;
        }

        const culqiCheckout = new window.CulqiCheckout({
          publicKey: culqiConfig.publicKey,
          settings: {
            title: "GymOS - Club VIP",
            currency: "PEN",
            amount: culqiConfig.amount,
            description: `Membresía: ${selectedPlan.name}`,
          },
          client: {
            email: member.email || "socio@gymos.club",
          },
          options: {
            modal: true,
            style: {
              logo: "https://gymos.club/logo.png",
              maincolor: "#ec4899",
            },
          },
          token: async (token: any) => {
            toast.loading("Procesando cargo con Culqi...");
            try {
              const res = await processCulqiChargeAction({
                token: token.id,
                memberId: member.id,
                planId: selectedPlan.id,
              });

              toast.dismiss();

              if (res.success) {
                toast.success("¡Pago completado y membresía activada con éxito!");
                setOpen(false);
              } else {
                toast.error(res.error || "El pago fue declinado o no pudo ser registrado.");
              }
            } catch (err: any) {
              toast.dismiss();
              toast.error("Ocurrió un error inesperado al procesar el pago.");
            } finally {
              setLoading(false);
            }
          },
          close: () => {
            setLoading(false);
          },
        });

        culqiCheckout.open();
      }
    } catch (error: any) {
      console.error("[Payment Handler Error]", error);
      toast.error("Ocurrió un error al procesar la solicitud.");
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full h-10 rounded-lg bg-primary/10 hover:bg-primary/15 text-primary border-primary/30 text-xs font-semibold gap-2 transition-colors"
        >
          <Sparkles className="size-4 text-primary" />
          Renovar / Pagar Online
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg bg-popover text-popover-foreground border-border rounded-xl p-6 space-y-5">
        <DialogHeader className="space-y-1.5">
          <div className="flex items-center gap-2 text-primary mb-1">
            <CreditCard className="size-4" />
            <span className="text-xs font-semibold">Pasarela Protegida</span>
          </div>
          <DialogTitle className="text-lg font-semibold tracking-tight">Renovación de Membresía</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Selecciona tu plan y método de pago preferido. Todas las transacciones están encriptadas.
          </DialogDescription>
        </DialogHeader>

        {/* Selector de Planes */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-muted-foreground">
            Selecciona tu Plan
          </div>
          <div className="grid grid-cols-1 gap-2.5 max-h-56 overflow-y-auto pr-1">
            {plans.map((p) => {
              const isSelected = p.id === selectedPlanId;
              const isCurrent = currentMembership?.plan?.id === p.id;
              const days = p.durationDays;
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

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlanId(p.id)}
                  className={cn(
                    "w-full text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between cursor-pointer",
                    isSelected
                      ? "bg-primary/10 border-primary text-foreground"
                      : "bg-surface border-border hover:border-primary/40 text-foreground"
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">{p.name}</span>
                      <span className="text-xs font-medium text-primary px-2 py-0.5 rounded-md bg-primary/10 border border-primary/25">
                        {periodLabel}
                      </span>
                      {isCurrent && (
                        <Badge variant="outline" className="text-xs border-success/30 bg-success-subtle text-success px-2 py-0">
                          Tu Plan Actual
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1">{p.description || `Acceso válido por ${p.durationDays} días`}</p>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <span className="text-lg font-mono font-semibold tabular-nums text-primary">S/ {p.price}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pasarela Selector */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-muted-foreground">
            Método de Pago Seguro
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setGateway("MERCADOPAGO")}
              className={cn(
                "p-3.5 rounded-xl border flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer",
                gateway === "MERCADOPAGO"
                  ? "bg-info-subtle border-info text-foreground"
                  : "bg-surface border-border hover:border-info/40 text-muted-foreground"
              )}
            >
              <div className="size-9 rounded-lg bg-info-subtle border border-info/30 flex items-center justify-center text-info">
                <CreditCard className="size-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">Mercado Pago</p>
                <p className="text-xs text-muted-foreground">QR, Tarjetas y Saldo</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setGateway("CULQI")}
              className={cn(
                "p-3.5 rounded-xl border flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer",
                gateway === "CULQI"
                  ? "bg-primary/10 border-primary text-foreground"
                  : "bg-surface border-border hover:border-primary/40 text-muted-foreground"
              )}
            >
              <div className="size-9 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
                <Zap className="size-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">Culqi Perú</p>
                <p className="text-xs text-muted-foreground">Yape, Plin y Tarjetas</p>
              </div>
            </button>
          </div>
        </div>

        {/* Resumen Final */}
        <div className="pt-4 border-t border-border flex items-center justify-between gap-4">
          <div>
            <span className="text-xs text-muted-foreground font-medium">Total a pagar:</span>
            <p className="text-xl font-mono font-semibold tabular-nums text-foreground">S/ {selectedPlan?.price || "0.00"}</p>
          </div>
          <Button
            onClick={handlePayment}
            disabled={loading || !selectedPlan}
            className="h-10 px-5 rounded-lg font-semibold text-xs gap-2"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
            Proceder al Pago
          </Button>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground font-mono">
          <ShieldCheck className="size-3.5 text-success" />
          <span>SSL Secure Encryption 256-bit</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
