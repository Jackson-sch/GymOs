"use client";

import React, { useState, type SyntheticEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SpotlightCard } from "@/components/app";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { clearMustChangePasswordFlag } from "@/lib/actions/auth-actions";
import { toast } from "sonner";

function getRedirectPath(role?: string) {
  if (role === "SUPER_ADMIN") return "/super-admin";
  if (role === "MEMBER") return "/portal";
  if (role === "TRAINER") return "/portal/trainer";
  return "/";
}

function formatUpdateError(message?: string) {
  if (!message) return "No se pudo actualizar la contraseña";
  const lower = message.toLowerCase();
  if (lower.includes("different from the old password") || lower.includes("same_password")) {
    return "La nueva contraseña debe ser diferente a la contraseña temporal";
  }
  if (lower.includes("at least 6")) {
    return "La contraseña debe tener al menos 6 caracteres";
  }
  return message;
}

export default function ForceChangePasswordPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      if (newPassword.length < 6) {
        setError("La contraseña debe tener al menos 6 caracteres");
        return;
      }

      if (newPassword !== confirmPassword) {
        setError("Las contraseñas no coinciden");
        return;
      }

      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();

      if (!userData.user) {
        setError("Tu sesión expiró. Inicia sesión nuevamente.");
        return;
      }

      const { error: changeError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (changeError) {
        setError(formatUpdateError(changeError.message));
        return;
      }

      const clearRes = await clearMustChangePasswordFlag();
      if (!clearRes.success) {
        setError(clearRes.error || "No se pudo completar la activación de tu cuenta");
        return;
      }

      await supabase.auth.refreshSession();

      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      const meData = meRes.ok ? await meRes.json() : null;

      toast.success("Contraseña actualizada correctamente");
      window.location.assign(getRedirectPath(meData?.user?.role));
    } catch (err) {
      setError(
        err instanceof Error
          ? `No se pudo actualizar la contraseña: ${err.message}`
          : "Error inesperado al cambiar la contraseña"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden min-h-screen flex flex-col items-center justify-center p-4 bg-background gap-6">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-mesh animate-mesh-drift" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-grid" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-noise" />

      <SpotlightCard className="relative z-10 w-full max-w-md p-6 sm:p-8 animate-reveal">
        <div className="space-y-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="bg-brand shadow-glow p-3.5 rounded-xl">
              <ShieldCheck className="size-8 text-primary-foreground" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-widest text-primary">
                Activación de Cuenta
              </p>
              <h1 className="font-display text-3xl font-semibold text-foreground">
                Crea tu Contraseña
              </h1>
              <p className="text-sm text-muted-foreground max-w-sm">
                Elige una clave personal nueva para ingresar a tu portal a partir de ahora.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="newPassword" className="text-xs font-medium text-muted-foreground">
                  Nueva Contraseña
                </Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showNew ? "text" : "password"}
                    placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="h-11 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label={showNew ? "Ocultar contraseña" : "Ver contraseña"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword" className="text-xs font-medium text-muted-foreground">
                  Confirmar Nueva Contraseña
                </Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Repite tu nueva contraseña"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="h-11 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? "Ocultar contraseña" : "Ver contraseña"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-danger-subtle border border-danger/30 p-3 rounded-xl">
                <p className="text-xs text-danger text-center font-medium">{error}</p>
              </div>
            )}

            <Button type="submit" className="w-full h-11 rounded-xl font-semibold" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <ShieldCheck className="mr-2 size-4" />
              )}
              Guardar Contraseña y Continuar
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Usa una clave distinta a tu contraseña temporal (mínimo 6 caracteres).
            </p>
          </form>
        </div>
      </SpotlightCard>

      <span className="relative z-10 text-xs text-muted-foreground/70 tracking-wider uppercase">
        GymOS Operations Platform
      </span>
    </div>
  );
}
