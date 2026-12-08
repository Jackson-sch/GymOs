"use client";

import React, { useEffect, useState, type SyntheticEvent, Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SpotlightCard } from "@/components/app";
import { Loader2, KeyRound, CheckCircle2, ArrowLeft } from "lucide-react";
import Link from "next/link";

function ResetPasswordContent() {
  const [hasRecoverySession, setHasRecoverySession] = useState(false);

  // Reset password state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Request link state
  const [requestEmail, setRequestEmail] = useState("");
  const [requestStatus, setRequestStatus] = useState("");
  const [requestError, setRequestError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setHasRecoverySession(true);
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setHasRecoverySession(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleReset = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (newPassword.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setError(error.message || "Error al restablecer la contraseña. El enlace puede haber caducado.");
      } else {
        setSuccess(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestLink = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setRequestError("");
    setRequestStatus("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(requestEmail, {
        redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
      });

      if (error) {
        setRequestError(error.message || "Error al solicitar el enlace. Verifica el correo e intenta de nuevo.");
      } else {
        setRequestStatus("Se ha enviado un enlace de recuperación a tu correo electrónico. Revisa tu bandeja de entrada o carpeta de spam.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SpotlightCard className="relative z-10 w-full max-w-md p-6 sm:p-8 animate-reveal">
      <div className="flex flex-col items-center text-center space-y-3 mb-6">
        <div className="bg-brand shadow-glow p-3.5 rounded-xl">
          <KeyRound className="size-8 text-primary-foreground" />
        </div>
        <p className="text-xs font-medium uppercase tracking-widest text-primary">
          Recuperación de Acceso
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
          {hasRecoverySession ? "Restablecer Contraseña" : "Recuperar Contraseña"}
        </h1>
        <p className="text-xs text-muted-foreground max-w-xs">
          {success ? "Tu clave ha sido actualizada exitosamente." : hasRecoverySession ? "Crea una nueva contraseña segura para tu cuenta en GymOS." : "Ingresa tu correo registrado para recibir un enlace de recuperación."}
        </p>
      </div>

      {success ? (
        <div className="bg-success-subtle border border-success/30 p-5 rounded-xl text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
          <p className="text-sm font-semibold text-success">¡Contraseña actualizada con éxito!</p>
          <p className="text-xs text-muted-foreground">Ahora puedes acceder al sistema con tu nueva clave de acceso.</p>
          <Button
            asChild
            className="w-full h-11 font-semibold rounded-lg mt-2"
          >
            <Link href="/login">Ir a Iniciar Sesión</Link>
          </Button>
        </div>
      ) : !hasRecoverySession ? (
        <div className="space-y-5">
          {requestStatus ? (
            <div className="bg-success-subtle border border-success/30 p-5 rounded-xl text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
              <p className="text-xs font-medium text-success">{requestStatus}</p>
              <Button
                asChild
                className="w-full h-11 font-semibold rounded-lg mt-2"
              >
                <Link href="/login">Volver a Iniciar Sesión</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleRequestLink} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="requestEmail" className="text-xs font-medium text-muted-foreground">
                  Correo Electrónico
                </Label>
                <Input
                  id="requestEmail"
                  type="email"
                  placeholder="correo@gymos.com"
                  value={requestEmail}
                  onChange={(e) => setRequestEmail(e.target.value)}
                  required
                  className="h-11 bg-background border-border rounded-lg"
                />
              </div>

              {requestError && (
                <div className="bg-danger-subtle border border-danger/30 p-3 rounded-lg">
                  <p className="text-xs text-danger text-center font-medium">{requestError}</p>
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <Button
                  type="submit"
                  className="w-full h-11 rounded-lg font-semibold"
                  disabled={loading}
                >
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Enviar Enlace de Recuperación"}
                </Button>

                <Button
                  asChild
                  variant="ghost"
                  className="w-full h-10 text-muted-foreground hover:text-foreground rounded-lg text-xs"
                >
                  <Link href="/login"><ArrowLeft className="w-4 h-4 mr-2" /> Volver a Identidad Digital</Link>
                </Button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <form onSubmit={handleReset} className="space-y-5">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="newPassword" className="text-xs font-medium text-muted-foreground">
                Nueva Clave de Acceso
              </Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="Mínimo 8 caracteres"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="h-11 bg-background border-border rounded-lg font-mono text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-xs font-medium text-muted-foreground">
                Confirmar Clave de Acceso
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Repite la contraseña"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="h-11 bg-background border-border rounded-lg font-mono text-sm"
              />
            </div>
          </div>

          {error && (
            <div className="bg-danger-subtle border border-danger/30 p-3 rounded-lg">
              <p className="text-xs text-danger text-center font-medium">{error}</p>
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <Button
              type="submit"
              className="w-full h-11 rounded-lg font-semibold"
              disabled={loading}
            >
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Guardar Nueva Contraseña"}
            </Button>

            <Button
              asChild
              variant="ghost"
              className="w-full h-10 text-muted-foreground hover:text-foreground rounded-lg text-xs"
            >
              <Link href="/login"><ArrowLeft className="w-4 h-4 mr-2" /> Cancelar y Volver</Link>
            </Button>
          </div>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-border text-center">
        <p className="text-xs text-muted-foreground italic">
          &ldquo;La seguridad es la base de la confianza.&rdquo;
        </p>
      </div>
    </SpotlightCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="relative overflow-hidden min-h-screen flex flex-col items-center justify-center p-4 bg-background gap-6">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-mesh animate-mesh-drift" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-grid" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-noise" />

      <Suspense
        fallback={
          <div className="relative z-10 w-full max-w-md p-6 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        }
      >
        <ResetPasswordContent />
      </Suspense>

      <span className="relative z-10 text-xs text-muted-foreground/70 tracking-wider uppercase">
        GymOS Operations Platform
      </span>
    </div>
  );
}
