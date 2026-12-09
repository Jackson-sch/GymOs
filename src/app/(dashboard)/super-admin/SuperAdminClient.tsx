"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Users,
  ShieldCheck,
  TrendingUp,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Power,
  Loader2,
  Sparkles,
  Banknote,
  Mail,
  User,
  Lock,
  Globe,
  Award,
  Crown,
  Zap,
  Layers,
  Edit,
  Trash2,
  Phone,
  MapPin,
  Image as ImageIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  LivePulse,
  NumberTicker,
  PageHeader,
  StatCard,
  StatusBadge,
  Section,
  EmptyState,
} from "@/components/app";
import {
  createOrganizationAction,
  updateOrganizationDetailsAction,
  deleteOrganizationAction,
  toggleOrganizationStatusAction,
  updateOrganizationPlanTierAction
} from "@/lib/actions/organization-actions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Organization {
  id: string;
  name: string;
  slug: string;
  subdomain?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  logo?: string | null;
  isActive: boolean;
  planTier?: "STARTER" | "PRO" | "ENTERPRISE" | any;
  monthlyPrice?: any;
  maxMembers?: number;
  maxTrainers?: number;
  createdAt: string | Date;
  _count?: {
    members: number;
    users: number;
    plans: number;
    trainers: number;
  };
  users?: Array<{ email: string; name: string }>;
}

interface SuperAdminStats {
  totalOrganizations: number;
  activeOrganizations: number;
  totalMembers: number;
  totalUsers: number;
  totalRevenue: number;
  estimatedMRR: number;
}

const SAAS_PLANS = [
  {
    tier: "STARTER" as const,
    name: "Starter Gym",
    price: 49,
    icon: Zap,
    accentBorder: "border-info/30",
    iconBg: "bg-info-subtle text-info border-info/30",
    badgeColor: "bg-info-subtle text-info border-info/30",
    features: [
      "Hasta 150 Socios Activos",
      "Hasta 3 Entrenadores",
      "Check-in con Código QR",
      "Cobros manuales e historial",
      "Soporte Estándar por Email",
    ],
  },
  {
    tier: "PRO" as const,
    name: "Pro Performance",
    price: 99,
    isPopular: true,
    icon: Award,
    accentBorder: "border-primary/40",
    iconBg: "bg-primary/10 text-primary border-primary/30",
    badgeColor: "bg-primary/10 text-primary border-primary/30",
    features: [
      "Hasta 500 Socios Activos",
      "Hasta 10 Entrenadores",
      "Integración WhatsApp Cloud API",
      "Pasarela Culqi y Mercado Pago",
      "Reportes Avanzados e Inventario",
      "Soporte Prioritario 24/7",
    ],
  },
  {
    tier: "ENTERPRISE" as const,
    name: "Enterprise Multi-Branch",
    price: 199,
    icon: Crown,
    accentBorder: "border-border",
    iconBg: "bg-surface-2 text-primary border-border",
    badgeColor: "bg-surface-2 text-foreground border-border",
    features: [
      "Socios Ilimitados",
      "Entrenadores Ilimitados",
      "Infraestructura BYOK Cifrada",
      "Soporte Multi-Sede & Dominio Custom",
      "Registro de Auditoría Dedicado",
      "Ejecutivo de Cuenta Asignado",
    ],
  },
];

export function SuperAdminClient({
  initialStats,
  initialOrganizations
}: {
  initialStats: SuperAdminStats;
  initialOrganizations: Organization[];
}) {
  const router = useRouter();
  const [stats, setStats] = useState<SuperAdminStats>(initialStats);
  const [organizations, setOrganizations] = useState<Organization[]>(initialOrganizations);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"directory" | "plans">("directory");

  // Create Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    slug: "",
    subdomain: "",
    email: "",
    phone: "",
    address: "",
    logo: "",
    planTier: "PRO" as "STARTER" | "PRO" | "ENTERPRISE",
    adminName: "",
    adminEmail: "",
    adminPassword: "",
  });

  // Edit Modal State
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    id: "",
    name: "",
    slug: "",
    subdomain: "",
    email: "",
    phone: "",
    address: "",
    logo: "",
    planTier: "PRO" as "STARTER" | "PRO" | "ENTERPRISE",
  });

  // Delete State
  const [deletingOrg, setDeletingOrg] = useState<Organization | null>(null);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [updatingPlanId, setUpdatingPlanId] = useState<string | null>(null);

  // Auto-generate slug from name during creation
  const handleCreateNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-");
    setCreateForm((prev) => ({ ...prev, name, slug, subdomain: slug }));
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name || !createForm.slug || !createForm.adminEmail || !createForm.adminName) {
      toast.error("Por favor complete los campos obligatorios");
      return;
    }

    setSubmittingCreate(true);
    const res = await createOrganizationAction(createForm);
    setSubmittingCreate(false);

    if (res.success && res.data) {
      toast.success(res.message);
      if (res.data.initialPassword && res.data.initialPassword !== "*****") {
        toast.info(`Contraseña temporal generada para el Admin: ${res.data.initialPassword}`, {
          duration: 10000,
        });
      }

      setIsCreateOpen(false);
      setCreateForm({
        name: "",
        slug: "",
        subdomain: "",
        email: "",
        phone: "",
        address: "",
        logo: "",
        planTier: "PRO",
        adminName: "",
        adminEmail: "",
        adminPassword: "",
      });

      router.refresh();
    } else {
      toast.error(res.error || "Error al registrar la organización");
    }
  };

  const openEditModal = (org: Organization) => {
    setEditingOrg(org);
    setEditForm({
      id: org.id,
      name: org.name,
      slug: org.slug,
      subdomain: org.subdomain || org.slug,
      email: org.email || "",
      phone: org.phone || "",
      address: org.address || "",
      logo: org.logo || "",
      planTier: org.planTier || "PRO",
    });
  };

  const handleUpdateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.name || !editForm.slug) {
      toast.error("Nombre y Slug son requeridos");
      return;
    }

    setSubmittingEdit(true);
    const res = await updateOrganizationDetailsAction(editForm);
    setSubmittingEdit(false);

    if (res.success && res.data) {
      toast.success(res.message);
      setOrganizations((prev) =>
        prev.map((o) => (o.id === editForm.id ? { ...o, ...res.data } : o))
      );
      setEditingOrg(null);
    } else {
      toast.error(res.error || "Error al actualizar gimnasio");
    }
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
    } else {
      toast.error(res.error || "Error al actualizar estado");
    }
  };

  const handleChangePlanTier = async (
    orgId: string,
    newTier: "STARTER" | "PRO" | "ENTERPRISE"
  ) => {
    setUpdatingPlanId(orgId);
    const res = await updateOrganizationPlanTierAction(orgId, newTier);
    setUpdatingPlanId(null);

    if (res.success) {
      toast.success(res.message);
      setOrganizations((prev) =>
        prev.map((o) => (o.id === orgId ? { ...o, planTier: newTier } : o))
      );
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
      {/* Header Banner */}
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
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="size-4" />
                Registrar Nuevo Gimnasio
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl bg-popover border-border text-foreground rounded-2xl">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold tracking-tight">
                  Onboarding de Nuevo Gimnasio Client
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Crea un nuevo Tenant en la plataforma y asigna su Plan SaaS inicial.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleCreateOrg} className="space-y-5 pt-2">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Nombre del Gimnasio *
                    </Label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        value={createForm.name}
                        onChange={handleCreateNameChange}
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
                          value={createForm.slug}
                          onChange={(e) =>
                            setCreateForm((p) => ({ ...p, slug: e.target.value }))
                          }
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
                        value={createForm.planTier}
                        onValueChange={(val) =>
                          setCreateForm((p) => ({
                            ...p,
                            planTier: val as any,
                          }))
                        }
                      >
                        <SelectTrigger className="w-full bg-background border-border h-10 rounded-lg text-xs font-medium">
                          <SelectValue placeholder="Seleccionar plan..." />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-border text-foreground rounded-lg">
                          <SelectItem value="STARTER">Starter (S/ 49/mes - Hasta 150 socios)</SelectItem>
                          <SelectItem value="PRO">Pro Performance (S/ 99/mes - Hasta 500 socios)</SelectItem>
                          <SelectItem value="ENTERPRISE">Enterprise Multi-Branch (S/ 199/mes - Ilimitado)</SelectItem>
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
                          value={createForm.adminName}
                          onChange={(e) =>
                            setCreateForm((p) => ({ ...p, adminName: e.target.value }))
                          }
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
                            value={createForm.adminEmail}
                            onChange={(e) =>
                              setCreateForm((p) => ({ ...p, adminEmail: e.target.value }))
                            }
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
                            value={createForm.adminPassword}
                            onChange={(e) =>
                              setCreateForm((p) => ({ ...p, adminPassword: e.target.value }))
                            }
                            placeholder="Auto-generada si se omite"
                            className="pl-10 bg-background border-border h-10 rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-4 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCreateOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={submittingCreate}
                  >
                    {submittingCreate ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      "Crear Gimnasio & Administrador"
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 stagger">
        <StatCard
          hero
          className="md:col-span-2 xl:col-span-4"
          label="Ingreso Recurrente (MRR)"
          value={
            <NumberTicker
              value={stats.estimatedMRR}
              decimals={2}
              format={(n) =>
                `S/ ${n.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`
              }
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
              format={(n) =>
                `S/ ${n.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`
              }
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
            className={`px-4 py-2 rounded-lg font-medium text-xs transition-colors flex items-center gap-2 ${
              activeTab === "plans"
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Layers className="size-4" />
            Planes SaaS & Tiers de Suscripción
          </button>
        </div>

        {activeTab === "directory" ? (
          <Section
            title="Gimnasios Clientes Registrados"
            description="Gestión completa (Crear, Editar, Activar/Suspender, Eliminar)"
            action={
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar gimnasio o admin..."
                  className="pl-10 bg-background border-border h-9 rounded-lg text-xs"
                />
              </div>
            }
          >
            {filteredOrgs.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No se encontraron gimnasios registrados"
                description="Ajusta el filtro de búsqueda o registra un nuevo gimnasio cliente."
              />
            ) : (
              <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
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
                    {filteredOrgs.map((org) => {
                      const adminEmail = org.users?.[0]?.email || "Sin asignar";
                      const adminName = org.users?.[0]?.name || "Admin";
                      const currentTier = org.planTier || "PRO";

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
                              onValueChange={(val) =>
                                handleChangePlanTier(org.id, val as any)
                              }
                            >
                              <SelectTrigger className="h-8 w-36 bg-background border-border text-xs font-medium rounded-lg mx-auto">
                                <SelectValue placeholder="Plan..." />
                              </SelectTrigger>
                              <SelectContent className="bg-popover border-border text-foreground rounded-lg">
                                <SelectItem value="STARTER">Starter (S/ 49/mes)</SelectItem>
                                <SelectItem value="PRO">Pro (S/ 99/mes)</SelectItem>
                                <SelectItem value="ENTERPRISE">Enterprise (S/ 199/mes)</SelectItem>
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
                              {/* Edit Button */}
                              <Button
                                onClick={() => openEditModal(org)}
                                variant="outline"
                                size="icon"
                                className="size-8 rounded-lg hover:bg-primary/10 hover:text-primary"
                                title="Editar Datos del Gimnasio"
                              >
                                <Edit className="size-3.5" />
                              </Button>

                              {/* Toggle Status Button */}
                              <Button
                                onClick={() => handleToggleStatus(org.id, org.isActive)}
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

                              {/* Delete Button */}
                              <Button
                                onClick={() => setDeletingOrg(org)}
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
            )}
          </Section>
        ) : (
          /* SaaS Plan Tiers Showcase */
          <Section
            title="Planes SaaS & Paquetes de Suscripción"
            description="Definición de límites, características y tarifas de los gimnasios en GymOS"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              {SAAS_PLANS.map((plan) => {
                const Icon = plan.icon;
                return (
                  <div
                    key={plan.tier}
                    className={`p-6 rounded-xl bg-surface border ${plan.accentBorder} space-y-5 flex flex-col justify-between relative`}
                  >
                    {plan.isPopular && (
                      <Badge className="absolute -top-2.5 right-4 text-xs font-semibold">
                        Más Vendido
                      </Badge>
                    )}

                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className={`size-10 rounded-lg border flex items-center justify-center ${plan.iconBg}`}>
                          <Icon className="size-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-semibold tracking-tight text-foreground">
                            {plan.name}
                          </h3>
                          <Badge
                            variant="outline"
                            className={`text-xs font-medium mt-0.5 ${plan.badgeColor}`}
                          >
                            Tier {plan.tier}
                          </Badge>
                        </div>
                      </div>

                      <div className="pt-1">
                        <span className="text-3xl font-semibold font-mono tabular-nums text-foreground">
                          S/ {plan.price}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {" "}
                          / mes por gimnasio
                        </span>
                      </div>

                      <ul className="space-y-2.5 pt-4 border-t border-border">
                        {plan.features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-center gap-2.5 text-xs text-foreground/90"
                          >
                            <CheckCircle2 className="size-4 text-success shrink-0" />
                            {feat}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-border">
                      <Button
                        onClick={() => setIsCreateOpen(true)}
                        variant="outline"
                        size="sm"
                        className="w-full"
                      >
                        Asignar a Nuevo Gimnasio
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>
        )}
      </div>

      {/* Edit Organization Modal */}
      {editingOrg && (
        <Dialog open={!!editingOrg} onOpenChange={() => setEditingOrg(null)}>
          <DialogContent className="max-w-xl bg-popover border-border text-foreground rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold tracking-tight">
                Editar Datos del Gimnasio
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Actualiza los datos del cliente, slug, subdominio o plan contratado.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleUpdateOrg} className="space-y-5 pt-2">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Nombre del Gimnasio *
                  </Label>
                  <Input
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, name: e.target.value }))
                    }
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
                      value={editForm.slug}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, slug: e.target.value }))
                      }
                      className="bg-background border-border h-10 rounded-lg font-mono text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Subdominio
                    </Label>
                    <Input
                      value={editForm.subdomain}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, subdomain: e.target.value }))
                      }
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
                      value={editForm.email}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, email: e.target.value }))
                      }
                      className="bg-background border-border h-10 rounded-lg text-xs"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Teléfono
                    </Label>
                    <Input
                      value={editForm.phone}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, phone: e.target.value }))
                      }
                      className="bg-background border-border h-10 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Plan SaaS Contratado
                  </Label>
                  <Select
                    value={editForm.planTier}
                    onValueChange={(val) =>
                      setEditForm((p) => ({
                        ...p,
                        planTier: val as any,
                      }))
                    }
                  >
                    <SelectTrigger className="w-full bg-background border-border h-10 rounded-lg text-xs font-medium">
                      <SelectValue placeholder="Seleccionar plan..." />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border text-foreground rounded-lg">
                      <SelectItem value="STARTER">Starter (S/ 49/mes)</SelectItem>
                      <SelectItem value="PRO">Pro Performance (S/ 99/mes)</SelectItem>
                      <SelectItem value="ENTERPRISE">Enterprise Multi-Branch (S/ 199/mes)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingOrg(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingEdit}
                >
                  {submittingEdit ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    "Guardar Cambios"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Confirm Delete Dialog */}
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
