"use client";

import React, { useState, useMemo } from "react";
import { DataTable } from "@/components/shared/DataTable";
import { PaginationBar } from "@/components/shared/PaginationBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  LayoutGrid,
  List,
  Award,
  Phone,
  Mail,
  ExternalLink,
  Users,
  Calendar,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TrainerForm } from "@/components/shared/forms/TrainerForm";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getColumns } from "./columns";
import { useQueryState, parseAsInteger } from "nuqs";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/formats";
import { PageHeader, StatCard, FilterBar, StatusBadge, EmptyState } from "@/components/app";

interface TrainersStats {
  totalStaff: number;
  classesToday: number;
  specialtiesCount: number;
}

export function TrainersClient({
  data,
  stats,
}: {
  data: any[];
  stats?: TrainersStats;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Pagination state
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1));
  const [pageSize, setPageSize] = useQueryState("pageSize", parseAsInteger.withDefault(12));

  // Dialogs
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState<any>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  // Extract unique specialties
  const specialties = useMemo(() => {
    const set = new Set<string>();
    data.forEach((trainer) => {
      (trainer.specialties || []).forEach((spec: string) => {
        if (spec) set.add(spec);
      });
    });
    return Array.from(set);
  }, [data]);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return data.filter((t) => {
      const query = search.toLowerCase();
      const matchesSearch =
        t.fullName.toLowerCase().includes(query) ||
        t.email?.toLowerCase().includes(query) ||
        t.phone?.toLowerCase().includes(query);

      const matchesSpecialty =
        selectedSpecialty === "ALL" ||
        (t.specialties || []).some(
          (s: string) => s.toLowerCase() === selectedSpecialty.toLowerCase(),
        );

      return matchesSearch && matchesSpecialty;
    });
  }, [data, search, selectedSpecialty]);

  // Paginated dataset
  const totalPages = Math.ceil(filteredData.length / (pageSize || 12));
  const paginatedData = useMemo(() => {
    const p = page || 1;
    const s = pageSize || 12;
    return filteredData.slice((p - 1) * s, p * s);
  }, [filteredData, page, pageSize]);

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    setIsDeleteLoading(true);
    try {
      const res = await fetch(`/api/trainers?id=${deletingId}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Error en la respuesta del servidor");
        return;
      }
      const result = await res.json();
      if (result.success) {
        toast.success("Entrenador eliminado");
        setDeletingId(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error al intentar eliminar el entrenador");
    } finally {
      setIsDeleteLoading(false);
    }
  };

  const columns = useMemo(
    () =>
      getColumns({
        onEdit: setEditingTrainer,
        onDelete: (id: string) => setDeletingId(id),
      }),
    [],
  );

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Staff Técnico"
        title="Entrenadores"
        description="Gestiona el equipo técnico, especialidades, esquemas de comisión y accesos al portal."
        badge={
          <Badge variant="neutral" className="font-mono tabular-nums">
            {data.length} entrenadores
          </Badge>
        }
        actions={
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="size-4" />
                <span>Nuevo Entrenador</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-popover border-border w-[95vw] max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Registrar Entrenador
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Añade un nuevo instructor o profesional al equipo.
                </DialogDescription>
              </DialogHeader>
              <TrainerForm
                onSuccess={() => {
                  setIsCreateOpen(false);
                  toast.success("Entrenador creado correctamente");
                  router.refresh();
                }}
                onCancel={() => setIsCreateOpen(false)}
              />
            </DialogContent>
          </Dialog>
        }
      />

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="Total Staff" value={stats.totalStaff} icon={Users} />
          <StatCard label="Clases Hoy" value={stats.classesToday} icon={Calendar} />
          <StatCard
            label="Especialidades"
            value={stats.specialtiesCount}
            icon={Award}
          />
        </div>
      )}

      {/* Action & Filter Control Bar */}
      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Buscar por nombre, email o teléfono..."
        actions={
          <div className="flex p-1 bg-surface-2 rounded-lg border border-border">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "p-1.5 rounded-md text-xs transition-colors",
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
              title="Vista Cuadrícula"
              aria-label="Vista Cuadrícula"
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "p-1.5 rounded-md text-xs transition-colors",
                viewMode === "list"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
              title="Vista Tabla Lista"
              aria-label="Vista Tabla Lista"
            >
              <List className="size-4" />
            </button>
          </div>
        }
      />

      {/* Specialty Filter Pills */}
      {specialties.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
          <button
            type="button"
            onClick={() => {
              setSelectedSpecialty("ALL");
              setPage(1);
            }}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors shrink-0",
              selectedSpecialty === "ALL"
                ? "bg-primary text-primary-foreground border-primary shadow-xs"
                : "bg-card text-muted-foreground border-border hover:bg-surface-2 hover:text-foreground",
            )}
          >
            Todas las Especialidades
          </button>
          {specialties.map((spec) => (
            <button
              type="button"
              key={spec}
              onClick={() => {
                setSelectedSpecialty(spec);
                setPage(1);
              }}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors shrink-0",
                selectedSpecialty === spec
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:bg-surface-2 hover:text-foreground",
              )}
            >
              {spec}
            </button>
          ))}
        </div>
      )}

      {/* GRID VIEW */}
      {viewMode === "grid" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {paginatedData.length > 0 ? (
            paginatedData.map((trainer) => (
              <Card
                key={trainer.id}
                className="bg-card border-border rounded-xl overflow-hidden hover:border-primary/40 transition-colors group shadow-xs py-0 gap-0"
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="size-12 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-semibold text-sm overflow-hidden relative shrink-0">
                        {trainer.photo ? (
                          <Image
                            src={trainer.photo}
                            alt={trainer.fullName}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : (
                          trainer.fullName.substring(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors truncate">
                          {trainer.fullName}
                        </h3>
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5 min-w-0">
                          <Mail className="size-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate">{trainer.email || "Sin email"}</span>
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={trainer.isActive ? "ACTIVE" : "INACTIVE"} />
                  </div>

                  {/* Specialties */}
                  <div className="flex flex-wrap gap-1.5">
                    {(trainer.specialties || ["Musculación"]).map((spec: string) => (
                      <Badge key={spec} variant="neutral" className="text-xs">
                        {spec}
                      </Badge>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3 bg-surface p-3.5 rounded-xl border border-border text-xs">
                    <div>
                      <p className="text-xs text-muted-foreground">Base Salario</p>
                      <p className="font-mono tabular-nums font-semibold text-sm text-foreground mt-0.5">
                        {trainer.baseSalary
                          ? formatCurrency(Number(trainer.baseSalary))
                          : "Comisión"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Comisión</p>
                      <p className="font-mono tabular-nums font-semibold text-sm text-primary mt-0.5">
                        {trainer.commissionPct ? `${trainer.commissionPct}%` : "10%"}
                      </p>
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between border-t border-border">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono tabular-nums pt-2">
                      <Phone className="size-3.5 text-primary" /> {trainer.phone || "S/D"}
                    </div>
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="mt-2 h-8 text-xs font-medium text-primary"
                    >
                      <Link href={`/trainers/${trainer.id}`}>
                        Ver Expediente <ExternalLink className="size-3 ml-1" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full">
              <EmptyState
                icon={Users}
                title="No se encontraron entrenadores"
                description="Ajusta la búsqueda o el filtro de especialidades."
              />
            </div>
          )}
        </div>
      )}

      {/* LIST VIEW */}
      {viewMode === "list" && (
        <DataTable columns={columns} data={filteredData} showSearchInput={false} />
      )}

      {/* Numeric Pagination Bar */}
      <PaginationBar
        currentPage={page || 1}
        totalPages={totalPages}
        pageSize={pageSize || 12}
        totalItems={filteredData.length}
        onPageChange={(p: number) => setPage(p)}
        onPageSizeChange={(s: number) => setPageSize(s)}
        pageSizeOptions={[8, 12, 24, 48]}
        itemLabel="entrenadores"
      />

      {/* Edit Modal */}
      {editingTrainer && (
        <Dialog open={!!editingTrainer} onOpenChange={(open) => !open && setEditingTrainer(null)}>
          <DialogContent className="bg-popover border-border w-[95vw] max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Editar Perfil
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Actualiza la información técnica de {editingTrainer.fullName}.
              </DialogDescription>
            </DialogHeader>
            <TrainerForm
              trainer={editingTrainer}
              onSuccess={() => {
                setEditingTrainer(null);
                toast.success("Entrenador actualizado");
                router.refresh();
              }}
              onCancel={() => setEditingTrainer(null)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDeleteConfirm}
        title="Eliminar Entrenador"
        description="¿Estás seguro de eliminar este entrenador? Esta acción no se puede deshacer y borrará permanentemente sus datos y asignaciones."
        confirmText="Eliminar"
        cancelText="Cancelar"
        variant="danger"
        isLoading={isDeleteLoading}
      />
    </div>
  );
}
