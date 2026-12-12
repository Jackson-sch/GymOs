"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateOrganizationDetailsAction } from "@/lib/actions/organization-actions";
import { parseSaasPlanTier, SAAS_PLANS, type SaasPlanTier } from "@/lib/saas-plans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SuperAdminOrganization } from "./types";

interface EditOrganizationDialogProps {
  organization: SuperAdminOrganization | null;
  onClose: () => void;
  onUpdated: (updated: SuperAdminOrganization) => void;
}

export function EditOrganizationDialog({
  organization,
  onClose,
  onUpdated,
}: EditOrganizationDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    id: "",
    name: "",
    slug: "",
    subdomain: "",
    email: "",
    phone: "",
    address: "",
    logo: "",
    planTier: "PRO" as SaasPlanTier,
  });

  useEffect(() => {
    if (!organization) return;
    setForm({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      subdomain: organization.subdomain || organization.slug,
      email: organization.email || "",
      phone: organization.phone || "",
      address: organization.address || "",
      logo: organization.logo || "",
      planTier: parseSaasPlanTier(
        typeof organization.planTier === "string" ? organization.planTier : "PRO"
      ),
    });
  }, [organization]);

  if (!organization) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.slug) {
      toast.error("Nombre y Slug son requeridos");
      return;
    }

    setSubmitting(true);
    const res = await updateOrganizationDetailsAction(form);
    setSubmitting(false);

    if (res.success && res.data) {
      toast.success(res.message);
      onUpdated(res.data as SuperAdminOrganization);
      onClose();
    } else {
      toast.error(res.error || "Error al actualizar gimnasio");
    }
  };

  return (
    <Dialog open={!!organization} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-popover border-border text-foreground rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Editar Datos del Gimnasio
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Actualiza los datos del cliente, slug, subdominio o plan contratado.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-2">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Nombre del Gimnasio *
              </Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="bg-background border-border h-10 rounded-lg"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  Slug / Identificador *
                </Label>
                <Input
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  className="bg-background border-border h-10 rounded-lg font-mono text-xs"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">Subdominio</Label>
                <Input
                  value={form.subdomain}
                  onChange={(e) => setForm((p) => ({ ...p, subdomain: e.target.value }))}
                  className="bg-background border-border h-10 rounded-lg font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  Email Institucional
                </Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="bg-background border-border h-10 rounded-lg text-xs"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">Teléfono</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="bg-background border-border h-10 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Plan SaaS Contratado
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
                      {plan.name} ({plan.priceLabel}/mes)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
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
              {submitting ? <Loader2 className="size-4 animate-spin" /> : "Guardar Cambios"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
