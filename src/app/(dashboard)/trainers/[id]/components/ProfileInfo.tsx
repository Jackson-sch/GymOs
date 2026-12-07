"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Star,
  Plus,
  X,
  Activity,
  Mail,
  Phone,
  CreditCard,
  DollarSign,
  Percent,
  Briefcase,
  User as UserIcon,
  Save,
  ShieldCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/app";
import { formatCurrency } from "@/lib/formats";
import { cn } from "@/lib/utils";

interface ProfileInfoProps {
  isEditing: boolean;
  formData: any;
  newSpecialty: string;
  trainer: any;
  dispatch: React.Dispatch<any>;
  isSaving?: boolean;
  onSave?: () => void;
  onCancel?: () => void;
}

function FormField({
  label,
  icon: Icon,
  children,
  className,
}: {
  label: string;
  icon?: React.ElementType;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
        {Icon && <Icon className="size-3.5 text-primary" />}
        {label}
      </Label>
      {children}
    </div>
  );
}

export function ProfileInfo({
  isEditing,
  formData,
  newSpecialty,
  trainer,
  dispatch,
  isSaving,
  onSave,
  onCancel,
}: ProfileInfoProps) {
  if (isEditing) {
    return (
      <div className="flex-1 w-full space-y-6">
        {/* Identity Section */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-primary flex items-center gap-2">
            <UserIcon className="size-4" />
            Datos de Identidad & Contacto
          </div>
          <div className="p-5 rounded-xl border border-border bg-surface space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <FormField label="Nombre completo">
                <Input
                  value={formData.fullName}
                  onChange={(e) =>
                    dispatch({ type: "UPDATE_FORM", payload: { fullName: e.target.value } })
                  }
                  className="bg-background border-border h-10 rounded-lg"
                  placeholder="Nombre y apellidos"
                />
              </FormField>
              <FormField label="DNI / Documento" icon={CreditCard}>
                <Input
                  value={formData.dni}
                  onChange={(e) =>
                    dispatch({ type: "UPDATE_FORM", payload: { dni: e.target.value } })
                  }
                  className="bg-background border-border h-10 rounded-lg font-mono"
                  placeholder="12345678"
                />
              </FormField>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <FormField label="Email corporativo" icon={Mail}>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    dispatch({ type: "UPDATE_FORM", payload: { email: e.target.value } })
                  }
                  className="bg-background border-border h-10 rounded-lg"
                  placeholder="nombre@gymos.com"
                />
              </FormField>
              <FormField label="Teléfono" icon={Phone}>
                <Input
                  value={formData.phone}
                  onChange={(e) =>
                    dispatch({ type: "UPDATE_FORM", payload: { phone: e.target.value } })
                  }
                  className="bg-background border-border h-10 rounded-lg font-mono"
                  placeholder="+51 999 999 999"
                />
              </FormField>
            </div>
          </div>
        </div>

        {/* Financial Compensation Section */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-primary flex items-center gap-2">
            <DollarSign className="size-4" />
            Esquema de Compensación Financiera
          </div>
          <div className="p-5 rounded-xl border border-primary/25 bg-primary/5">
            <div className="grid md:grid-cols-3 gap-4">
              <FormField label="Salario base mensual" icon={Briefcase}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-primary font-semibold font-mono">
                    S/
                  </span>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.baseSalary ?? ""}
                    onChange={(e) =>
                      dispatch({
                        type: "UPDATE_FORM",
                        payload: { baseSalary: e.target.value ? Number(e.target.value) : null },
                      })
                    }
                    className="bg-background border-border h-10 rounded-lg pl-9 font-mono tabular-nums"
                    placeholder="0.00"
                  />
                </div>
              </FormField>
              <FormField label="Pago por clase dictada" icon={Star}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-primary font-semibold font-mono">
                    S/
                  </span>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.perClassRate ?? ""}
                    onChange={(e) =>
                      dispatch({
                        type: "UPDATE_FORM",
                        payload: { perClassRate: e.target.value ? Number(e.target.value) : null },
                      })
                    }
                    className="bg-background border-border h-10 rounded-lg pl-9 font-mono tabular-nums"
                    placeholder="0.00"
                  />
                </div>
              </FormField>
              <FormField label="% Comisión por venta" icon={Percent}>
                <div className="relative">
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-primary font-semibold font-mono">
                    %
                  </span>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.commissionPct ?? ""}
                    onChange={(e) =>
                      dispatch({
                        type: "UPDATE_FORM",
                        payload: { commissionPct: e.target.value ? Number(e.target.value) : null },
                      })
                    }
                    className="bg-background border-border h-10 rounded-lg pr-8 font-mono tabular-nums"
                    placeholder="10.0"
                  />
                </div>
              </FormField>
            </div>
          </div>
        </div>

        {/* Specialties Management Section */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-primary flex items-center gap-2">
            <Activity className="size-4" />
            Especialidades Técnicas
          </div>
          <div className="p-5 rounded-xl border border-border bg-surface space-y-3">
            {formData.specialties && formData.specialties.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.specialties.map((spec: string, i: number) => (
                  <Badge key={spec} variant="neutral" className="gap-1.5 py-1 px-2.5">
                    {spec}
                    <button
                      type="button"
                      aria-label="Remove specialty"
                      onClick={() => dispatch({ type: "REMOVE_SPECIALTY", payload: i })}
                      className="hover:text-danger transition-colors cursor-pointer"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Input
                placeholder="Añadir nueva especialidad..."
                value={newSpecialty}
                onChange={(e) => dispatch({ type: "SET_NEW_SPECIALTY", payload: e.target.value })}
                onKeyDown={(e) =>
                  e.key === "Enter" && (e.preventDefault(), dispatch({ type: "ADD_SPECIALTY" }))
                }
                className="bg-background border-border h-10 rounded-lg text-sm"
              />
              <Button
                type="button"
                size="icon"
                aria-label="Add specialty"
                onClick={() => dispatch({ type: "ADD_SPECIALTY" })}
                className="size-10 shrink-0"
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <Button type="button" variant="outline" size="sm" onClick={onCancel} className="gap-1.5">
            <X className="size-4" />
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onSave}
            disabled={isSaving}
            className="gap-1.5"
          >
            {isSaving ? (
              <>
                <Activity className="size-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="size-4" />
                Guardar Cambios
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  // View Mode
  return (
    <div className="flex-1 w-full space-y-4 text-center md:text-left">
      {/* Name + Status */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          {trainer.fullName}
        </h1>
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
          <div className="flex items-center gap-1.5 text-primary font-medium text-xs">
            <ShieldCheck className="size-4" />
            <span>Instructor Certificado GymOS</span>
          </div>
          <StatusBadge status={trainer.isActive ? "ACTIVE" : "INACTIVE"} />
        </div>
      </div>

      {/* Contact Chips */}
      <div className="flex flex-wrap justify-center md:justify-start gap-2">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs text-foreground">
          <Mail className="size-3.5 text-primary shrink-0" />
          <span>{trainer.email || "Sin email registrado"}</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs font-mono tabular-nums text-foreground">
          <Phone className="size-3.5 text-primary shrink-0" />
          <span>{trainer.phone || "Sin teléfono registrado"}</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs font-mono tabular-nums text-foreground">
          <CreditCard className="size-3.5 text-primary shrink-0" />
          <span>DNI: {trainer.dni || "N/A"}</span>
        </div>
      </div>

      {/* Financial Compensation Summary Chips */}
      {(trainer.baseSalary || trainer.perClassRate || trainer.commissionPct) && (
        <div className="flex flex-wrap justify-center md:justify-start gap-2">
          {trainer.baseSalary ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs">
              <DollarSign className="size-3.5 text-success" />
              <span className="text-muted-foreground">Salario Base:</span>
              <span className="font-mono tabular-nums font-semibold text-foreground">
                {formatCurrency(Number(trainer.baseSalary))}
              </span>
            </div>
          ) : null}
          {trainer.perClassRate ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs">
              <Star className="size-3.5 text-warning" />
              <span className="text-muted-foreground">Por Clase:</span>
              <span className="font-mono tabular-nums font-semibold text-foreground">
                {formatCurrency(Number(trainer.perClassRate))}
              </span>
            </div>
          ) : null}
          {trainer.commissionPct ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs">
              <Percent className="size-3.5 text-info" />
              <span className="text-muted-foreground">Comisión:</span>
              <span className="font-mono tabular-nums font-semibold text-primary">
                {Number(trainer.commissionPct)}%
              </span>
            </div>
          ) : null}
        </div>
      )}

      {/* Specialties Badges */}
      {trainer.specialties && trainer.specialties.length > 0 && (
        <div className="flex flex-wrap justify-center md:justify-start gap-1.5 pt-1">
          {trainer.specialties.map((spec: string) => (
            <Badge key={spec} variant="neutral">
              {spec}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
