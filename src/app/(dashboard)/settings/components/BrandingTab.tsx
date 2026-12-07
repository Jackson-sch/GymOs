"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ImageUpload } from "@/components/shared/ImageUpload";
import { Check, Eye } from "lucide-react";
import Image from "next/image";
import { Section } from "@/components/app";
import { cn } from "@/lib/utils";

interface BrandingTabProps {
  formState: Record<string, string>;
  handleChange: (key: string, value: string) => void;
}

const COLOR_PRESETS = [
  { name: "Emerald Sobrio", hex: "#10b981", label: "Salud & Vitalidad" },
  { name: "Gold Luxury", hex: "#eab308", label: "VIP & Exclusivo" },
  { name: "Electric Violet", hex: "#8b5cf6", label: "Fitness Moderno" },
  { name: "Crimson Power", hex: "#f43f5e", label: "Crossfit & Fuerza" },
  { name: "Cyan Tech", hex: "#06b6d4", label: "High Performance" },
  { name: "Amber Bronze", hex: "#f59e0b", label: "Musculación" },
];

export function BrandingTab({ formState, handleChange }: BrandingTabProps) {
  const currentColor = formState["PRIMARY_COLOR"] || "#10b981";

  return (
    <Section
      title="Identidad Visual & Marca (White-Label)"
      description="Personalización de la apariencia corporativa para el Dashboard, Portal de Socios y comprobantes"
    >
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6 xl:gap-8">
        {/* Form Column */}
        <div className="2xl:col-span-7 space-y-6">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">
              Eslogan del Gimnasio
            </Label>
            <Input
              value={formState["GYM_SLOGAN"] || ""}
              onChange={(e) => handleChange("GYM_SLOGAN", e.target.value)}
              placeholder="Ej: La excelencia es un hábito diario"
              className="bg-background border-border text-foreground h-10 rounded-lg text-sm"
            />
          </div>

          {/* Color Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium text-foreground">
                Color Primario de Marca
              </Label>
              <span className="font-mono text-xs font-semibold text-primary">
                {currentColor}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {COLOR_PRESETS.map((preset) => {
                const isSelected = currentColor.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => handleChange("PRIMARY_COLOR", preset.hex)}
                    className={cn(
                      "flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors cursor-pointer",
                      isSelected
                        ? "bg-primary/10 border-primary shadow-xs"
                        : "bg-surface border-border hover:border-primary/40",
                    )}
                  >
                    <span
                      className="size-5 rounded-md border border-border shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: preset.hex }}
                    >
                      {isSelected && <Check className="size-3 text-foreground" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {preset.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{preset.label}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Color Input */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="relative size-10 rounded-lg border border-border overflow-hidden shrink-0">
                <input
                  type="color"
                  aria-label="Color selector"
                  value={currentColor}
                  onChange={(e) => handleChange("PRIMARY_COLOR", e.target.value)}
                  className="absolute inset-0 size-full cursor-pointer opacity-0 z-10"
                />
                <div
                  className="size-full rounded-lg"
                  style={{ backgroundColor: currentColor }}
                />
              </div>
              <Input
                value={formState["PRIMARY_COLOR"] || "#10b981"}
                onChange={(e) => handleChange("PRIMARY_COLOR", e.target.value)}
                placeholder="#10b981"
                className="bg-background border-border text-foreground h-10 rounded-lg font-mono text-sm max-w-36"
              />
              <p className="text-xs text-muted-foreground">
                Selecciona un valor hexadecimal o elige uno de los tonos recomendados.
              </p>
            </div>
          </div>

          {/* Logos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
            <div className="space-y-2">
              <Label className="text-xs font-medium text-foreground">
                Logo Principal del Gimnasio
              </Label>
              <ImageUpload
                value={formState["GYM_LOGO"] || ""}
                onChange={(url) => handleChange("GYM_LOGO", url)}
                onRemove={() => handleChange("GYM_LOGO", "")}
                fit="contain"
                className="w-full max-w-48"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium text-foreground">Favicon (32x32)</Label>
              <ImageUpload
                value={formState["GYM_FAVICON"] || ""}
                onChange={(url) => handleChange("GYM_FAVICON", url)}
                onRemove={() => handleChange("GYM_FAVICON", "")}
                fit="contain"
                className="w-full max-w-32"
              />
            </div>
          </div>
        </div>

        {/* Live UI Preview Column */}
        <div className="2xl:col-span-5">
          <div className="p-5 rounded-xl bg-surface border border-border space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3 text-primary">
              <Eye className="size-4" />
              <h3 className="text-xs font-semibold text-foreground">
                Vista Previa en Vivo (Live Theme)
              </h3>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Previsualización en tiempo real de la marca para el{" "}
              <strong>Portal de Socios</strong>, correos y comprobantes:
            </p>

            {/* Mock Client Portal Card */}
            <div className="p-5 rounded-xl bg-card border border-border space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {formState["GYM_LOGO"] ? (
                    <Image
                      src={formState["GYM_LOGO"]}
                      alt="Logo"
                      width={100}
                      height={28}
                      unoptimized
                      className="h-7 w-auto object-contain shrink-0"
                    />
                  ) : (
                    <div
                      className="size-7 rounded-lg flex items-center justify-center font-bold text-primary-foreground text-xs shrink-0"
                      style={{ backgroundColor: currentColor }}
                    >
                      G
                    </div>
                  )}
                  <span className="font-semibold text-sm text-foreground truncate">
                    {formState["GYM_NAME"] || "GymOS Platform"}
                  </span>
                </div>
                <Badge
                  variant="outline"
                  style={{
                    backgroundColor: `${currentColor}18`,
                    borderColor: `${currentColor}45`,
                    color: currentColor,
                  }}
                  className="text-xs font-semibold shrink-0"
                >
                  ACTIVO
                </Badge>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">
                  Membresía VIP Anual
                </p>
                <p className="text-xs text-muted-foreground">
                  &ldquo;{formState["GYM_SLOGAN"] || "La excelencia es un hábito diario"}&rdquo;
                </p>
              </div>

              <Button
                type="button"
                style={{ backgroundColor: currentColor, color: "#000" }}
                className="w-full h-9 text-xs font-semibold"
              >
                Acceder al Portal de Socio
              </Button>
            </div>

            <div className="text-xs text-muted-foreground space-y-1.5 pt-2 border-t border-border">
              <p className="font-semibold text-foreground">
                ¿Dónde se utiliza esta configuración?
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  Acentos y botones primarios del <strong>Portal web de socios</strong>.
                </li>
                <li>
                  Logos y cabeceras de <strong>Facturas y Recibos PDF</strong>.
                </li>
                <li>Notificaciones y correos transaccionales.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
