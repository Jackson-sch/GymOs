"use client";

import React, { useEffect, useState } from "react";
import { Building2, Globe, Loader2, Lock, Mail, Plus, User } from "lucide-react";
import { toast } from "sonner";
import { createOrganizationAction } from "@/lib/actions/organization-actions";
import { SAAS_PLANS, type SaasPlanTier } from "@/lib/saas-plans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CreateOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultPlanTier?: SaasPlanTier;
  onCreated: () => void;
}

function buildInitialCreateForm(planTier: SaasPlanTier = "PRO") {
  return {
    name: "",
    slug: "",
    subdomain: "",
    email: "",
    phone: "",
    address: "",
    logo: "",
    planTier,
    adminName: "",
    adminEmail: "",
    adminPassword: "",
  };
}

export function CreateOrganizationDialog({
  open,
  onOpenChange,
  defaultPlanTier = "PRO",
  onCreated,
}: CreateOrganizationDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(() => buildInitialCreateForm(defaultPlanTier));

  useEffect(() => {
    if (open) {
      setForm((prev) => ({ ...prev, planTier: defaultPlanTier }));
    }
  }, [open, defaultPlanTier]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-");
    setForm((prev) => ({ ...prev, name, slug, subdomain: slug }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.slug || !form.adminEmail || !form.adminName) {
      toast.error("Por favor complete los campos obligatorios");
      return;
    }

    setSubmitting(true);
    const res = await createOrganizationAction(form);
    setSubmitting(false);

    if (res.success && res.data) {
      toast.success(res.message);
      if (res.data.initialPassword && res.data.initialPassword !== "*****") {
        toast.info(`Contraseña temporal generada para el Admin: ${res.data.initialPassword}`, {
          duration: 10000,
        });
      }
      onOpenChange(false);
      setForm(buildInitialCreateForm(defaultPlanTier));
      onCreated();
    } else {
      toast.error(res.error || "Error al registrar la organización");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2">
          <Plus className="size-4" />
          Registrar Nuevo Gimnasio
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-popover border-border text-foreground rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Onboarding de Nuevo Gimnasio Cliente
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Crea un nuevo Tenant en la plataforma y asigna su Plan SaaS inicial.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-2">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Nombre del Gimnasio *
              </Label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  value={form.name}
                  onChange={handleNameChange}
                  placeholder="Ej. BodyFit Miraflores"
                  className="pl-10 bg-background border-border h-10 rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  Slug / Identificador *
                </Label>
                <div className="relative">
                  <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="bodyfit-miraflores"
                    className="pl-10 bg-background border-border h-10 rounded-lg font-mono text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  Plan SaaS Contratado *
                </Label>
                <Select
                  value={form.planTier}
                  onValueChange={(val) =>
                    setForm((p) => ({ ...p, planTier: val as SaasPlanTier }))
                  }
                >
                  <SelectTrigger className="w-full bg-background border-border h-10 rounded-lg text-xs font-medium">
                    <SelectValue placeholder="Seleccionar plan..." />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-foreground rounded-lg">
                    {SAAS_PLANS.map((plan) => (
                      <SelectItem key={plan.tier} value={plan.tier}>
                        {plan.name} ({plan.priceLabel}/mes -{" "}
                        {plan.maxMembers >= 99999
                          ? "Ilimitado"
                          : `Hasta ${plan.maxMembers} socios`}
                        )
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="pt-3 border-t border-border space-y-4">
              <h4 className="text-xs font-semibold text-primary">
                Administrador Principal del Gimnasio
              </h4>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  Nombre Completo del Administrador *
                </Label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    value={form.adminName}
                    onChange={(e) => setForm((p) => ({ ...p, adminName: e.target.value }))}
                    placeholder="Ej. Juan Pérez (Gerente)"
                    className="pl-10 bg-background border-border h-10 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Email del Administrador *
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      type="email"
                      value={form.adminEmail}
                      onChange={(e) => setForm((p) => ({ ...p, adminEmail: e.target.value }))}
                      placeholder="admin@bodyfit.com"
                      className="pl-10 bg-background border-border h-10 rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Contraseña Inicial (Opcional)
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      type="password"
                      value={form.adminPassword}
                      onChange={(e) => setForm((p) => ({ ...p, adminPassword: e.target.value }))}
                      placeholder="Auto-generada si se omite"
                      className="pl-10 bg-background border-border h-10 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                "Crear Gimnasio & Administrador"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
