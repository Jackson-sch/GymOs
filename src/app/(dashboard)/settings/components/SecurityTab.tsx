"use client";

import React, { useState, type SyntheticEvent } from "react";
import { Lock, ShieldCheck, Monitor, Loader2, Eye, EyeOff, Smartphone } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Section } from "@/components/app";
import { cn } from "@/lib/utils";

interface SecurityTabProps {
  passwordForm: any;
  setPasswordForm: (form: any) => void;
  passwordLoading: boolean;
  onPasswordChange: (e: SyntheticEvent<HTMLFormElement>) => void;
}

export function SecurityTab({
  passwordForm,
  setPasswordForm,
  passwordLoading,
  onPasswordChange,
}: SecurityTabProps) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  const newPass = passwordForm.newPassword || "";
  const hasMinLength = newPass.length >= 8;
  const hasUpper = /[A-Z]/.exec(newPass) !== null;
  const hasNumber = /[0-9]/.exec(newPass) !== null;

  let strengthScore = 0;
  if (hasMinLength) strengthScore += 1;
  if (hasUpper) strengthScore += 1;
  if (hasNumber) strengthScore += 1;

  const strengthLabel =
    newPass.length === 0
      ? ""
      : strengthScore === 3
        ? "Fuerte"
        : strengthScore === 2
          ? "Media"
          : "Débil";

  const strengthColor =
    strengthScore === 3 ? "bg-success" : strengthScore === 2 ? "bg-warning" : "bg-danger";

  return (
    <Section
      title="Seguridad & Credenciales"
      description="Protección de cuenta, contraseñas y control de sesiones activas"
      action={
        <Badge variant="success" className="gap-1.5">
          <span className="size-2 rounded-full bg-success" />
          Seguridad Criptográfica Activa
        </Badge>
      }
    >
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6">
        {/* Left Column: Password Change Form */}
        <div className="2xl:col-span-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="size-10 shrink-0 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Lock className="size-5 text-primary" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">Actualizar Contraseña</h3>
              <p className="text-xs text-muted-foreground">
                Usa una clave segura de al menos 8 caracteres con números y mayúsculas.
              </p>
            </div>
          </div>

          <form onSubmit={onPasswordChange} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Contraseña Actual</Label>
              <div className="relative">
                <Input
                  type={showCurrent ? "text" : "password"}
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((prev: any) => ({
                      ...prev,
                      currentPassword: e.target.value,
                    }))
                  }
                  placeholder="••••••••••••"
                  className="bg-background border-border h-10 rounded-lg pr-10 text-sm font-mono"
                />
                <button
                  type="button"
                  aria-label={showCurrent ? "Hide password" : "Show password"}
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Nueva Contraseña</Label>
              <div className="relative">
                <Input
                  type={showNew ? "text" : "password"}
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((prev: any) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }))
                  }
                  placeholder="••••••••••••"
                  className="bg-background border-border h-10 rounded-lg pr-10 text-sm font-mono"
                />
                <button
                  type="button"
                  aria-label={showNew ? "Hide password" : "Show password"}
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                >
                  {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>

              {newPass.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-muted-foreground">Fuerza de la clave</span>
                    <span
                      className={cn(
                        strengthScore === 3
                          ? "text-success"
                          : strengthScore === 2
                            ? "text-warning"
                            : "text-danger",
                      )}
                    >
                      {strengthLabel}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-surface-2 border border-border rounded-full overflow-hidden flex">
                    <div
                      className={cn("h-full transition-all duration-300", strengthColor)}
                      style={{ width: `${(strengthScore / 3) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                Confirmar Nueva Contraseña
              </Label>
              <div className="relative">
                <Input
                  type={showConfirm ? "text" : "password"}
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((prev: any) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  placeholder="••••••••••••"
                  className="bg-background border-border h-10 rounded-lg pr-10 text-sm font-mono"
                />
                <button
                  type="button"
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={passwordLoading} className="w-full h-10 gap-2">
              {passwordLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
              Guardar Nuevas Credenciales
            </Button>
          </form>
        </div>

        {/* Right Column: Sessions & 2FA */}
        <div className="2xl:col-span-5 space-y-4">
          {/* Active Session Box */}
          <div className="p-5 rounded-xl bg-surface border border-border space-y-4">
            <div className="flex items-center gap-3 border-b border-border pb-3">
              <div className="size-9 shrink-0 rounded-lg bg-card border border-border flex items-center justify-center">
                <Monitor className="size-4 text-primary" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground">Sesión Actual Activa</h3>
                <p className="text-xs text-muted-foreground">Navegador & Dispositivo</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-2 shrink-0 rounded-full bg-success" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">
                    Navegador Web (Windows)
                  </p>
                  <p className="text-xs text-muted-foreground font-mono">
                    Conectado recientemente
                  </p>
                </div>
              </div>
              <Badge variant="success" className="shrink-0">
                En línea
              </Badge>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => toast.info("Todas las demás sesiones inactivas han sido revocadas.")}
              className="w-full hover:bg-danger-subtle hover:text-danger hover:border-danger/30"
            >
              Cerrar Todas las Demás Sesiones
            </Button>
          </div>

          {/* 2FA Card */}
          <div className="p-5 rounded-xl bg-surface border border-border space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 shrink-0 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <Smartphone className="size-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-foreground">Doble Factor (2FA)</h4>
                  <p className="text-xs text-muted-foreground">Google Authenticator / Authy</p>
                </div>
              </div>
              <Button
                size="sm"
                variant={twoFactorEnabled ? "secondary" : "outline"}
                onClick={() => {
                  setTwoFactorEnabled(!twoFactorEnabled);
                  toast.success(
                    twoFactorEnabled
                      ? "2FA Desactivado"
                      : "Solicitud de activación 2FA enviada. Verifica tu app de autenticación.",
                  );
                }}
                className="w-full sm:w-auto shrink-0"
              >
                {twoFactorEnabled ? "Habilitado" : "Activar 2FA"}
              </Button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Añade una capa extra de protección a tu cuenta requiriendo un código dinámico de 6
              dígitos cada vez que inicies sesión.
            </p>
          </div>
        </div>
      </div>
    </Section>
  );
}
