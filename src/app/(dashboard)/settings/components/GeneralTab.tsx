"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Building2,
  FileText,
  MapPin,
  Phone,
  DollarSign,
  Clock,
  ShieldAlert,
  Receipt,
} from "lucide-react";
import { Section } from "@/components/app";
import { cn } from "@/lib/utils";

interface GeneralTabProps {
  formState: Record<string, string>;
  handleChange: (key: string, value: string) => void;
}

export function GeneralTab({ formState, handleChange }: GeneralTabProps) {
  const currentFormat = formState["RECEIPT_FORMAT"] || "A4";

  return (
    <Section
      title="General & Operación"
      description="Información institucional, parámetros fiscales y políticas operativas del gimnasio"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Datos de Identidad & Fiscales */}
          <div className="p-5 rounded-xl bg-surface border border-border space-y-4">
            <div className="flex items-center gap-2 text-primary border-b border-border pb-3">
              <Building2 className="size-4" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                1. Identidad Corporativa & Fiscal
              </h3>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Building2 className="size-3.5 text-muted-foreground" /> Nombre Comercial del
                  Gimnasio
                </Label>
                <Input
                  value={formState["GYM_NAME"] || ""}
                  onChange={(e) => handleChange("GYM_NAME", e.target.value)}
                  placeholder="Ej: GymOS Elite Fitness"
                  className="bg-background border-border h-10 rounded-lg text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <FileText className="size-3.5 text-muted-foreground" /> RUC / Identificación
                  Fiscal
                </Label>
                <Input
                  value={formState["GYM_RUC"] || ""}
                  onChange={(e) => handleChange("GYM_RUC", e.target.value)}
                  placeholder="20123456789"
                  className="bg-background border-border h-10 rounded-lg text-sm font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-muted-foreground" /> Dirección Fiscal Principal
                </Label>
                <Input
                  value={formState["GYM_ADDRESS"] || ""}
                  onChange={(e) => handleChange("GYM_ADDRESS", e.target.value)}
                  placeholder="Av. Las Camelias 123, San Isidro, Lima"
                  className="bg-background border-border h-10 rounded-lg text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Phone className="size-3.5 text-muted-foreground" /> Teléfono de Atención a
                  Clientes
                </Label>
                <Input
                  value={formState["GYM_PHONE"] || ""}
                  onChange={(e) => handleChange("GYM_PHONE", e.target.value)}
                  placeholder="+51 987 654 321"
                  className="bg-background border-border h-10 rounded-lg text-sm font-mono"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Parámetros Operativos & Moneda */}
          <div className="p-5 rounded-xl bg-surface border border-border space-y-4">
            <div className="flex items-center gap-2 text-primary border-b border-border pb-3">
              <DollarSign className="size-4" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                2. Configuración Operativa & Moneda
              </h3>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <DollarSign className="size-3.5 text-muted-foreground" /> Moneda Principal
                </Label>
                <Select
                  value={formState["CURRENCY"] || "PEN"}
                  onValueChange={(value) => handleChange("CURRENCY", value)}
                >
                  <SelectTrigger className="bg-background border-border h-10 rounded-lg text-sm">
                    <SelectValue placeholder="Seleccionar moneda" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    <SelectItem value="PEN">Soles Peruanos (PEN - S/)</SelectItem>
                    <SelectItem value="USD">Dólares Americanos (USD - $)</SelectItem>
                    <SelectItem value="EUR">Euros (EUR - €)</SelectItem>
                    <SelectItem value="MXN">Pesos Mexicanos (MXN - $)</SelectItem>
                    <SelectItem value="CLP">Pesos Chilenos (CLP - $)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Clock className="size-3.5 text-muted-foreground" /> Zona Horaria del Sistema
                </Label>
                <Select
                  value={formState["TIMEZONE"] || "America/Lima"}
                  onValueChange={(value) => handleChange("TIMEZONE", value)}
                >
                  <SelectTrigger className="bg-background border-border h-10 rounded-lg text-sm">
                    <SelectValue placeholder="Seleccionar zona horaria" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    <SelectItem value="America/Lima">Lima, Perú (UTC-5)</SelectItem>
                    <SelectItem value="America/Bogota">Bogotá, Colombia (UTC-5)</SelectItem>
                    <SelectItem value="America/Mexico_City">Ciudad de México (UTC-6)</SelectItem>
                    <SelectItem value="America/Santiago">Santiago, Chile (UTC-3)</SelectItem>
                    <SelectItem value="America/Buenos_Aires">
                      Buenos Aires, Argentina (UTC-3)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <ShieldAlert className="size-3.5 text-muted-foreground" /> Días de Gracia para
                  Vencimientos
                </Label>
                <Input
                  type="number"
                  min="0"
                  max="15"
                  value={formState["GRACE_DAYS"] || "3"}
                  onChange={(e) => handleChange("GRACE_DAYS", e.target.value)}
                  placeholder="3"
                  className="bg-background border-border h-10 rounded-lg text-sm font-mono tabular-nums"
                />
                <p className="text-xs text-muted-foreground">
                  Días de acceso permitidos tras la fecha de vencimiento antes de bloquear.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Comprobantes Selection */}
        <div className="p-5 rounded-xl bg-surface border border-border space-y-4">
          <div className="flex items-center gap-2 text-primary border-b border-border pb-2.5">
            <Receipt className="size-4" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              3. Formato de Impresión de Comprobantes
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleChange("RECEIPT_FORMAT", "A4")}
              className={cn(
                "p-4 rounded-xl border text-left transition-colors flex items-start gap-3.5 cursor-pointer",
                currentFormat === "A4"
                  ? "bg-card border-primary ring-1 ring-primary/20 shadow-xs"
                  : "bg-card/60 border-border hover:border-primary/40",
              )}
            >
              <div className="p-2.5 rounded-lg bg-surface border border-border shrink-0">
                <FileText className="size-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  Documento A4 Estándar (PDF)
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                  Facturas impresas o enviadas por correo con cabecera corporativa, detalle de
                  impuestos y código QR.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleChange("RECEIPT_FORMAT", "TICKET")}
              className={cn(
                "p-4 rounded-xl border text-left transition-colors flex items-start gap-3.5 cursor-pointer",
                currentFormat === "TICKET"
                  ? "bg-card border-primary ring-1 ring-primary/20 shadow-xs"
                  : "bg-card/60 border-border hover:border-primary/40",
              )}
            >
              <div className="p-2.5 rounded-lg bg-surface border border-border shrink-0">
                <Receipt className="size-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  Ticket Térmico 80mm
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                  Formato continuo optimizado para impresoras térmicas POS en recepción de
                  gimnasio.
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </Section>
  );
}
