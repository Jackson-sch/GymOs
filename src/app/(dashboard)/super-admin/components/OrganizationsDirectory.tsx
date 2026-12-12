"use client";

import React from "react";
import { Building2, Edit, Loader2, Power, Search, Trash2 } from "lucide-react";
import { SAAS_PLANS, parseSaasPlanTier, type SaasPlanTier } from "@/lib/saas-plans";
import { EmptyState, Section, StatusBadge } from "@/components/app";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SuperAdminOrganization } from "./types";

interface OrganizationsDirectoryProps {
  organizations: SuperAdminOrganization[];
  search: string;
  onSearchChange: (value: string) => void;
  updatingPlanId: string | null;
  togglingId: string | null;
  onChangePlanTier: (orgId: string, tier: SaasPlanTier) => void;
  onEdit: (org: SuperAdminOrganization) => void;
  onToggleStatus: (orgId: string, currentStatus: boolean) => void;
  onRequestDelete: (org: SuperAdminOrganization) => void;
}

export function OrganizationsDirectory({
  organizations,
  search,
  onSearchChange,
  updatingPlanId,
  togglingId,
  onChangePlanTier,
  onEdit,
  onToggleStatus,
  onRequestDelete,
}: OrganizationsDirectoryProps) {
  return (
    <Section
      title="Gimnasios Clientes Registrados"
      description="Gestión completa (Crear, Editar, Activar/Suspender, Eliminar)"
      action={
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar gimnasio o admin..."
            className="pl-10 bg-background border-border h-9 rounded-lg text-xs"
          />
        </div>
      }
    >
      {organizations.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No se encontraron gimnasios registrados"
          description="Ajusta el filtro de búsqueda o registra un nuevo gimnasio cliente."
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {organizations.map((org) => {
              const adminEmail = org.users?.[0]?.email || "Sin asignar";
              const adminName = org.users?.[0]?.name || "Admin";
              const currentTier = parseSaasPlanTier(
                typeof org.planTier === "string" ? org.planTier : "PRO"
              );

              return (
                <div
                  key={org.id}
                  className="p-4 rounded-xl bg-surface border border-border space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-9 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center font-semibold text-primary text-xs uppercase shrink-0">
                        {org.name.substring(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground text-sm truncate">
                          {org.name}
                        </p>
                        <p className="text-xs font-mono text-muted-foreground truncate">
                          {org.slug}.gymos.com
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={org.isActive ? "ACTIVE" : "SUSPENDED"}
                      label={org.isActive ? "Activo" : "Suspendido"}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border">
                    <div className="min-w-0">
                      <p className="text-muted-foreground">Admin</p>
                      <p className="font-medium text-foreground truncate">{adminName}</p>
                      <p className="text-muted-foreground truncate">{adminEmail}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-muted-foreground">Socios</p>
                      <p className="font-semibold font-mono tabular-nums text-sm text-foreground">
                        {org._count?.members || 0}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                    <Select
                      value={currentTier}
                      disabled={updatingPlanId === org.id}
                      onValueChange={(val) => onChangePlanTier(org.id, val as SaasPlanTier)}
                    >
                      <SelectTrigger className="h-9 flex-1 bg-background border-border text-xs font-medium rounded-lg">
                        <SelectValue placeholder="Plan..." />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border text-foreground rounded-lg">
                        {SAAS_PLANS.map((plan) => (
                          <SelectItem key={plan.tier} value={plan.tier}>
                            {plan.name} ({plan.priceLabel}/mes)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        onClick={() => onEdit(org)}
                        variant="outline"
                        size="icon"
                        className="size-9 rounded-lg hover:bg-primary/10 hover:text-primary"
                        title="Editar Datos del Gimnasio"
                      >
                        <Edit className="size-3.5" />
                      </Button>
                      <Button
                        onClick={() => onToggleStatus(org.id, org.isActive)}
                        disabled={togglingId === org.id}
                        variant="outline"
                        size="icon"
                        className={`size-9 rounded-lg transition-colors ${
                          org.isActive
                            ? "bg-warning-subtle hover:bg-warning/20 text-warning border-warning/30"
                            : "bg-success-subtle hover:bg-success/20 text-success border-success/30"
                        }`}
                        title={org.isActive ? "Suspender Acceso" : "Reactivar Gimnasio"}
                      >
                        {togglingId === org.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Power className="size-3.5" />
                        )}
                      </Button>
                      <Button
                        onClick={() => onRequestDelete(org)}
                        variant="outline"
                        size="icon"
                        className="size-9 rounded-lg bg-danger-subtle hover:bg-danger/20 text-danger border-danger/30 transition-colors"
                        title="Eliminar Gimnasio"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground font-medium">
                  <th className="py-3 px-4">Gimnasio / Tenant</th>
                  <th className="py-3 px-4">Admin Principal</th>
                  <th className="py-3 px-4 text-center">Plan SaaS Contratado</th>
                  <th className="py-3 px-4 text-center">Socios</th>
                  <th className="py-3 px-4 text-center">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones CRUD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {organizations.map((org) => {
                  const adminEmail = org.users?.[0]?.email || "Sin asignar";
                  const adminName = org.users?.[0]?.name || "Admin";
                  const currentTier = parseSaasPlanTier(
                    typeof org.planTier === "string" ? org.planTier : "PRO"
                  );

                  return (
                    <tr key={org.id} className="hover:bg-surface/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center font-semibold text-primary text-xs uppercase shrink-0">
                            {org.name.substring(0, 2)}
                          </div>
                          <div>
                            <p className="font-semibold text-foreground text-sm">{org.name}</p>
                            <p className="text-xs font-mono text-muted-foreground">
                              {org.slug}.gymos.com
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div>
                          <p className="font-medium text-foreground">{adminName}</p>
                          <p className="text-xs text-muted-foreground">{adminEmail}</p>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Select
                          value={currentTier}
                          disabled={updatingPlanId === org.id}
                          onValueChange={(val) => onChangePlanTier(org.id, val as SaasPlanTier)}
                        >
                          <SelectTrigger className="h-8 w-40 bg-background border-border text-xs font-medium rounded-lg mx-auto">
                            <SelectValue placeholder="Plan..." />
                          </SelectTrigger>
                          <SelectContent className="bg-popover border-border text-foreground rounded-lg">
                            {SAAS_PLANS.map((plan) => (
                              <SelectItem key={plan.tier} value={plan.tier}>
                                {plan.name} ({plan.priceLabel}/mes)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="font-semibold font-mono tabular-nums text-sm text-foreground">
                          {org._count?.members || 0}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge
                          status={org.isActive ? "ACTIVE" : "SUSPENDED"}
                          label={org.isActive ? "Activo" : "Suspendido"}
                        />
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            onClick={() => onEdit(org)}
                            variant="outline"
                            size="icon"
                            className="size-8 rounded-lg hover:bg-primary/10 hover:text-primary"
                            title="Editar Datos del Gimnasio"
                          >
                            <Edit className="size-3.5" />
                          </Button>

                          <Button
                            onClick={() => onToggleStatus(org.id, org.isActive)}
                            disabled={togglingId === org.id}
                            variant="outline"
                            size="icon"
                            className={`size-8 rounded-lg transition-colors ${
                              org.isActive
                                ? "bg-warning-subtle hover:bg-warning/20 text-warning border-warning/30"
                                : "bg-success-subtle hover:bg-success/20 text-success border-success/30"
                            }`}
                            title={org.isActive ? "Suspender Acceso" : "Reactivar Gimnasio"}
                          >
                            {togglingId === org.id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Power className="size-3.5" />
                            )}
                          </Button>

                          <Button
                            onClick={() => onRequestDelete(org)}
                            variant="outline"
                            size="icon"
                            className="size-8 rounded-lg bg-danger-subtle hover:bg-danger/20 text-danger border-danger/30 transition-colors"
                            title="Eliminar Gimnasio"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Section>
  );
}
