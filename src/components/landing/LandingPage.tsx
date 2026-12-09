"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Calendar,
  Check,
  CreditCard,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ActivityRing,
  LivePulse,
  Sparkline,
  SpotlightCard,
} from "@/components/app";
import { GymOSLogo } from "@/components/shared/GymOSLogo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

const MODULES = [
  {
    title: "Command Center en vivo",
    description:
      "KPIs de ingresos diarios, aforo en tiempo real, vencimientos próximos y acciones rápidas en una sola vista.",
    icon: BarChart3,
    tag: "Operación",
  },
  {
    title: "Control QR, PIN y Kiosco",
    description:
      "Torniquete digital con validación anti-passback, pase del día en 1 clic y check-in sin colas en recepción.",
    icon: QrCode,
    tag: "Accesos",
  },
  {
    title: "Membresías y Cobros",
    description:
      "Renovaciones inteligentes, upgrades sin pérdida de días, congelamientos, pagos parciales y recibos PDF.",
    icon: CreditCard,
    tag: "Finanzas",
  },
  {
    title: "Clases Grupales y Cupos",
    description:
      "Horarios recurrentes, lista de espera automática, control de asistencia por entrenador y validación por plan.",
    icon: Calendar,
    tag: "Agenda",
  },
  {
    title: "Punto de Venta e Inventario",
    description:
      "Venta rápida de bebidas, suplementos y pases diarios con control de stock, alertas de mantenimiento y cierre de caja.",
    icon: ShoppingBag,
    tag: "POS",
  },
  {
    title: "CRM de Prospectos y Retención",
    description:
      "Embudo Kanban comercial, pases de prueba de 3 días, conversión directa a socio y campañas segmentadas.",
    icon: Users,
    tag: "Crecimiento",
  },
];

const PLANS = [
  {
    name: "Starter",
    badge: "1 Sede",
    price: "S/ 49",
    period: "/ mes",
    description: "Ideal para boxes, estudios boutique y gimnasios independientes.",
    highlight: false,
    features: [
      "Hasta 150 socios y 3 entrenadores",
      "Check-in QR, PIN y Modo Kiosco",
      "Portal PWA instalable para socios",
      "Control de membresías, caja y egresos",
      "Notificaciones push en Android & iOS",
    ],
  },
  {
    name: "Pro Pulse",
    badge: "Recomendado",
    price: "S/ 99",
    period: "/ mes",
    description: "Potencia completa para gimnasios en crecimiento con clases y tienda.",
    highlight: true,
    features: [
      "Hasta 500 socios y 10 entrenadores",
      "CRM de prospectos + Pases de prueba",
      "POS de suplementos, inventario y cierres",
      "App para entrenadores, rutinas y progreso",
      "Alertas push instantáneas en tiempo real",
    ],
  },
  {
    name: "Enterprise",
    badge: "Multi-Sede",
    price: "S/ 199",
    period: "/ mes",
    description: "Consolidado financiero y control operativo para cadenas fitness.",
    highlight: false,
    features: [
      "Socios, entrenadores y sedes ilimitadas",
      "Consolidado de caja y aforo por sede",
      "Reglas de acceso cruzado por plan",
      "Auditoría completa y roles granulares",
      "Soporte prioritario e onboarding guiado",
    ],
  },
];

export function LandingPage() {
  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-mesh" />
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-noise" />

      {/* Top Sticky Floating Header */}
      <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-8 pt-3">
        <div className="max-w-7xl mx-auto h-14 px-3.5 sm:px-4 rounded-2xl surface-glass border border-border shadow-2 ring-highlight flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <GymOSLogo variant="badge" className="size-8 sm:size-9 shadow-glow" />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display text-base sm:text-lg font-semibold tracking-tight truncate">
                GymOS
              </span>
              <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded-full border border-primary/40 bg-primary/10 text-primary font-mono text-xs font-semibold leading-none tracking-wider">
                PULSE
              </span>
            </div>
          </Link>

          <nav
            aria-label="Secciones"
            className="hidden md:flex items-center gap-6 text-xs font-medium text-muted-foreground"
          >
            <a href="#modulos" className="hover:text-foreground transition-colors">
              Módulos
            </a>
            <a href="#pwa" className="hover:text-foreground transition-colors">
              App Móvil & Push
            </a>
            <a href="#precios" className="hover:text-foreground transition-colors">
              Planes SaaS
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm" className="h-9 px-3 rounded-xl text-xs">
              <Link href="/login">Iniciar sesión</Link>
            </Button>
            <Button asChild size="sm" className="h-9 px-3.5 rounded-xl text-xs font-semibold shadow-glow">
              <Link href="/register">
                <span className="hidden sm:inline">Comenzar</span>
                <span className="sm:hidden">Alta</span>
                <ArrowRight className="size-3.5 ml-1" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6 animate-reveal">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 px-3.5 py-1.5 ring-highlight">
                <LivePulse tone="primary" label="Sistema Operativo Fitness · Tiempo Real" />
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-semibold leading-tight tracking-tight text-foreground">
                Control total de tu gimnasio,{" "}
                <span className="text-brand">en una sola plataforma.</span>
              </h1>

              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
                Centraliza control de accesos QR, cobranza de membresías, clases grupales,
                punto de venta, rutinas y alertas push nativas en Android e iPhone desde un
                panel ultra rápido.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg" className="h-11 px-6 rounded-xl font-semibold shadow-glow">
                  <Link href="/register">
                    Probar GymOS ahora
                    <ArrowRight className="size-4 ml-2" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-11 px-5 rounded-xl font-medium"
                >
                  <Link href="/login">Ya tengo cuenta</Link>
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <SpotlightCard className="p-3.5">
                  <p className="font-display text-xl sm:text-2xl font-semibold text-foreground">
                    &lt; 1s
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Validación QR & Kiosco</p>
                </SpotlightCard>
                <SpotlightCard className="p-3.5">
                  <p className="font-display text-xl sm:text-2xl font-semibold text-primary">
                    Android + iOS
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">App PWA + Push nativo</p>
                </SpotlightCard>
                <SpotlightCard className="p-3.5">
                  <p className="font-display text-xl sm:text-2xl font-semibold text-foreground">
                    Multi-Sede
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Caja y aforo en vivo</p>
                </SpotlightCard>
              </div>
            </div>

            {/* Right Interactive Pulse Preview Bento */}
            <div className="lg:col-span-6 space-y-4 stagger">
              <SpotlightCard className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground font-medium">
                      Ingresos del día · Sede Principal
                    </p>
                    <p className="font-display text-2xl sm:text-4xl font-semibold tabular-nums text-foreground mt-1">
                      S/ 4,850.00
                    </p>
                  </div>
                  <Badge variant="success" className="font-mono">
                    +18.4% hoy
                  </Badge>
                </div>

                <div className="pt-1 flex items-center justify-between gap-4">
                  <Sparkline
                    data={[12, 18, 15, 24, 21, 28, 34, 31, 42, 49]}
                    width={260}
                    height={56}
                    toneClassName="text-primary"
                    className="w-full max-w-xs"
                  />
                  <div className="hidden sm:block text-right shrink-0">
                    <p className="text-xs text-muted-foreground">Meta diaria</p>
                    <p className="font-mono text-sm font-semibold text-primary tabular-nums">
                      88% completado
                    </p>
                  </div>
                </div>
              </SpotlightCard>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SpotlightCard className="p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center rounded-full border border-primary/35 bg-primary/10 px-2 py-0.5">
                      <LivePulse tone="primary" label="En vivo" />
                    </span>
                    <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-foreground">
                      84 / 120
                    </p>
                    <p className="text-xs text-muted-foreground">Socios entrenando ahora</p>
                  </div>
                  <ActivityRing value={0.7} size={74} stroke={7} toneClassName="text-primary">
                    <span className="font-mono text-xs font-semibold tabular-nums">70%</span>
                  </ActivityRing>
                </SpotlightCard>

                <SpotlightCard elevated className="p-5 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Alerta Push Instantánea
                    </span>
                    <BellRing className="size-4 text-primary" />
                  </div>
                  <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
                    <p className="text-xs font-semibold text-foreground">Check-in Kiosco</p>
                    <p className="text-xs text-muted-foreground">
                      Lucía Mendoza ingresó · Plan Black VIP
                    </p>
                  </div>
                </SpotlightCard>
              </div>
            </div>
          </div>
        </section>

        {/* Modules Bento Grid */}
        <section id="modulos" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-2xl space-y-3 mb-10">
            <p className="text-xs font-medium uppercase tracking-widest text-primary">
              Todo en uno para el rubro fitness
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-foreground">
              Diseñado para recepción, coaches y gerencia
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Cada flujo operativo reduce clics y errores diarios: desde un pase del día en
              recepción hasta el control financiero multisede.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
            {MODULES.map((mod) => (
              <SpotlightCard key={mod.title} className="p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="size-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary ring-highlight">
                    <mod.icon className="size-5" />
                  </div>
                  <Badge variant="neutral">{mod.tag}</Badge>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    {mod.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </section>

        {/* Native Mobile PWA & Push Highlight */}
        <section id="pwa" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <SpotlightCard className="p-5 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  <Smartphone className="size-3.5" />
                  <span>PWA Nativa · Android & iOS</span>
                </div>

                <h2 className="font-display text-2xl sm:text-4xl font-semibold text-foreground">
                  Tu gimnasio en el bolsillo de cada socio y administrador
                </h2>

                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  Sin publicar ni depender de tiendas de apps: instala GymOS desde Safari o
                  Chrome y recibe notificaciones push reales en pantalla bloqueada.
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <li className="flex items-center gap-2.5 text-foreground">
                    <Check className="size-4 text-primary shrink-0" />
                    <span>Carnet QR dinámico anti-captura</span>
                  </li>
                  <li className="flex items-center gap-2.5 text-foreground">
                    <Check className="size-4 text-primary shrink-0" />
                    <span>Alertas push nativas al instante</span>
                  </li>
                  <li className="flex items-center gap-2.5 text-foreground">
                    <Check className="size-4 text-primary shrink-0" />
                    <span>Reserva de clases con un toque</span>
                  </li>
                  <li className="flex items-center gap-2.5 text-foreground">
                    <Check className="size-4 text-primary shrink-0" />
                    <span>Barra inferior tipo app móvil</span>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-5">
                <div className="pulse-card pulse-card--elevated p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div className="flex items-center gap-2.5">
                      <GymOSLogo variant="badge" className="size-8" />
                      <div>
                        <p className="font-display text-sm font-semibold text-foreground leading-none">
                          Notificación Push
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">Ahora mismo</p>
                      </div>
                    </div>
                    <Zap className="size-4 text-primary" />
                  </div>

                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-surface border border-border p-3 space-y-1">
                      <p className="text-xs font-semibold text-foreground">
                        Staff · Nuevo check-in
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Carlos Martínez ingresó en Sede Principal (QR).
                      </p>
                    </div>
                    <div className="rounded-xl bg-surface border border-border p-3 space-y-1">
                      <p className="text-xs font-semibold text-primary">
                        Socio · Clase confirmada
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Tu cupo en Funcional HIIT inicia en 45 min.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </section>

        {/* SaaS Pricing */}
        <section id="precios" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
            <p className="text-xs font-medium uppercase tracking-widest text-primary">
              Planes transparentes
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-foreground">
              Escala al ritmo de tu comunidad
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Comienza hoy con toda tu operación conectada y actualiza de plan cuando lo
              necesites.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            {PLANS.map((plan) => (
              <SpotlightCard
                key={plan.name}
                className={
                  plan.highlight
                    ? "p-5 sm:p-7 flex flex-col justify-between border-primary/50 ring-1 ring-primary/20"
                    : "p-5 sm:p-7 flex flex-col justify-between"
                }
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-foreground">
                      {plan.name}
                    </h3>
                    <Badge variant={plan.highlight ? "default" : "neutral"} className="gap-1">
                      {plan.highlight && <Sparkles className="size-3" />}
                      {plan.badge}
                    </Badge>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-3xl sm:text-4xl font-semibold tabular-nums text-foreground">
                      {plan.price}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">{plan.period}</span>
                  </div>

                  <p className="text-xs sm:text-sm text-muted-foreground">{plan.description}</p>

                  <ul className="space-y-2.5 pt-2 border-t border-border">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-xs sm:text-sm">
                        <Check className="size-4 text-primary shrink-0 mt-0.5" />
                        <span className="text-foreground">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  asChild
                  variant={plan.highlight ? "default" : "outline"}
                  className="w-full h-10 rounded-xl mt-6 font-semibold text-xs sm:text-sm"
                >
                  <Link href="/register">
                    Elegir {plan.name}
                    <ArrowRight className="size-4 ml-1.5" />
                  </Link>
                </Button>
              </SpotlightCard>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
          <SpotlightCard className="p-6 sm:p-10 text-center space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" />
              <span>Multi-tenant seguro con aislamiento por organización</span>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-foreground max-w-2xl mx-auto">
              Lleva la operación de tu gimnasio al estándar Pulse
            </h2>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Button asChild size="lg" className="h-11 px-6 rounded-xl font-semibold shadow-glow">
                <Link href="/register">
                  Crear cuenta gratis
                  <ArrowRight className="size-4 ml-2" />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg" className="h-11 px-6 rounded-xl">
                <Link href="/login">Acceder al panel</Link>
              </Button>
            </div>
          </SpotlightCard>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border bg-surface/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2.5">
            <GymOSLogo variant="badge" className="size-7" />
            <span className="font-display font-semibold text-foreground">GymOS</span>
            <span>· Performance Operating System</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-foreground transition-colors">
              Iniciar sesión
            </Link>
            <Link href="/register" className="hover:text-foreground transition-colors">
              Registro
            </Link>
            <Link href="/kiosk" className="hover:text-foreground transition-colors">
              Modo Kiosco
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
