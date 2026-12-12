"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Crown,
  Loader2,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { registerPublicGymAction } from "@/lib/actions/public-actions";
import { parseSaasPlanTier, SAAS_PLANS, type SaasPlanTier } from "@/lib/saas-plans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GymOSLogo } from "@/components/shared/GymOSLogo";
import { SpotlightCard } from "@/components/app";
import { cn } from "@/lib/utils";

const TIER_ICONS: Record<SaasPlanTier, typeof Zap> = {
  STARTER: Zap,
  PRO: Award,
  ENTERPRISE: Crown,
};

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPlan = parseSaasPlanTier(searchParams.get("plan"));

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState("");
  const [gymName, setGymName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [selectedPlanTier, setSelectedPlanTier] = useState<SaasPlanTier>(initialPlan);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successData, setSuccessData] = useState<{
    organizationName: string;
    slug: string;
    planName: string;
    monthlyPrice: number;
    email: string;
    adminName: string;
  } | null>(null);
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const paramPlan = searchParams.get("plan");
    if (paramPlan) {
      setSelectedPlanTier(parseSaasPlanTier(paramPlan));
    }
  }, [searchParams]);

  const selectedPlan =
    SAAS_PLANS.find((plan) => plan.tier === selectedPlanTier) || SAAS_PLANS[1];

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!fullName.trim() || fullName.trim().length < 3) {
      setError("Ingresa tu nombre completo (mínimo 3 caracteres)");
      return;
    }
    if (!gymName.trim() || gymName.trim().length < 2) {
      setError("Ingresa el nombre de tu gimnasio o box");
      return;
    }
    if (!phone.trim() || phone.trim().length < 6) {
      setError("Ingresa un número de teléfono móvil válido");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Ingresa un correo electrónico válido");
      return;
    }
    if (!password || password.length < 6) {
      setError("La clave de acceso debe tener al menos 6 caracteres");
      return;
    }
    setStep(2);
  };

  const handleRegister = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await registerPublicGymAction({
        fullName,
        gymName,
        email,
        phone,
        password,
        planTier: selectedPlanTier,
      });

      if (res.success && res.data) {
        setSuccessMsg(res.message || "¡Registro completado con éxito!");
        setSuccessData(res.data);
        setStep(3);
      } else {
        setError(res.error || "Ocurrió un error al completar el registro.");
      }
    } catch {
      setError("Ocurrió un error inesperado al procesar tu solicitud.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-start sm:justify-center py-6 px-3.5 sm:p-6 bg-background overflow-x-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-mesh" />
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-noise" />

      <SpotlightCard
        className={cn(
          "relative z-10 w-full p-4 sm:p-8 animate-reveal my-auto",
          step === 2 ? "max-w-5xl" : "max-w-md"
        )}
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col items-center text-center space-y-3">
            <Link href="/" className="relative group" aria-label="Volver al inicio de GymOS">
              <div className="bg-brand shadow-glow p-3 rounded-xl">
                <GymOSLogo className="size-8 sm:size-9 text-primary-foreground" />
              </div>
              <Sparkles className="absolute -top-1 -right-1 size-4 text-primary" />
            </Link>

            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
                {step === 1 && "Activa tu Gimnasio en GymOS"}
                {step === 2 && "Elige tu Plan SaaS"}
                {step === 3 && "¡Gimnasio Listo para Operar!"}
              </h1>
              <p className="text-muted-foreground uppercase tracking-widest text-xs font-medium">
                {step === 1 && "Paso 1 de 2: Datos del Titular y Sede"}
                {step === 2 && "Paso 2 de 2: Escala y Capacidad Mensual"}
                {step === 3 && "Cuenta Administrativa Activada"}
              </p>
            </div>

            {step < 3 && (
              <div className="flex items-center justify-center gap-2 pt-1">
                <div
                  className={cn(
                    "h-1.5 rounded-full transition-colors",
                    step >= 1 ? "w-12 bg-primary" : "w-6 bg-surface-2"
                  )}
                />
                <div
                  className={cn(
                    "h-1.5 rounded-full transition-colors",
                    step >= 2 ? "w-12 bg-primary" : "w-6 bg-surface-2"
                  )}
                />
              </div>
            )}
          </div>

          {error && (
            <div className="bg-danger-subtle border border-danger/30 p-3.5 rounded-lg">
              <p className="text-xs text-danger text-center font-medium">{error}</p>
            </div>
          )}

          {/* STEP 1: Owner & Gym Information */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="space-y-5">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="fullName" className="text-xs font-medium text-muted-foreground">
                    Nombre Completo del Administrador
                  </Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="Ej: Carlos Mendoza"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="h-11 bg-background border-border rounded-lg text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="gymName" className="text-xs font-medium text-muted-foreground">
                      Nombre del Gimnasio
                    </Label>
                    <Input
                      id="gymName"
                      type="text"
                      placeholder="Ej: Iron Temple"
                      value={gymName}
                      onChange={(e) => setGymName(e.target.value)}
                      required
                      className="h-11 bg-background border-border rounded-lg text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="phone" className="text-xs font-medium text-muted-foreground">
                      Teléfono Móvil
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="999 888 777"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      required
                      className="h-11 bg-background border-border rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-medium text-muted-foreground">
                    Correo Electrónico (ID de Acceso)
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@tugimnasio.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-11 bg-background border-border rounded-lg text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs font-medium text-muted-foreground">
                    Clave de Acceso Segura
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11 bg-background border-border rounded-lg text-sm"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-11 rounded-lg font-semibold text-xs uppercase tracking-wider"
              >
                Continuar a Planes
                <ArrowRight className="ml-2 size-4" />
              </Button>

              <div className="pt-4 text-center border-t border-border">
                <p className="text-xs text-muted-foreground">
                  ¿Ya tienes una cuenta en GymOS?{" "}
                  <Link href="/login" className="text-primary hover:underline font-semibold">
                    Inicia Sesión aquí
                  </Link>
                </p>
              </div>
            </form>
          )}

          {/* STEP 2: SaaS Plan Selection (Matches Landing & Super Admin) */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
                {SAAS_PLANS.map((plan) => {
                  const isSelected = selectedPlanTier === plan.tier;
                  const TierIcon = TIER_ICONS[plan.tier];
                  return (
                    <div
                      key={plan.tier}
                      onClick={() => setSelectedPlanTier(plan.tier)}
                      className={cn(
                        "p-5 sm:p-6 rounded-xl bg-surface relative cursor-pointer transition-colors flex flex-col justify-between gap-5 border",
                        isSelected
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : plan.highlight
                          ? "border-primary/40 hover:border-primary/60"
                          : "border-border hover:border-primary/40"
                      )}
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={cn(
                                "size-9 rounded-lg border flex items-center justify-center shrink-0",
                                isSelected || plan.highlight
                                  ? "bg-primary/10 text-primary border-primary/30"
                                  : "bg-surface-2 text-muted-foreground border-border"
                              )}
                            >
                              <TierIcon className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-display text-lg font-semibold text-foreground truncate">
                                {plan.name}
                              </h3>
                              <span className="text-xs font-mono text-muted-foreground">
                                Tier {plan.tier}
                              </span>
                            </div>
                          </div>

                          <Badge
                            variant={plan.highlight || isSelected ? "default" : "neutral"}
                            className="shrink-0 gap-1"
                          >
                            {plan.highlight && <Sparkles className="size-3" />}
                            {plan.badge}
                          </Badge>
                        </div>

                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display text-3xl font-semibold tabular-nums text-foreground">
                            {plan.priceLabel}
                          </span>
                          <span className="text-xs text-muted-foreground font-mono">
                            {plan.period}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          {plan.description}
                        </p>

                        <ul className="space-y-2.5 pt-3 border-t border-border">
                          {plan.features.map((feat) => (
                            <li
                              key={feat}
                              className="flex items-start gap-2 text-xs text-foreground/90"
                            >
                              <Check className="size-4 text-primary shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPlanTier(plan.tier);
                        }}
                        variant={isSelected ? "default" : "outline"}
                        className="w-full h-10 rounded-lg font-semibold text-xs"
                      >
                        {isSelected ? (
                          <>
                            <CheckCircle2 className="size-4 mr-1.5" />
                            Plan Seleccionado
                          </>
                        ) : (
                          `Elegir ${plan.name}`
                        )}
                      </Button>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setStep(1)}
                  disabled={loading}
                  className="w-full sm:w-auto h-10"
                >
                  <ArrowLeft className="mr-2 size-4" /> Volver a Datos
                </Button>

                <Button
                  type="button"
                  onClick={handleRegister}
                  disabled={loading}
                  size="sm"
                  className="w-full sm:w-auto h-10 px-5 font-semibold"
                >
                  {loading ? (
                    <Loader2 className="size-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-4 mr-2" />
                  )}
                  {loading
                    ? "Creando Gimnasio..."
                    : `Activar ${selectedPlan.name} (${selectedPlan.priceLabel}/mes)`}
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Success Screen */}
          {step === 3 && (
            <div className="py-4 text-center space-y-5">
              <div className="size-16 mx-auto rounded-xl bg-success-subtle border border-success/30 flex items-center justify-center text-success">
                <ShieldCheck className="size-8" />
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                  ¡Cuenta Activada!
                </h2>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  {successMsg}
                </p>
                <div className="p-4 rounded-xl bg-surface border border-border w-full text-left space-y-1.5">
                  <p className="text-xs text-muted-foreground font-mono">
                    Gimnasio:{" "}
                    <strong className="text-foreground font-sans">
                      {successData?.organizationName || gymName}
                    </strong>
                  </p>
                  <p className="text-xs text-muted-foreground font-mono">
                    Plan:{" "}
                    <strong className="text-primary font-sans">
                      {successData?.planName || selectedPlan.name} (S/{" "}
                      {successData?.monthlyPrice ?? selectedPlan.monthlyPrice}/mes)
                    </strong>
                  </p>
                  <p className="text-xs text-muted-foreground font-mono break-all">
                    ID Acceso:{" "}
                    <strong className="text-foreground font-sans">
                      {successData?.email || email}
                    </strong>
                  </p>
                  {successData?.slug && (
                    <p className="text-xs text-muted-foreground font-mono break-all">
                      Portal Socios:{" "}
                      <strong className="text-primary font-sans">/join/{successData.slug}</strong>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="button"
                  onClick={() => router.push("/login")}
                  className="w-full sm:w-auto h-11 px-6 rounded-lg font-semibold gap-2"
                >
                  Ingresar a Mi Panel
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </SpotlightCard>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="size-7 text-primary animate-spin" />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
