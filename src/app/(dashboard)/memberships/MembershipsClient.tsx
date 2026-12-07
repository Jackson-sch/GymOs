"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Plus,
  Award,
  TrendingUp,
  RefreshCw,
  Percent,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PlanForm } from "@/components/shared/forms/PlanForm";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { deletePlanAction, getPlanMembersAction } from "@/lib/actions/plans-actions";
import { MembershipPlanCard } from "./components/MembershipPlanCard";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/formats";
import { cn } from "@/lib/utils";
import { PageHeader, StatCard, FilterBar, EmptyState, StatusBadge } from "@/components/app";

interface MembershipsStats {
  bestSeller: string;
  projectedIncome: number;
  renewalRate: number;
  conversionRate: number;
}

export function MembershipsClient({
  data,
  stats,
}: {
  data: any[];
  stats?: MembershipsStats;
}) {
  const router = useRouter();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [membersPlan, setMembersPlan] = useState<any>(null);
  const [planMembers, setPlanMembers] = useState<any[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    setIsDeleteLoading(true);
    try {
      const result = await deletePlanAction(deletingId);
      if (result.success) {
        toast.success("Plan eliminado con éxito");
        setDeletingId(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error al intentar eliminar el plan");
    } finally {
      setIsDeleteLoading(false);
    }
  };

  const handleViewMembers = async (plan: any) => {
    setMembersPlan(plan);
    setPlanMembers([]);
    setLoadingMembers(true);
    const result = await getPlanMembersAction(plan.id);
    if (result.success) {
      setPlanMembers(result.data as any[]);
    } else {
      toast.error(result.error);
    }
    setLoadingMembers(false);
  };

  // Compute base monthly rate across plans to show relative discount %
  const baseMonthlyPrice = useMemo(() => {
    const monthPlans = data.filter(
      (p) => Number(p.durationDays) >= 28 && Number(p.durationDays) <= 31,
    );
    if (monthPlans.length > 0) {
      return Math.min(...monthPlans.map((p) => Number(p.price)));
    }
    return 150;
  }, [data]);

  // Filtered plans dataset
  const filteredPlans = useMemo(() => {
    return data.filter((plan) => {
      const query = search.trim().toLowerCase();
      const nameMatch = plan.name?.toLowerCase().includes(query);
      const descMatch = plan.description?.toLowerCase().includes(query);
      const catMatch = plan.category?.toLowerCase().includes(query);
      const matchesSearch = !query || nameMatch || descMatch || catMatch;

      let matchesCategory = true;
      if (categoryFilter === "CLASSES") matchesCategory = !!plan.allowedClasses;
      else if (categoryFilter === "GYM_ONLY") matchesCategory = !plan.allowedClasses;
      else if (categoryFilter === "LONG_TERM") matchesCategory = Number(plan.durationDays) >= 90;

      return matchesSearch && matchesCategory;
    });
  }, [data, search, categoryFilter]);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Catálogo de Planes"
        title="Planes de Membresía"
        description="Configura los planes de acceso, beneficios y tarifas vigentes del gimnasio."
        badge={
          <Badge variant="neutral" className="font-mono tabular-nums">
            {data.length} planes
          </Badge>
        }
        actions={
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="size-4" />
                <span>Nuevo Plan</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-popover border-border w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Definir Plan de Membresía
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Crea una nueva oferta comercial diferenciada para los socios.
                </DialogDescription>
              </DialogHeader>
              <PlanForm onSuccess={() => setIsCreateOpen(false)} />
            </DialogContent>
          </Dialog>
        }
      />

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Plan más Vendido" value={stats.bestSeller} icon={Award} />
          <StatCard
            label="Ingreso Proyectado"
            value={formatCurrency(stats.projectedIncome)}
            icon={TrendingUp}
            delta="Mensual"
            deltaTone="success"
          />
          <StatCard
            label="Tasa de Renovación"
            value={`${stats.renewalRate.toFixed(0)}%`}
            icon={RefreshCw}
          />
          <StatCard
            label="Conversión"
            value={`${stats.conversionRate.toFixed(1)}%`}
            icon={Percent}
          />
        </div>
      )}

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar plan por nombre o beneficios..."
        filters={
          <div className="flex flex-wrap items-center gap-1 bg-surface-2 p-1 rounded-lg border border-border">
            {[
              { id: "ALL", label: "Todos los Planes" },
              { id: "CLASSES", label: "Con Clases Grupales" },
              { id: "GYM_ONLY", label: "Solo Musculación" },
              { id: "LONG_TERM", label: "Larga Duración (90+ Días)" },
            ].map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setCategoryFilter(c.id)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                  categoryFilter === c.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-card",
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Plans Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
        {filteredPlans.length > 0 ? (
          filteredPlans.map((plan: any) => (
            <MembershipPlanCard
              key={plan.id}
              plan={plan}
              baseMonthlyPrice={baseMonthlyPrice}
              onEdit={setEditingPlan}
              onDelete={setDeletingId}
              onViewMembers={handleViewMembers}
            />
          ))
        ) : (
          <div className="col-span-full">
            <EmptyState
              icon={CreditCard}
              title="No hay planes coincidentes"
              description="Ajusta el término de búsqueda o selecciona otro filtro de categoría."
            />
          </div>
        )}
      </div>

      {/* Edit Plan Dialog */}
      {editingPlan && (
        <Dialog open={!!editingPlan} onOpenChange={() => setEditingPlan(null)}>
          <DialogContent className="bg-popover border-border w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Editar Plan de Membresía
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Ajusta las condiciones comerciales de {editingPlan?.name}.
              </DialogDescription>
            </DialogHeader>
            <PlanForm initialData={editingPlan} onSuccess={() => setEditingPlan(null)} />
          </DialogContent>
        </Dialog>
      )}

      {/* Active Members Modal for Selected Plan */}
      {membersPlan && (
        <Dialog open={!!membersPlan} onOpenChange={() => setMembersPlan(null)}>
          <DialogContent className="bg-popover border-border max-w-lg rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Socios en {membersPlan.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Listado de socios con membresía activa bajo este plan.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1 custom-scrollbar pt-2">
              {loadingMembers ? (
                <div className="py-8 text-center text-xs font-medium text-muted-foreground">
                  Cargando socios activos...
                </div>
              ) : planMembers.length === 0 ? (
                <div className="py-8 text-center text-xs font-medium text-muted-foreground">
                  No hay socios activos registrados en este plan actualmente.
                </div>
              ) : (
                planMembers.map((m: any) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center font-semibold text-xs text-primary shrink-0">
                        {m.fullName?.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{m.fullName}</p>
                        <p className="text-xs text-muted-foreground font-mono truncate">
                          {m.email || m.phone || "Sin contacto"}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status="ACTIVE" />
                  </div>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Plan Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDeleteConfirm}
        title="Eliminar Plan de Membresía"
        description="¿Estás seguro de eliminar este plan? Los socios con este plan activo mantendrán sus condiciones hasta su fecha de vencimiento."
        confirmText="Eliminar Plan"
        cancelText="Volver"
        variant="danger"
        isLoading={isDeleteLoading}
      />
    </div>
  );
}
