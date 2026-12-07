"use client";

import React, { useState, useEffect } from "react";
import { getPublicPlansAction, registerPublicMemberAction } from "@/lib/actions/public-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dumbbell, Loader2, Sparkles, ShieldCheck, CheckCircle2, ArrowRight, ArrowLeft, Trophy, CreditCard } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SpotlightCard } from "@/components/app";

export default function RegisterPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<any[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  // Form states
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dni, setDni] = useState("");
  const [password, setPassword] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState<string | undefined>();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    async function loadPlans() {
      const res = await getPublicPlansAction();
      if (res.success && res.data) {
        setPlans(res.data);
      }
      setLoadingPlans(false);
    }
    loadPlans();
  }, []);

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!fullName || fullName.length < 3) {
      setError("Ingresa tu nombre completo");
      return;
    }
    if (!email || !email.includes("@")) {
      setError("Ingresa un correo electrónico válido");
      return;
    }
    if (!phone || phone.length < 6) {
      setError("Ingresa un número de celular válido");
      return;
    }
    if (!dni || dni.length < 6) {
      setError("Ingresa un número de documento o DNI válido");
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
      const res = await registerPublicMemberAction({
        fullName,
        email,
        phone,
        dni,
        password,
        planId: selectedPlanId,
      });

      if (res.success) {
        setSuccessMsg(res.message || "¡Registro completado con éxito!");
        setStep(3);
      } else {
        setError(res.error || "Ocurrió un error al completar el registro del socio.");
      }
    } catch (err: any) {
      setError("Ocurrió un error inesperado al procesar tu solicitud.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden min-h-screen flex items-center justify-center p-4 sm:p-6 bg-background">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-mesh animate-mesh-drift" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-grid" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-noise" />

      <SpotlightCard className={cn(
        "relative z-10 w-full p-6 sm:p-8 animate-reveal",
        step === 2 ? "max-w-4xl" : "max-w-md"
      )}>
        <div className="space-y-6">

          {/* Header */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="relative">
              <div className="bg-brand shadow-glow p-3.5 rounded-xl">
                <Dumbbell className="size-9 text-primary-foreground" />
              </div>
              <Sparkles className="absolute -top-1 -right-1 size-4 text-primary" />
            </div>

            <div className="space-y-1">
              <h1 className="font-display text-3xl font-semibold text-foreground">
                {step === 1 && "Únete a GymOS"}
                {step === 2 && "Elige tu Plan de Éxito"}
                {step === 3 && "¡Bienvenido a la Élite!"}
              </h1>
              <p className="text-muted-foreground uppercase tracking-widest text-xs font-medium">
                {step === 1 && "Paso 1 de 2: Identidad y Datos"}
                {step === 2 && "Paso 2 de 2: Membresía y Objetivos"}
                {step === 3 && "Identidad Digital Creada Exitosamente"}
              </p>
            </div>

            {step < 3 && (
              <div className="flex items-center justify-center gap-2 pt-1">
                <div className={cn("h-1.5 rounded-full transition-colors", step >= 1 ? "w-12 bg-primary" : "w-6 bg-surface-2")} />
                <div className={cn("h-1.5 rounded-full transition-colors", step >= 2 ? "w-12 bg-primary" : "w-6 bg-surface-2")} />
              </div>
            )}
          </div>

          {error && (
            <div className="bg-danger-subtle border border-danger/30 p-3.5 rounded-lg">
              <p className="text-xs text-danger text-center font-medium">{error}</p>
            </div>
          )}

          {/* STEP 1: Personal Information */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="space-y-5">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="fullName" className="text-xs font-medium text-muted-foreground">
                    Nombre Completo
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
                    <Label htmlFor="dni" className="text-xs font-medium text-muted-foreground">
                      Documento de Identidad (DNI)
                    </Label>
                    <Input
                      id="dni"
                      type="text"
                      placeholder="Número de DNI"
                      value={dni}
                      onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
                      required
                      className="h-11 bg-background border-border rounded-lg text-sm font-mono"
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
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      required
                      className="h-11 bg-background border-border rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-medium text-muted-foreground">
                    Correo Electrónico (Tu ID de Ingreso)
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="carlos@ejemplo.com"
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

          {/* STEP 2: Plan Selection */}
          {step === 2 && (
            <div className="space-y-6">
              {loadingPlans ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="size-8 text-primary animate-spin" />
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Cargando planes disponibles...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {plans.map((plan) => {
                    const isSelected = selectedPlanId === plan.id;
                    const isVip = /vip|premium/i.test(plan.name);
                    return (
                      <div
                        key={plan.id}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={cn(
                          "bg-surface p-5 rounded-xl relative cursor-pointer transition-colors flex flex-col justify-between group overflow-hidden border",
                          isSelected ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-border hover:border-primary/40",
                          isVip && !isSelected && "border-warning/40"
                        )}
                      >
                        {isVip && (
                          <div className="absolute top-0 right-0 bg-warning-subtle text-warning border-b border-l border-warning/30 font-semibold text-xs px-3 py-1 rounded-bl-lg flex items-center gap-1">
                            <Trophy className="size-3" /> VIP
                          </div>
                        )}

                        <div className="space-y-4 mt-1">
                          <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-primary block mb-1">
                              {plan.category || "General"}
                            </span>
                            <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">{plan.name}</h3>
                            <p className="text-xs text-muted-foreground mt-1 min-h-10 leading-relaxed">
                              {plan.description || "Acceso total a las instalaciones y equipamiento."}
                            </p>
                          </div>

                          <div className="pt-4 border-t border-border flex items-baseline gap-1">
                            <span className="text-2xl font-mono font-bold text-foreground tabular-nums">S/ {Number(plan.price).toFixed(2)}</span>
                            <span className="text-xs text-muted-foreground font-medium">/ {plan.durationDays} días</span>
                          </div>
                        </div>

                        <div className="pt-5 mt-5">
                          <Button
                            variant={isSelected ? "default" : "outline"}
                            size="sm"
                            className="w-full font-semibold"
                          >
                            {isSelected ? "Plan Seleccionado" : "Elegir Plan"}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between gap-4 pt-4 border-t border-border">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setStep(1)}
                  disabled={loading}
                >
                  <ArrowLeft className="mr-2 size-4" /> Volver a Datos
                </Button>

                <Button
                  onClick={handleRegister}
                  disabled={loading}
                  size="sm"
                  className="px-5 font-semibold"
                >
                  {loading ? <Loader2 className="size-4 mr-2 animate-spin" /> : <CheckCircle2 className="size-4 mr-2" />}
                  {loading ? "Creando Identidad..." : (selectedPlanId ? "Completar Registro" : "Continuar Sin Plan")}
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Success Screen */}
          {step === 3 && (
            <div className="py-6 text-center space-y-5">
              <div className="size-16 mx-auto rounded-xl bg-success-subtle border border-success/30 flex items-center justify-center text-success">
                <ShieldCheck className="size-8" />
              </div>

              <div className="space-y-3">
                <h3 className="text-2xl font-semibold tracking-tight text-foreground">¡Identidad Digital Confirmada!</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  {successMsg}
                </p>
                <div className="p-4 rounded-xl bg-surface border border-border inline-block my-2 text-left">
                  <p className="text-xs text-muted-foreground font-mono">
                    Socio: <strong className="text-foreground font-sans">{fullName}</strong>
                  </p>
                  <p className="text-xs text-muted-foreground font-mono mt-1">
                    ID Acceso: <strong className="text-primary font-sans">{email}</strong>
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  onClick={() => router.push("/login")}
                  className="h-11 px-6 rounded-lg font-semibold gap-2"
                >
                  Ingresar a Mi Portal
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
