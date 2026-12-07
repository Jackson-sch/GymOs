"use client";

import React, { useState, useReducer, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Dumbbell } from "lucide-react";
import { ClassDetailsDialog } from "./components/ClassDetailsDialog";
import { ClassStatsGrid } from "./components/ClassStatsGrid";
import { ClassControlBar } from "./components/ClassControlBar";
import { ClassSessionCard } from "./components/ClassSessionCard";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ClassForm } from "@/components/shared/forms/ClassForm";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { deleteClassAction } from "@/lib/actions/classes-actions";
import { toast } from "sonner";
import { isSameDay } from "date-fns";
import { WeeklyCalendar } from "@/components/shared/WeeklyCalendar";
import { formatLongDate } from "@/lib/formats";
import { PageHeader, Section, EmptyState } from "@/components/app";

const classesReducer = (state: any, action: any) => {
  switch (action.type) {
    case "SET_CREATE_CLASS_OPEN":
      return { ...state, isCreateClassOpen: action.payload };
    case "SET_CREATE_TRAINER_OPEN":
      return { ...state, isCreateTrainerOpen: action.payload };
    case "SET_EDITING_CLASS":
      return { ...state, editingClass: action.payload };
    case "SET_SELECTED_CLASS":
      return { ...state, selectedClassId: action.payload };
    case "SET_SELECTED_DATE":
      return { ...state, selectedDate: action.payload };
    case "SET_MOUNTED":
      return { ...state, mounted: true };
    default:
      return state;
  }
};

export function ClassesClient({ classes, trainers }: { classes: any[]; trainers: any[] }) {
  const router = useRouter();
  const [state, dispatch] = useReducer(classesReducer, {
    isCreateClassOpen: false,
    isCreateTrainerOpen: false,
    editingClass: null,
    selectedClassId: null,
    selectedDate: new Date(),
    mounted: false,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  const { editingClass, selectedClassId, selectedDate, mounted } = state;

  useEffect(() => {
    dispatch({ type: "SET_MOUNTED" });
  }, []);

  // Compute daily & global stats
  const classStats = useMemo(() => {
    const todayClasses = classes.filter((session) =>
      isSameDay(new Date(session.startTime), selectedDate),
    );

    let totalBookings = 0;
    let totalMaxCapacity = 0;
    let totalMins = 0;

    todayClasses.forEach((c) => {
      totalBookings += c._count?.bookings || 0;
      totalMaxCapacity += c.maxCapacity || 1;
      totalMins += c.durationMins || 45;
    });

    const occupancyRate =
      totalMaxCapacity > 0 ? Math.round((totalBookings / totalMaxCapacity) * 100) : 0;

    return {
      todayCount: todayClasses.length,
      totalBookings,
      occupancyRate,
      totalMins,
      trainersCount: trainers.length,
    };
  }, [classes, selectedDate, trainers]);

  // Filtered classes for the selected date + search + status
  const filteredClasses = useMemo(() => {
    return classes.filter((session) => {
      const matchesDay = isSameDay(new Date(session.startTime), selectedDate);

      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        session.name?.toLowerCase().includes(query) ||
        session.trainer?.fullName?.toLowerCase().includes(query) ||
        session.location?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" ||
        (session.status || "").toUpperCase() === statusFilter.toUpperCase();

      return matchesDay && matchesSearch && matchesStatus;
    });
  }, [classes, selectedDate, search, statusFilter]);

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    setIsDeleteLoading(true);
    try {
      const result = await deleteClassAction(deletingId);
      if (result.success) {
        toast.success("Clase cancelada con éxito");
        setDeletingId(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error al intentar cancelar la clase");
    } finally {
      setIsDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6 w-full" suppressHydrationWarning>
      <PageHeader
        eyebrow="Agenda Grupal"
        title="Clases Grupales"
        description="Agenda de sesiones dirigidas, control de cupos e instructores asignados."
        badge={
          <Badge variant="neutral" className="font-mono tabular-nums">
            {classes.length} sesiones
          </Badge>
        }
      />

      <ClassStatsGrid stats={classStats} />

      <ClassControlBar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        dispatch={dispatch}
        state={state}
        trainers={trainers}
      />

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Schedule Timeline View */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          <WeeklyCalendar
            selectedDate={selectedDate}
            onDateSelect={(date) => dispatch({ type: "SET_SELECTED_DATE", payload: date })}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <h2 className="text-base font-semibold text-foreground">
              Sesiones para el {mounted ? formatLongDate(selectedDate) : "..."}
            </h2>
            <Badge variant="neutral" className="font-mono tabular-nums shrink-0">
              {filteredClasses.length} sesiones
            </Badge>
          </div>

          <div className="grid gap-4">
            {filteredClasses.length > 0 ? (
              filteredClasses.map((session: any) => (
                <ClassSessionCard
                  key={session.id}
                  session={session}
                  mounted={mounted}
                  onSelect={(id) => dispatch({ type: "SET_SELECTED_CLASS", payload: id })}
                  onEdit={(sess) => dispatch({ type: "SET_EDITING_CLASS", payload: sess })}
                  onDelete={(id) => setDeletingId(id)}
                />
              ))
            ) : (
              <EmptyState
                icon={Dumbbell}
                title="No hay clases programadas"
                description="No se encontraron sesiones para la fecha o filtros seleccionados. Programa una nueva sesión o selecciona otro día."
              />
            )}
          </div>
        </div>

        {/* Active Trainers Sidebar */}
        <div className="lg:col-span-4 space-y-5">
          <Section
            title="Staff de Instructores"
            description="Equipo a cargo de las clases dirigidas"
            action={
              <Badge variant="neutral" className="font-mono tabular-nums">
                {trainers.length} activos
              </Badge>
            }
          >
            <div className="space-y-2.5">
              {trainers.map((trainer: any) => (
                <Link
                  key={trainer.id}
                  href={`/trainers/${trainer.id}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface hover:bg-surface-2 hover:border-primary/40 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center font-semibold text-primary text-xs overflow-hidden relative shrink-0">
                      {trainer.photo ? (
                        <Image
                          src={trainer.photo}
                          alt={trainer.fullName}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        trainer.fullName.substring(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                        {trainer.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {trainer.email || "Sin email"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0" />
                </Link>
              ))}
            </div>
          </Section>
        </div>
      </div>

      {/* Edit Class Dialog */}
      {editingClass && (
        <Dialog
          open={!!editingClass}
          onOpenChange={() => dispatch({ type: "SET_EDITING_CLASS", payload: null })}
        >
          <DialogContent className="bg-popover border-border w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Ajustar Sesión
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Modifica los detalles de la clase programada.
              </DialogDescription>
            </DialogHeader>
            <ClassForm
              initialData={editingClass}
              trainers={trainers}
              onSuccess={() => dispatch({ type: "SET_EDITING_CLASS", payload: null })}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Class Details Modal */}
      <ClassDetailsDialog
        classId={selectedClassId}
        onClose={() => dispatch({ type: "SET_SELECTED_CLASS", payload: null })}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDeleteConfirm}
        title="Cancelar Clase Programada"
        description="¿Estás seguro de cancelar esta sesión? Esta acción no se puede deshacer y notificará a los socios inscritos."
        confirmText="Cancelar Clase"
        cancelText="Volver"
        variant="danger"
        isLoading={isDeleteLoading}
      />
    </div>
  );
}
