"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Weight, CreditCard, Snowflake, Play, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Section, EmptyState, StatusBadge } from "@/components/app";
import { formatCurrency } from "@/lib/formats";
import {
  freezeMembershipAction,
  unfreezeMembershipAction,
} from "@/lib/actions/membership-actions";

export function MemberPlanDetails({
  member,
  currentMembership,
}: {
  member: any;
  currentMembership: any;
}) {
  const router = useRouter();
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [freezeReason, setFreezeReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleFreeze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMembership) return;
    setSubmitting(true);
    try {
      const res = await freezeMembershipAction(currentMembership.id, freezeReason);
      if (res.success) {
        toast.success("Membresía congelada correctamente");
        setFreezeOpen(false);
        setFreezeReason("");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo congelar la membresía");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnfreeze = async () => {
    if (!currentMembership) return;
    setSubmitting(true);
    try {
      const res = await unfreezeMembershipAction(currentMembership.id);
      if (res.success) {
        toast.success(
          `Membresía reactivada (${res.daysGranted ?? 0} días extendidos al vencimiento)`
        );
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo reactivar la membresía");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="lg:col-span-4 space-y-6">
      <Section
        title="Última Métrica"
        action={<Weight className="size-4 text-primary" />}
      >
        {member.bodyMetrics?.[0] ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-surface border border-border">
              <div className="text-xs font-medium text-muted-foreground mb-1">Peso</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                {member.bodyMetrics[0].weight} kg
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-surface border border-border">
              <div className="text-xs font-medium text-muted-foreground mb-1">Grasa</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                {member.bodyMetrics[0].bodyFat}%
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={Weight}
            title="Sin mediciones"
            description="Registra peso o composición corporal en la pestaña Progreso Físico."
          />
        )}
      </Section>

      <Section
        title="Membresía Actual"
        action={<CreditCard className="size-4 text-primary" />}
      >
        {currentMembership ? (
          (() => {
            const totalPaid =
              currentMembership.payments?.reduce(
                (acc: number, curr: any) => acc + Number(curr.amount),
                0
              ) || 0;
            const price = Number(currentMembership.price) || 0;
            const balance = price - totalPaid;
            const maxFreezeDays = Number(currentMembership.plan?.maxFreezeDays || 0);
            const frozenDays = Number(currentMembership.frozenDays || 0);
            const remainingSessions = currentMembership.remainingSessions;
            const canFreeze =
              currentMembership.status === "ACTIVE" &&
              maxFreezeDays > 0 &&
              frozenDays < maxFreezeDays;
            const isFrozen = currentMembership.status === "FROZEN";

            return (
              <div className="space-y-3">
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-semibold text-primary truncate">
                        {currentMembership.plan?.name}
                      </span>
                      <StatusBadge status={currentMembership.status} />
                    </div>
                    <div className="text-xs text-muted-foreground font-mono tabular-nums mt-1">
                      Vence el {format(new Date(currentMembership.endDate), "dd/MM/yyyy")}
                    </div>
                  </div>
                  {balance > 0 ? (
                    <div className="text-right shrink-0">
                      <Badge variant="destructive" className="mb-1">
                        Deuda
                      </Badge>
                      <div className="text-xs font-semibold text-danger font-mono tabular-nums">
                        Saldo: {formatCurrency(balance)}
                      </div>
                    </div>
                  ) : (
                    <Badge variant="success" className="shrink-0">
                      Al día
                    </Badge>
                  )}
                </div>

                {(remainingSessions != null || maxFreezeDays > 0) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {remainingSessions != null && (
                      <Badge variant="info" className="font-mono tabular-nums">
                        {remainingSessions} sesiones restantes
                      </Badge>
                    )}
                    {maxFreezeDays > 0 && (
                      <Badge variant="neutral" className="font-mono tabular-nums">
                        Congelado: {frozenDays}/{maxFreezeDays} días
                      </Badge>
                    )}
                  </div>
                )}

                {(canFreeze || isFrozen) && (
                  <div className="pt-2 border-t border-border">
                    {isFrozen ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={submitting}
                        onClick={handleUnfreeze}
                        className="w-full h-9 rounded-lg text-xs font-medium gap-1.5"
                      >
                        {submitting ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Play className="size-3.5 text-success" />
                        )}
                        Reactivar membresía
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={submitting}
                        onClick={() => setFreezeOpen(true)}
                        className="w-full h-9 rounded-lg text-xs font-medium gap-1.5"
                      >
                        <Snowflake className="size-3.5 text-info" />
                        Congelar membresía
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          <EmptyState
            icon={CreditCard}
            title="Sin membresía activa"
            description="Este socio aún no cuenta con un plan asignado."
          />
        )}
      </Section>

      <Dialog open={freezeOpen} onOpenChange={setFreezeOpen}>
        <DialogContent className="bg-card border border-border rounded-xl max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <Snowflake className="size-4 text-info" />
              Congelar membresía
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Mientras esté congelada, el acceso quedará pausado y los días utilizados se sumarán al vencimiento al reactivar.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFreeze} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="freeze-reason" className="text-xs font-medium text-muted-foreground">
                Motivo del congelamiento (opcional)
              </Label>
              <Textarea
                id="freeze-reason"
                rows={2}
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
                placeholder="Ej. Viaje o lesión médica..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFreezeOpen(false)}
                disabled={submitting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Confirmar congelamiento
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
