"use client";

import React, { useState, type SyntheticEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ActivityRing,
  LivePulse,
  Sparkline,
  SpotlightCard,
} from "@/components/app";
import { ArrowRight, Loader2, Mail, ShieldCheck, Zap } from "lucide-react";
import { GymOSLogo } from "@/components/shared/GymOSLogo";
import Link from "next/link";

function getRedirectPath(user?: { role?: string; mustChangePassword?: boolean }) {
  if (user?.mustChangePassword) return "/force-change-password";
  if (user?.role === "SUPER_ADMIN") return "/super-admin";
  if (user?.role === "MEMBER") return "/portal";
  if (user?.role === "TRAINER") return "/portal/trainer";
  return "/dashboard";
}

export default function LoginPage() {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [magicSent, setMagicSent] = useState(false);

  const handleLogin = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setMagicSent(false);

    try {
      const supabase = createClient();

      if (mode === "magic") {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/confirm?next=/portal`,
          },
        });
        if (otpError) {
          setError(otpError.message || "No se pudo enviar el enlace mágico");
        } else {
          setMagicSent(true);
        }
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError("Correo o contraseña incorrectos");
      } else {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        const meData = meRes.ok ? await meRes.json() : null;
        window.location.assign(getRedirectPath(meData?.user));
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `No se pudo conectar con el servidor de autenticación: ${err.message}`
          : "Error inesperado al iniciar sesión"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-background">
      {/* Left panel: Auth Form */}
      <div className="lg:col-span-5 relative flex flex-col justify-between p-6 sm:p-10 lg:p-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-brand shadow-glow size-10 rounded-xl flex items-center justify-center shrink-0">
              <GymOSLogo className="size-5 text-primary-foreground" />
            </div>
            <div>
              <span className="block font-display text-xl font-semibold text-foreground leading-none">
                GymOS
              </span>
              <span className="block text-xs text-muted-foreground mt-0.5">
                Performance OS
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" />
            Acceso seguro
          </span>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8 space-y-6 animate-reveal">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-foreground">
              Bienvenido de vuelta
            </h1>
            <p className="text-sm text-muted-foreground">
              Ingresa tus credenciales para acceder a tu centro de comando.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-2 border border-border">
            <button
              type="button"
              onClick={() => {
                setMode("password");
                setError("");
                setMagicSent(false);
              }}
              className={`py-2 text-xs font-medium rounded-lg transition-all duration-200 ${
                mode === "password"
                  ? "bg-card text-foreground shadow-1 ring-highlight"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Contraseña
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("magic");
                setError("");
                setMagicSent(false);
              }}
              className={`py-2 text-xs font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 ${
                mode === "magic"
                  ? "bg-card text-foreground shadow-1 ring-highlight"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Mail className="size-3.5" />
              Enlace Mágico
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-muted-foreground">
                  Identidad Digital
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@gymos.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-11"
                />
              </div>

              {mode === "password" && (
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="password" className="text-xs font-medium text-muted-foreground">
                      Clave de Acceso
                    </Label>
                    <Link
                      href="/reset-password"
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      ¿Olvidaste tu contraseña?
                    </Link>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11"
                  />
                </div>
              )}
            </div>

            {magicSent && (
              <div className="bg-success-subtle border border-success/30 p-3 rounded-xl">
                <p className="text-xs text-success text-center font-medium">
                  Te enviamos un enlace de acceso a tu correo. Revisa tu bandeja de entrada.
                </p>
              </div>
            )}

            {error && (
              <div className="bg-danger-subtle border border-danger/30 p-3 rounded-xl">
                <p className="text-xs text-danger text-center font-medium">{error}</p>
              </div>
            )}

            <Button type="submit" className="w-full h-11 rounded-xl font-semibold" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : mode === "magic" ? (
                <>
                  Enviar Enlace de Acceso
                  <ArrowRight className="ml-2 size-4" />
                </>
              ) : (
                <>
                  Ingresar al Portal
                  <ArrowRight className="ml-2 size-4" />
                </>
              )}
            </Button>

            <div className="pt-1 text-center">
              <p className="text-xs text-muted-foreground font-medium">
                ¿Quieres activar tu gimnasio en GymOS?{" "}
                <Link href="/register" className="text-primary hover:underline font-semibold">
                  Regístrate aquí
                </Link>
              </p>
            </div>
          </form>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground/80">
          <span className="uppercase tracking-wider">GymOS Operations Platform</span>
          <span>&ldquo;La excelencia es un hábito.&rdquo;</span>
        </div>
      </div>

      {/* Right panel: Athletic Luxury Brand Showcase */}
      <div className="hidden lg:flex lg:col-span-7 relative overflow-hidden border-l border-border bg-surface p-6 xl:p-12 flex-col justify-between">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-mesh" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-noise" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center rounded-full border border-border bg-card/80 px-3.5 py-1.5 ring-highlight">
            <LivePulse tone="primary" label="Plataforma operativa en vivo" />
          </div>
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Multi-Sede · Tiempo Real
          </span>
        </div>

        <div className="relative z-10 max-w-xl space-y-5 animate-reveal">
          <p className="text-xs font-medium uppercase tracking-widest text-primary">
            Elite Fitness Management
          </p>
          <h2 className="font-display text-3xl xl:text-5xl font-semibold leading-tight text-foreground">
            Control total de tu gimnasio,{" "}
            <span className="text-brand">en tiempo real.</span>
          </h2>
          <p className="text-base text-muted-foreground leading-relaxed">
            Unifica control de accesos QR, recaudación multi-sede, clases grupales, punto de venta y retención de socios en una sola arquitectura de alto rendimiento.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 xl:grid-cols-3 gap-4 stagger">
          <SpotlightCard className="p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Check-in QR</span>
              <div className="size-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Zap className="size-3.5" />
              </div>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-foreground">&lt; 1s</p>
              <p className="text-xs text-muted-foreground mt-0.5">Validación automática</p>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-4 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground block">Aforo en vivo</span>
              <p className="font-display text-2xl font-semibold text-foreground">78%</p>
              <p className="text-xs text-muted-foreground">Capacidad activa</p>
            </div>
            <ActivityRing value={0.78} size={52} stroke={5}>
              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">78</span>
            </ActivityRing>
          </SpotlightCard>

          <SpotlightCard className="p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Crecimiento</span>
              <span className="text-xs font-mono font-semibold text-success">+24%</span>
            </div>
            <Sparkline data={[32, 40, 38, 52, 61, 74, 88]} width={120} height={32} />
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
}
