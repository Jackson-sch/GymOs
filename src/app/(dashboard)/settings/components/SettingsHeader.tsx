"use client";

import React from "react";
import { Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app";

interface SettingsHeaderProps {
  loading: boolean;
  onSave: () => void;
}

export function SettingsHeader({ loading, onSave }: SettingsHeaderProps) {
  return (
    <PageHeader
      eyebrow="Preferencias del Club"
      title="Configuración"
      description="Personaliza los parámetros generales, branding, canales y seguridad de tu gimnasio."
      actions={
        <Button onClick={onSave} disabled={loading} size="sm" className="gap-1.5">
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Guardar Cambios
        </Button>
      }
    />
  );
}
