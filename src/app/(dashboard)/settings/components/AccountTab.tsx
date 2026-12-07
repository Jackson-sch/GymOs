"use client";

import React, { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ImageUpload } from "@/components/shared/ImageUpload";
import {
  ShieldCheck,
  UserCheck,
  KeyRound,
  Loader2,
  Save,
  Mail,
  ShieldAlert,
} from "lucide-react";
import { updateCurrentUserProfileAction } from "@/lib/actions/auth-actions";
import { toast } from "sonner";
import { Section } from "@/components/app";

interface AccountTabProps {
  user: any;
}

const ROLE_PERMISSIONS = [
  "Acceso Total a Configuración & Canales API",
  "Gestión Completa de Socios y Membresías",
  "Cierre e Historial de Caja & Pagos",
  "Apertura Remota de Molinetes y Accesos",
  "Auditoría y Registros de Sesión",
];

export function AccountTab({ user }: AccountTabProps) {
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      const res = await updateCurrentUserProfileAction({ name });
      if (!res.success) {
        toast.error(res.error || "Error al actualizar perfil.");
      } else {
        toast.success("Perfil de administrador actualizado correctamente.");
      }
    } catch (err: any) {
      toast.error(err.message || "Error al actualizar perfil.");
    } finally {
      setSaving(false);
    }
  };

  const userRole = user?.role || "SUPER_ADMIN";
  const rolePermissions = ROLE_PERMISSIONS;

  return (
    <Section
      title="Mi Cuenta & Perfil Admin"
      description="Gestión de perfil personal, fotografía y privilegios administrativos"
      action={
        <Badge variant="success" className="gap-1.5">
          <span className="size-2 rounded-full bg-success" />
          Cuenta Verificada
        </Badge>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Avatar Column */}
          <div className="lg:col-span-4 space-y-3 flex flex-col items-center lg:items-start">
            <Label className="text-xs font-medium text-foreground">Fotografía de Perfil</Label>
            <div className="w-full max-w-52">
              <ImageUpload
                value={user?.image || ""}
                onChange={async (url) => {
                  await updateCurrentUserProfileAction({ image: url });
                  toast.success("Foto de perfil actualizada");
                }}
                onRemove={async () => {
                  await updateCurrentUserProfileAction({ image: "" });
                  toast.success("Foto de perfil eliminada");
                }}
                className="w-full aspect-square rounded-2xl"
              />
            </div>
            <p className="text-xs text-muted-foreground text-center lg:text-left">
              Formatos JPG o PNG. Tamaño máximo recomendado 2MB.
            </p>
          </div>

          {/* Right: Personal Details Form */}
          <div className="lg:col-span-8 space-y-6">
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <UserCheck className="size-3.5 text-muted-foreground" /> Nombre Completo
                </Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nombre del administrador"
                  className="bg-background border-border h-10 rounded-lg text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Mail className="size-3.5 text-muted-foreground" /> Correo Electrónico (Principal)
                </Label>
                <Input
                  value={user?.email || ""}
                  disabled
                  className="bg-surface border-border h-10 rounded-lg text-sm font-mono opacity-70 cursor-not-allowed"
                />
                <p className="text-xs text-muted-foreground">
                  El correo electrónico de cuenta solo puede ser modificado por el Super Admin.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <KeyRound className="size-3.5 text-muted-foreground" /> Rol y Privilegios en
                  GymOS
                </Label>
                <div>
                  <Badge variant="default" className="font-mono">
                    {userRole}
                  </Badge>
                </div>
              </div>

              <div className="pt-2">
                <Button type="submit" disabled={saving} size="sm" className="gap-1.5">
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  Guardar Cambios de Perfil
                </Button>
              </div>
            </form>

            {/* Role Permissions Summary Box */}
            <div className="p-4 rounded-xl bg-surface border border-border space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground border-b border-border pb-2">
                <ShieldAlert className="size-4 text-primary" /> Permisos Habilitados para{" "}
                {userRole}
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground">
                {rolePermissions.map((perm) => (
                  <li key={perm} className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-primary shrink-0" />
                    <span>{perm}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-border flex items-center gap-2.5 text-muted-foreground">
          <ShieldCheck className="size-4 text-primary shrink-0" />
          <p className="text-xs">
            Cuenta respaldada por la arquitectura de seguridad y encriptación de GymOS Platform.
          </p>
        </div>
      </div>
    </Section>
  );
}
