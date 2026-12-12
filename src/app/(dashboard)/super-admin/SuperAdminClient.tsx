"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Building2, Layers, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";
import {
  deleteOrganizationAction,
  toggleOrganizationStatusAction,
  updateOrganizationPlanTierAction,
} from "@/lib/actions/organization-actions";
import { SAAS_TIER_LIMITS, type SaasPlanTier } from "@/lib/saas-plans";
import { LivePulse, NumberTicker, PageHeader, StatCard } from "@/components/app";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { CreateOrganizationDialog } from "./components/CreateOrganizationDialog";
import { EditOrganizationDialog } from "./components/EditOrganizationDialog";
import { OrganizationsDirectory } from "./components/OrganizationsDirectory";
import { SaasPlansTab } from "./components/SaasPlansTab";
import type { SuperAdminOrganization, SuperAdminStats } from "./components/types";

export function SuperAdminClient({
  initialStats,
  initialOrganizations,
}: {
  initialStats: SuperAdminStats;
  initialOrganizations: SuperAdminOrganization[];
}) {
  const router = useRouter();
  const [stats, setStats] = useState<SuperAdminStats>(initialStats);
  const [organizations, setOrganizations] =
    useState<SuperAdminOrganization[]>(initialOrganizations);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"directory" | "plans">("directory");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [defaultPlanTier, setDefaultPlanTier] = useState<SaasPlanTier>("PRO");
  const [editingOrg, setEditingOrg] = useState<SuperAdminOrganization | null>(null);
  const [deletingOrg, setDeletingOrg] = useState<SuperAdminOrganization | null>(null);
  const [submittingDelete, setSubmittingDelete] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [updatingPlanId, setUpdatingPlanId] = useState<string | null>(null);

  useEffect(() => {
    setStats(initialStats);
    setOrganizations(initialOrganizations);
  }, [initialStats, initialOrganizations]);

  const handleOpenCreateWithTier = (tier: SaasPlanTier) => {
    setDefaultPlanTier(tier);
    setIsCreateOpen(true);
  };

  const handleDeleteOrg = async () => {
    if (!deletingOrg) return;
    setSubmittingDelete(true);
    const res = await deleteOrganizationAction(deletingOrg.id);
    setSubmittingDelete(false);

    if (res.success) {
      toast.success(res.message);
      setOrganizations((prev) => prev.filter((o) => o.id !== deletingOrg.id));
      setStats((prev) => ({
        ...prev,
        totalOrganizations: prev.totalOrganizations - 1,
        activeOrganizations: deletingOrg.isActive
          ? prev.activeOrganizations - 1
          : prev.activeOrganizations,
      }));
      setDeletingOrg(null);
      router.refresh();
    } else {
      toast.error(res.error || "Error al eliminar gimnasio");
    }
  };

  const handleToggleStatus = async (orgId: string, currentStatus: boolean) => {
    setTogglingId(orgId);
    const res = await toggleOrganizationStatusAction(orgId);
    setTogglingId(null);

    if (res.success) {
      toast.success(res.message);
      setOrganizations((prev) =>
        prev.map((o) => (o.id === orgId ? { ...o, isActive: !currentStatus } : o))
      );
      setStats((prev) => ({
        ...prev,
        activeOrganizations: currentStatus
          ? prev.activeOrganizations - 1
          : prev.activeOrganizations + 1,
      }));
      router.refresh();
    } else {
      toast.error(res.error || "Error al actualizar estado");
    }
  };

  const handleChangePlanTier = async (orgId: string, newTier: SaasPlanTier) => {
    setUpdatingPlanId(orgId);
    const res = await updateOrganizationPlanTierAction(orgId, newTier);
    setUpdatingPlanId(null);

    if (res.success) {
      toast.success(res.message);
      setOrganizations((prev) =>
        prev.map((o) =>
          o.id === orgId
            ? {
                ...o,
                planTier: newTier,
                monthlyPrice: SAAS_TIER_LIMITS[newTier].monthlyPrice,
              }
            : o
        )
      );
      router.refresh();
    } else {
      toast.error(res.error || "Error al actualizar plan SaaS");
    }
  };

  const filteredOrgs = organizations.filter(
    (o) =>
      o.name.toLowerCase().includes(search.toLowerCase()) ||
      o.slug.toLowerCase().includes(search.toLowerCase()) ||
      o.users?.[0]?.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Control Global SaaS"
        title="Panel de Administrador General"
        description="Gestión centralizada de gimnasios clientes, CRUD completo de tenants, planes de suscripción y métricas de expansión."
        badge={
          <span className="inline-flex items-center rounded-full border border-border bg-surface-2 px-3 py-1 ring-highlight">
            <LivePulse tone="primary" label="Torre SaaS Activa" />
          </span>
        }
        actions={
          <CreateOrganizationDialog
            open={isCreateOpen}
            onOpenChange={(open) => {
              if (!open) setDefaultPlanTier("PRO");
              setIsCreateOpen(open);
            }}
            defaultPlanTier={defaultPlanTier}
            onCreated={() => router.refresh()}
          />
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 stagger">
        <StatCard
          className="xl:col-span-4"
          hero
          label="MRR Estimado (Mensual)"
          value={
            <NumberTicker
              value={stats.estimatedMRR}
              decimals={2}
              format={(n) => `S/ ${n.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`}
            />
          }
          delta="SaaS Activo"
          deltaTone="success"
          hint="Suma mensual de suscripciones"
          icon={Banknote}
        />
        <StatCard
          className="xl:col-span-3"
          label="Gimnasios Totales"
          value={<NumberTicker value={stats.totalOrganizations} />}
          delta={`${stats.activeOrganizations} activas`}
          deltaTone="success"
          hint="Tenants registrados"
          icon={Building2}
        />
        <StatCard
          className="xl:col-span-3"
          label="Facturación Procesada"
          value={
            <NumberTicker
              value={stats.totalRevenue}
              decimals={2}
              format={(n) => `S/ ${n.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`}
            />
          }
          hint="Procesado por pasarelas"
          icon={TrendingUp}
        />
        <StatCard
          className="xl:col-span-2"
          label="Socios en Red"
          value={<NumberTicker value={stats.totalMembers} />}
          hint="Atletas activos"
          deltaTone="info"
          icon={Users}
        />
      </div>

      {/* Main Content Tabs */}
      <div className="space-y-5">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-surface-2 border border-border">
          <button
            type="button"
            onClick={() => setActiveTab("directory")}
            className={`px-4 py-2 rounded-lg font-medium text-xs transition-all flex items-center gap-2 ${
              activeTab === "directory"
                ? "bg-card text-foreground shadow-1 ring-highlight"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building2 className="size-4" />
            Directorio de Gimnasios ({filteredOrgs.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("plans")}
            className={`px-4 py-2 rounded-lg font-medium text-xs transition-all flex items-center gap-2 ${
              activeTab === "plans"
                ? "bg-card text-foreground shadow-1 ring-highlight"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Layers className="size-4" />
            Planes SaaS & Tiers de Suscripción
          </button>
        </div>

        {activeTab === "directory" ? (
          <OrganizationsDirectory
            organizations={filteredOrgs}
            search={search}
            onSearchChange={setSearch}
            updatingPlanId={updatingPlanId}
            togglingId={togglingId}
            onChangePlanTier={handleChangePlanTier}
            onEdit={setEditingOrg}
            onToggleStatus={handleToggleStatus}
            onRequestDelete={setDeletingOrg}
          />
        ) : (
          <SaasPlansTab onSelectPlanForCreate={handleOpenCreateWithTier} />
        )}
      </div>

      <EditOrganizationDialog
        organization={editingOrg}
        onClose={() => setEditingOrg(null)}
        onUpdated={(updated) => {
          setOrganizations((prev) =>
            prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o))
          );
          router.refresh();
        }}
      />

      <ConfirmDialog
        isOpen={!!deletingOrg}
        onOpenChange={(open) => !open && setDeletingOrg(null)}
        onConfirm={handleDeleteOrg}
        title={`¿Eliminar ${deletingOrg?.name}?`}
        description="Esta acción eliminará de forma permanente el gimnasio cliente y todos sus datos vinculados. Esta acción no se puede deshacer."
        confirmText="Sí, Eliminar Gimnasio"
        cancelText="Cancelar"
        variant="danger"
        isLoading={submittingDelete}
      />
    </div>
  );
}
