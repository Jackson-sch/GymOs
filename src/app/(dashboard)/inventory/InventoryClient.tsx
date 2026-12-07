"use client";

import React, { useState, useMemo } from "react";
import {
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit,
  Dumbbell,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { EquipmentStatus } from "@prisma/client";
import { EquipmentForm } from "@/components/shared/forms/EquipmentForm";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  deleteEquipmentAction,
  recordMaintenanceLogAction,
} from "@/lib/actions/inventory-actions";
import { MaintenanceSchedule } from "@/components/shared/MaintenanceSchedule";
import { PaginationBar } from "@/components/shared/PaginationBar";
import { useQueryState, parseAsInteger } from "nuqs";
import Image from "next/image";
import { formatDate } from "@/lib/formats";
import { InventoryTabBar } from "./components/InventoryTabBar";
import { InventoryControlBar } from "./components/InventoryControlBar";
import { InventoryItemCard } from "./components/InventoryItemCard";
import { PageHeader, StatCard, StatusBadge, Section, EmptyState } from "@/components/app";

const getStatusInfo = (status: EquipmentStatus) => {
  switch (status) {
    case "OPERATIONAL":
      return {
        label: "Operativo",
        color: "text-success",
        bg: "bg-success-subtle border-success/30",
        icon: CheckCircle2,
      };
    case "MAINTENANCE":
      return {
        label: "En Mantenimiento",
        color: "text-warning",
        bg: "bg-warning-subtle border-warning/30",
        icon: Clock,
      };
    case "OUT_OF_SERVICE":
      return {
        label: "Fuera de Servicio",
        color: "text-danger",
        bg: "bg-danger-subtle border-danger/30",
        icon: AlertTriangle,
      };
    default:
      return {
        label: "Desconocido",
        color: "text-muted-foreground",
        bg: "bg-surface-2 border-border",
        icon: Clock,
      };
  }
};

interface InventoryKpis {
  total: number;
  operational: number;
  maintenance: number;
  outOfService: number;
}

export function InventoryClient({
  data,
  kpis,
  alerts = [],
}: {
  data: any[];
  kpis?: InventoryKpis;
  alerts?: any[];
}) {
  const [activeTab, setActiveTab] = useState<"EQUIPMENT" | "SCHEDULE" | "ALERTS">("EQUIPMENT");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Pagination State
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1));
  const [pageSize, setPageSize] = useQueryState("pageSize", parseAsInteger.withDefault(12));

  // Dialogs
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const now = useMemo(() => new Date(), []);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [servicingItem, setServicingItem] = useState<any>(null);
  const [isServicingLoading, setIsServicingLoading] = useState(false);

  // Extract unique categories dynamically
  const categories = useMemo(() => {
    const set = new Set<string>();
    data.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [data]);

  // Filtered equipment dataset
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const query = search.toLowerCase();
      const matchesSearch =
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.serialNumber?.toLowerCase().includes(query);
      const matchesStatus = statusFilter === "ALL" || item.status === statusFilter;
      const matchesCategory = categoryFilter === "ALL" || item.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [data, search, statusFilter, categoryFilter]);

  // Paginated dataset
  const totalPages = Math.ceil(filteredData.length / (pageSize || 12));
  const paginatedData = useMemo(() => {
    const p = page || 1;
    const s = pageSize || 12;
    return filteredData.slice((p - 1) * s, p * s);
  }, [filteredData, page, pageSize]);

  // Overdue maintenance items
  const overdueItems = useMemo(() => {
    return data.filter((item) => {
      const isOverdue = item.nextMaintenance && new Date(item.nextMaintenance) < new Date();
      return isOverdue || item.status === "MAINTENANCE" || item.status === "OUT_OF_SERVICE";
    });
  }, [data]);

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    setIsDeleteLoading(true);
    try {
      const res = await deleteEquipmentAction(deletingId);
      if (res.success) {
        toast.success("Equipo eliminado del inventario");
        setDeletingId(null);
      } else {
        toast.error(res.error);
      }
    } catch {
      toast.error("Error al eliminar el equipo");
    } finally {
      setIsDeleteLoading(false);
    }
  };

  const handleQuickService = async (item: any) => {
    setIsServicingLoading(true);
    try {
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + 90);

      const res = await recordMaintenanceLogAction({
        equipmentId: item.id,
        type: "PREVENTIVE",
        description: "Mantenimiento preventivo registrado desde inventario",
        nextScheduledAt: nextDate.toISOString(),
        newStatus: "OPERATIONAL",
      });

      if (res.success) {
        toast.success(`Mantenimiento registrado para ${item.name}`);
        setServicingItem(null);
      } else {
        toast.error(res.error || "Error al actualizar servicio");
      }
    } catch {
      toast.error("Error de comunicación con el servidor");
    } finally {
      setIsServicingLoading(false);
    }
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Activos y Equipos"
        title="Inventario"
        description="Supervisa el estado técnico del equipamiento, mantenimientos preventivos e incidencias."
        badge={
          <Badge variant="neutral" className="font-mono tabular-nums">
            {data.length} equipos
          </Badge>
        }
      />

      {alerts.length > 0 && (
        <div className="p-5 rounded-xl border border-danger/30 bg-danger-subtle space-y-4">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-lg bg-card border border-danger/30 flex items-center justify-center shrink-0">
              <AlertTriangle className="size-4 text-danger" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-danger">
                Alertas de Mantenimiento Crítico
              </h2>
              <p className="text-xs text-muted-foreground">
                Atención técnica inmediata requerida
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {alerts.map((item: any) => (
              <div
                key={item.id}
                className="bg-card p-3.5 rounded-lg border border-danger/20 space-y-2"
              >
                <div className="flex justify-between items-start gap-2">
                  <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                  <Badge variant="destructive" className="shrink-0">
                    {item.status === "MAINTENANCE" ? "En Rep." : "Vencido"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center text-xs text-muted-foreground">
                  <span>{item.category}</span>
                  <span className="font-mono">{item.serialNumber || "S/D"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {kpis && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Equipos" value={kpis.total} icon={Dumbbell} />
          <StatCard label="Operativos" value={kpis.operational} icon={CheckCircle2} />
          <StatCard label="Mantenimiento" value={kpis.maintenance} icon={Clock} />
          <StatCard label="Fuera de Servicio" value={kpis.outOfService} icon={AlertTriangle} />
        </div>
      )}

      <InventoryTabBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        totalItems={data.length}
        overdueCount={overdueItems.length}
        onCreateClick={() => setIsCreateOpen(true)}
      />

      {/* TAB 1: EQUIPMENT CATALOG */}
      {activeTab === "EQUIPMENT" && (
        <div className="space-y-5">
          <InventoryControlBar
            search={search}
            onSearchChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            statusFilter={statusFilter}
            onStatusFilterChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />

          {/* Dynamic Category Pills */}
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter("ALL");
                  setPage(1);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors shrink-0 cursor-pointer",
                  categoryFilter === "ALL"
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-card text-muted-foreground border-border hover:bg-surface-2 hover:text-foreground",
                )}
              >
                Todas las Categorías
              </button>
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => {
                    setCategoryFilter(cat);
                    setPage(1);
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors shrink-0 cursor-pointer",
                    categoryFilter === cat
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-card text-muted-foreground border-border hover:bg-surface-2 hover:text-foreground",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* GRID VIEW */}
          {viewMode === "grid" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {paginatedData.map((item) => {
                const status = getStatusInfo(item.status);
                const isOverdue = item.nextMaintenance && new Date(item.nextMaintenance) < now;

                return (
                  <InventoryItemCard
                    key={item.id}
                    item={item}
                    status={status}
                    isOverdue={!!isOverdue}
                    onEdit={setEditingItem}
                    onService={setServicingItem}
                    onDelete={setDeletingId}
                  />
                );
              })}
            </div>
          )}

          {/* LIST VIEW */}
          {viewMode === "list" && (
            <Section noPadding>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-surface">
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="text-muted-foreground font-medium text-xs py-3">
                        Equipo
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium text-xs py-3">
                        Categoría
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium text-xs py-3">
                        N° Serie
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium text-xs py-3">
                        Estado
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium text-xs py-3">
                        Último Mant.
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium text-xs py-3">
                        Próximo Mant.
                      </TableHead>
                      <TableHead className="text-muted-foreground font-medium text-xs py-3 text-right">
                        Acciones
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedData.map((item) => {
                      const isOverdue = item.nextMaintenance && new Date(item.nextMaintenance) < now;

                      return (
                        <TableRow
                          key={item.id}
                          className="border-border hover:bg-surface/80 transition-colors"
                        >
                          <TableCell className="py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="size-9 rounded-lg bg-surface border border-border flex items-center justify-center text-primary shrink-0 overflow-hidden">
                                {item.photo ? (
                                  <Image
                                    src={item.photo}
                                    alt={item.name}
                                    width={36}
                                    height={36}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Dumbbell className="size-4" />
                                )}
                              </div>
                              <p className="text-sm font-medium text-foreground">{item.name}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {item.category}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {item.serialNumber || "N/A"}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={item.status} />
                          </TableCell>
                          <TableCell className="text-xs font-mono tabular-nums text-muted-foreground">
                            {item.lastMaintenance
                              ? formatDate(item.lastMaintenance)
                              : "Pendiente"}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "text-xs font-mono tabular-nums font-medium",
                              isOverdue ? "text-danger" : "text-muted-foreground",
                            )}
                          >
                            {item.nextMaintenance
                              ? formatDate(item.nextMaintenance)
                              : "No programado"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => setEditingItem(item)}
                                className="size-8"
                                aria-label="Editar equipo"
                              >
                                <Edit className="size-3.5" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setServicingItem(item)}
                                className="h-8 px-2.5 text-xs text-primary gap-1"
                              >
                                <Wrench className="size-3.5" /> Servir
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </Section>
          )}

          {filteredData.length === 0 && (
            <EmptyState
              icon={Dumbbell}
              title="No se encontraron equipos"
              description="Prueba ajustando los filtros de búsqueda o registra un nuevo equipo de gimnasio."
            />
          )}

          <PaginationBar
            currentPage={page || 1}
            totalPages={totalPages}
            pageSize={pageSize || 12}
            totalItems={filteredData.length}
            onPageChange={(p: number) => setPage(p)}
            onPageSizeChange={(s: number) => setPageSize(s)}
            pageSizeOptions={[8, 12, 24, 48]}
            itemLabel="equipos"
          />
        </div>
      )}

      {/* TAB 2: SCHEDULE */}
      {activeTab === "SCHEDULE" && (
        <Section
          title="Cronograma de Mantenimientos Preventivos"
          description="Supervisión de la frecuencia técnica de revisiones para mantener la flota operativa."
        >
          <MaintenanceSchedule data={data} />
        </Section>
      )}

      {/* TAB 3: ALERTS & INCIDENTS */}
      {activeTab === "ALERTS" && (
        <div className="space-y-5">
          <div className="p-5 rounded-xl border border-danger/30 bg-danger-subtle space-y-1">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="size-5 text-danger" />
              <h3 className="text-base font-semibold text-danger">Atención Técnica Requerida</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Equipos marcados fuera de servicio o con revisiones vencidas que requieren
              intervención urgente.
            </p>
          </div>

          <Section noPadding>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-surface">
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-muted-foreground font-medium text-xs py-3">
                      Equipo
                    </TableHead>
                    <TableHead className="text-muted-foreground font-medium text-xs py-3">
                      Categoría
                    </TableHead>
                    <TableHead className="text-muted-foreground font-medium text-xs py-3">
                      Estado Actual
                    </TableHead>
                    <TableHead className="text-muted-foreground font-medium text-xs py-3">
                      Fecha Programada
                    </TableHead>
                    <TableHead className="text-muted-foreground font-medium text-xs py-3 text-right">
                      Acción Urgente
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overdueItems.map((item) => (
                    <TableRow
                      key={item.id}
                      className="border-border hover:bg-surface/80 transition-colors"
                    >
                      <TableCell className="py-3.5 font-medium text-foreground">
                        {item.name}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {item.category}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={item.status} />
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-xs text-danger font-medium">
                        {item.nextMaintenance ? formatDate(item.nextMaintenance) : "Vencido"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          onClick={() => setServicingItem(item)}
                          className="h-8 gap-1.5"
                        >
                          <Wrench className="size-3.5" /> Marcar Reparado
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {overdueItems.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-28 text-center text-success text-xs font-medium"
                      >
                        No hay equipos con alertas de mantenimiento vencidas.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Section>
        </div>
      )}

      {/* Equipment Create Modal */}
      {isCreateOpen && (
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="bg-popover border-border sm:max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Registrar Nuevo Equipo
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Añade una nueva máquina o accesorio al inventario del gimnasio.
              </DialogDescription>
            </DialogHeader>
            <EquipmentForm onSuccess={() => setIsCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      )}

      {/* Equipment Edit Modal */}
      {editingItem && (
        <Dialog open={!!editingItem} onOpenChange={() => setEditingItem(null)}>
          <DialogContent className="bg-popover border-border sm:max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Editar Equipo
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Actualiza los datos de {editingItem.name}.
              </DialogDescription>
            </DialogHeader>
            <EquipmentForm initialData={editingItem} onSuccess={() => setEditingItem(null)} />
          </DialogContent>
        </Dialog>
      )}

      {/* Confirm Quick Service Modal */}
      {servicingItem && (
        <ConfirmDialog
          isOpen={!!servicingItem}
          onOpenChange={(v) => !v && setServicingItem(null)}
          onConfirm={() => handleQuickService(servicingItem)}
          title="Registrar Mantenimiento Realizado"
          description={`¿Confirmar que se ha completado el mantenimiento técnico de ${servicingItem.name}? Esto actualizará la fecha de última revisión a hoy y marcará el estado como Operativo.`}
          confirmText="Confirmar Servicio"
          cancelText="Cancelar"
          variant="primary"
          isLoading={isServicingLoading}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onOpenChange={(v) => !v && setDeletingId(null)}
        onConfirm={handleDeleteConfirm}
        title="Eliminar Equipo"
        description="¿Estás seguro de que deseas eliminar este equipo del inventario? Esta acción no se puede deshacer."
        confirmText="Eliminar Equipo"
        cancelText="Cancelar"
        variant="danger"
        isLoading={isDeleteLoading}
      />
    </div>
  );
}
