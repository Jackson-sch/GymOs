"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  EmptyState,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components/app";
import { markNotificationAsRead } from "@/lib/actions/notification-actions";
import { formatCurrency, formatDate } from "@/lib/formats";
import { cn } from "@/lib/utils";

interface PortalPaymentsData {
  member: { id: string; fullName: string; email: string | null };
  organizationSlug: string | null;
  organizationName: string;
  activeMembership: any | null;
  payments: any[];
  notifications: any[];
  plans: any[];
}

export function PortalPaymentsClient({ data }: { data: PortalPaymentsData }) {
  const router = useRouter();
  const [markingId, setMarkingId] = useState<string | null>(null);

  const handleMarkRead = async (id: string) => {
    setMarkingId(id);
    try {
      const res = await markNotificationAsRead(id);
      if (res.success) {
        toast.success("Notificación marcada como leída");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo actualizar");
      }
    } finally {
      setMarkingId(null);
    }
  };

  const renewHref = data.organizationSlug ? `/join/${data.organizationSlug}` : null;

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        title="Pagos, Recibos y Notificaciones"
        description="Consulta tu membresía, descarga tus comprobantes y revisa tus avisos"
        actions={
          renewHref ? (
            <Button asChild size="sm" className="gap-1.5">
              <Link href={renewHref}>
                <CreditCard className="size-4" />
                Renovar plan online
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
          ) : undefined
        }
      />

      {/* Active Membership Card */}
      <Section
        title="Estado de Membresía"
        description={`Organización: ${data.organizationName}`}
      >
        {data.activeMembership ? (
          <div className="rounded-xl border border-border bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-base font-semibold text-foreground">
                  {data.activeMembership.plan?.name || "Plan Activo"}
                </span>
                <StatusBadge status={data.activeMembership.status} />
                {data.activeMembership.remainingSessions != null && (
                  <Badge variant="info" className="font-mono tabular-nums">
                    {data.activeMembership.remainingSessions} sesiones restantes
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground font-mono tabular-nums">
                Vigencia: {formatDate(data.activeMembership.startDate)} —{" "}
                {formatDate(data.activeMembership.endDate)}
              </p>
            </div>

            {renewHref && (
              <Button asChild variant="outline" size="sm" className="shrink-0">
                <Link href={renewHref}>Cambiar o renovar plan</Link>
              </Button>
            )}
          </div>
        ) : (
          <EmptyState
            icon={CreditCard}
            title="Sin membresía activa"
            description="Adquiere un plan en recepción o mediante nuestro portal de suscripción online."
          />
        )}
      </Section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Payment History & Receipts */}
        <Section
          title="Historial de Pagos y Comprobantes"
          description="Descarga recibos en PDF A4 o ticket térmico"
          className="lg:col-span-7"
        >
          {data.payments.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="Sin pagos registrados"
              description="Tus próximos pagos de membresías aparecerán aquí."
            />
          ) : (
            <div className="space-y-2.5">
              {data.payments.map((payment) => {
                const sunatDoc = payment.electronicDocs?.[0];
                const balance = Number(payment.balanceRemaining || 0);
                return (
                  <div
                    key={payment.id}
                    className="rounded-xl border border-border bg-surface p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {payment.invoiceNumber || payment.id.slice(0, 8)}
                        </span>
                        <StatusBadge status={payment.status} />
                        {sunatDoc && (
                          <Badge variant="info" className="font-mono text-xs">
                            CPE {sunatDoc.fullNumber}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {payment.membership?.plan?.name || "Cobro general"} · {payment.method} ·{" "}
                        <span className="font-mono">
                          {formatDate(payment.paidAt || payment.createdAt)}
                        </span>
                      </p>
                      {balance > 0 && (
                        <p className="text-xs font-mono text-warning tabular-nums">
                          Saldo pendiente: {formatCurrency(balance)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="text-sm font-mono font-semibold text-foreground tabular-nums mr-1">
                        {formatCurrency(payment.amount)}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          window.open(
                            `/api/payments/${payment.id}/receipt?format=a4&download=1`,
                            "_blank"
                          )
                        }
                        className="h-8 text-xs gap-1"
                      >
                        <FileText className="size-3.5 text-muted-foreground" />
                        A4
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          window.open(
                            `/api/payments/${payment.id}/receipt?format=ticket&download=1`,
                            "_blank"
                          )
                        }
                        className="h-8 text-xs gap-1"
                      >
                        <Download className="size-3.5 text-muted-foreground" />
                        Ticket
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Section>

        {/* In-App Notifications */}
        <Section
          title="Notificaciones In-App"
          description="Avisos de reservas, listas de espera y renovaciones"
          className="lg:col-span-5"
        >
          {data.notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="Sin notificaciones"
              description="Estás al día con todos tus avisos del gimnasio."
            />
          ) : (
            <div className="space-y-2.5">
              {data.notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={cn(
                    "rounded-xl border p-3.5 space-y-1.5",
                    notif.read
                      ? "border-border bg-surface/60 opacity-80"
                      : "border-primary/30 bg-surface"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-foreground">{notif.title}</p>
                    {!notif.read && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={markingId === notif.id}
                        onClick={() => handleMarkRead(notif.id)}
                        className="h-6 px-2 text-xs gap-1 shrink-0"
                      >
                        <Check className="size-3" />
                        Leída
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {notif.message}
                  </p>
                  <p className="text-xs font-mono text-muted-foreground">
                    {formatDate(notif.createdAt, "d MMM, HH:mm")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}
