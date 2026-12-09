"use client";

import React from "react";
import { 
  Calendar, 
  CreditCard, 
  TrendingUp, 
  Sparkles, 
  Activity,
  Clock,
  ChevronRight,
  Dumbbell,
  User,
  QrCode
} from "lucide-react";
import { StackedAreaChart } from "@/components/charts/StackedAreaChart";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ActivityRing,
  LivePulse,
  NumberTicker,
  PageHeader,
  Section,
  SpotlightCard,
} from "@/components/app";
import { OnlinePaymentModal } from "@/components/shared/modals/OnlinePaymentModal";
import { toast } from "sonner";

export function PortalClient({ data }: { data: any }) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const paymentStatus = params.get("payment");
      if (paymentStatus === "success") {
        toast.success("¡Tu membresía se renovó exitosamente con Mercado Pago!");
      } else if (paymentStatus === "failure") {
        toast.error("El pago con Mercado Pago no pudo completarse.");
      }
    }
  }, []);

  const { member, membership, daysLeft, nextClass, plans = [], monthlyAttendances = 0 } = data;
  const monthlyGoal = 15;
  const attendanceCount = Number(monthlyAttendances) || 0;
  const monthlyProgress = Math.min(100, Math.round((attendanceCount / monthlyGoal) * 100));
  const weightHistory = member.bodyMetrics.map((m: any) => ({
    name: mounted ? format(new Date(m.measuredAt), "MMM d", { locale: es }) : "...",
    value: m.weight
  })).reverse();

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        eyebrow="Portal del Socio"
        title={`Hola, ${member.fullName.split(" ")[0]}`}
        description="Tu resumen de actividad, estado de membresía y próximas clases."
        badge={
          <span className="inline-flex items-center rounded-full border border-border bg-surface-2 px-3 py-1 ring-highlight">
            <LivePulse
              tone={membership ? "primary" : "warning"}
              label={membership ? "Membresía activa" : "Sin plan"}
            />
          </span>
        }
        actions={
          <Button asChild size="sm" className="gap-2">
            <Link href="/portal/qr">
              <QrCode className="size-4" />
              Mostrar Pase QR
            </Link>
          </Button>
        }
      />

      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger">
        {/* Membership Card */}
        <SpotlightCard className="relative overflow-hidden p-5 sm:p-6 flex flex-col justify-between space-y-5 h-full">
          <div className="relative space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-primary">
                <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/25 ring-highlight">
                  <CreditCard className="size-4" />
                </div>
                <span className="text-xs uppercase tracking-wider font-semibold">Membresía</span>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs font-medium",
                  daysLeft > 5
                    ? "bg-success-subtle text-success border-success/30"
                    : "bg-warning-subtle text-warning border-warning/30"
                )}
              >
                {membership ? "Activa" : "Sin plan"}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-display text-3xl sm:text-4xl font-semibold text-foreground leading-none flex items-baseline gap-2">
                  <NumberTicker value={daysLeft} />
                  <span className="text-xs font-sans font-medium text-muted-foreground uppercase tracking-wider">
                    Días
                  </span>
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Plan <span className="font-semibold text-foreground">{membership?.plan?.name || "No activo"}</span>
                </p>
              </div>
              <ActivityRing
                value={Math.min(1, Math.max(0, daysLeft / 30))}
                size={72}
                stroke={6}
                toneClassName={daysLeft > 5 ? "text-primary" : "text-warning"}
                className="shrink-0"
              >
                <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                  {Math.min(100, Math.round((daysLeft / 30) * 100))}%
                </span>
              </ActivityRing>
            </div>
          </div>
          <div className="relative pt-4 border-t border-border space-y-3">
            <div className="flex justify-between items-center text-xs text-muted-foreground font-medium">
              <span>Vence: {membership && mounted ? format(new Date(membership.endDate), "d MMM", { locale: es }) : "--"}</span>
              <span className="text-primary font-semibold font-mono tabular-nums">{Math.min(100, Math.round((daysLeft / 30) * 100))}%</span>
            </div>
            <div className="pt-1">
              <OnlinePaymentModal member={member} currentMembership={membership} plans={plans} />
            </div>
          </div>
        </SpotlightCard>

        {/* Next Class Card */}
        <SpotlightCard className="p-5 sm:p-6 flex flex-col justify-between space-y-5 h-full">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-primary">
              <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/25 ring-highlight">
                <Calendar className="size-4" />
              </div>
              <span className="text-xs uppercase tracking-wider font-semibold">Próxima Clase</span>
            </div>
            {nextClass ? (
              <div className="space-y-1.5">
                <p className="font-display text-xl font-semibold truncate text-foreground">
                  {nextClass.class.name}
                </p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="size-3.5 text-primary" />
                  <span className="capitalize">
                    {mounted ? format(new Date(nextClass.class.startTime), "EEEE d, HH:mm", { locale: es }) : "..."}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="font-display text-xl font-semibold text-muted-foreground">Sin reservas</p>
                <p className="text-xs text-muted-foreground">Reserva tu lugar en las clases grupales de hoy.</p>
              </div>
            )}
          </div>
          <div className="pt-4 border-t border-border">
            {nextClass ? (
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground">Ubicación</span>
                  <span className="text-xs font-semibold text-foreground">{nextClass.class.location || "Sala Principal"}</span>
                </div>
                <Badge variant="outline" className="text-xs bg-success-subtle border-success/30 text-success font-medium">
                  Confirmada
                </Badge>
              </div>
            ) : (
              <Link
                href="/portal/classes"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                Explorar horarios <ChevronRight className="size-3.5" />
              </Link>
            )}
          </div>
        </SpotlightCard>

        {/* Attendance Card */}
        <SpotlightCard className="p-5 sm:p-6 flex flex-col justify-between space-y-5 h-full">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-success">
              <div className="size-9 rounded-xl bg-success-subtle flex items-center justify-center border border-success/30 ring-highlight">
                <Activity className="size-4" />
              </div>
              <span className="text-xs uppercase tracking-wider font-semibold">Entrenamientos</span>
            </div>
            <div>
              <p className="font-display text-3xl sm:text-4xl font-semibold text-foreground leading-none flex items-baseline gap-2">
                <NumberTicker value={attendanceCount} />
                <span className="text-xs font-sans font-medium text-muted-foreground uppercase tracking-wider">
                  Sesiones
                </span>
              </p>
              <p className="text-xs text-muted-foreground mt-2">Registradas este mes</p>
            </div>
          </div>
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex justify-between items-center text-xs text-muted-foreground font-medium">
              <span>Meta: {monthlyGoal} sesiones</span>
              <span className="text-success font-semibold font-mono tabular-nums">{monthlyProgress}%</span>
            </div>
            <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
              <div
                className="h-full bg-success rounded-full transition-[width] duration-700"
                style={{ width: `${monthlyProgress}%` }}
              />
            </div>
          </div>
        </SpotlightCard>
      </div>

      {/* Progress Chart & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Section
            title="Tu Progreso de Peso"
            description="Evolución corporal registrada"
            action={
              <Link
                href="/portal/progress"
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
              >
                Ver detalle <ChevronRight className="size-3.5" />
              </Link>
            }
          >
            <div className="h-80 sm:h-96">
              {weightHistory.length > 0 ? (
                <StackedAreaChart data={weightHistory} tooltipLabel="kg" height={340} />
              ) : (
                <div className="h-full rounded-xl border border-dashed border-border bg-surface flex flex-col items-center justify-center text-center p-6 space-y-2">
                  <TrendingUp className="size-8 text-muted-foreground/60" />
                  <p className="text-sm font-medium text-foreground">Aún no hay registros de peso</p>
                  <p className="text-xs text-muted-foreground max-w-xs">
                    Cuando tu entrenador registre tus mediciones corporales, verás tu evolución aquí.
                  </p>
                </div>
              )}
            </div>
          </Section>
        </div>

        <div className="lg:col-span-4">
          <Section title="Acciones Rápidas" description="Atajos frecuentes" className="h-full">
            <div className="space-y-2.5">
              {[
                { id: "qr", label: "Mi Tarjeta Virtual", desc: "Acceso QR dinámico", icon: QrCode, color: "text-primary bg-primary/10 border-primary/25", href: "/portal/qr" },
                { id: "routines", label: "Mis Rutinas", desc: "Ejercicios y temporizador", icon: Dumbbell, color: "text-primary bg-primary/10 border-primary/25", href: "/portal/routines" },
                { id: "classes", label: "Reservar Clases", desc: "Horarios y cupos en vivo", icon: Calendar, color: "text-warning bg-warning-subtle border-warning/30", href: "/portal/classes" },
                { id: "progress", label: "Medidas Corporales", desc: "Peso, grasa y asistencias", icon: Activity, color: "text-success bg-success-subtle border-success/30", href: "/portal/progress" },
                { id: "profile", label: "Mi Perfil", desc: "Datos y contacto", icon: User, color: "text-foreground bg-surface-2 border-border", href: "/portal/profile" },
              ].map((action) => (
                <Link
                  key={action.id}
                  href={action.href}
                  className="w-full p-3 rounded-xl bg-surface border border-border hover:border-primary/40 hover:bg-surface-2 transition-colors flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={cn("size-9 rounded-lg border flex items-center justify-center shrink-0", action.color)}>
                      <action.icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{action.label}</p>
                      <p className="text-xs text-muted-foreground truncate">{action.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                </Link>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
