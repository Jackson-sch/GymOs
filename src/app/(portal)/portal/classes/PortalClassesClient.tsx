"use client";

import React, { useState } from "react";
import {
  Calendar,
  Clock,
  User,
  Users,
  CheckCircle2,
  Sparkles,
  MapPin,
  Loader2,
  XCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader, Section, EmptyState } from "@/components/app";
import { toast } from "sonner";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { bookClassAction, cancelBookingAction } from "@/lib/actions/classes-actions";

interface ClassItem {
  id: string;
  name: string;
  description?: string | null;
  trainerName?: string | null;
  capacity: number;
  bookedCount: number;
  schedule: string | Date;
  isBookedByMe?: boolean;
  myBookingId?: string | null;
  branchName?: string | null;
}

export function PortalClassesClient({ classes, memberId }: { classes: ClassItem[]; memberId: string }) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "BOOKED" | "AVAILABLE">("ALL");

  const bookedCount = classes.filter((c) => c.isBookedByMe).length;
  const filteredClasses = classes.filter((c) => {
    if (filter === "BOOKED") return !!c.isBookedByMe;
    if (filter === "AVAILABLE") return c.capacity - (c.bookedCount || 0) > 0;
    return true;
  });

  const handleBook = async (classId: string) => {
    setLoadingId(classId);
    toast.info("Reservando tu cupo...");
    const res = await bookClassAction({ classId, memberId });
    setLoadingId(null);

    if (res.success) {
      toast.success("¡Cupo reservado con éxito! Te esperamos en la clase.");
    } else {
      toast.error(res.error || "No se pudo reservar el cupo");
    }
  };

  const handleCancel = async (bookingId: string) => {
    setLoadingId(bookingId);
    toast.info("Cancelando reserva...");
    const res = await cancelBookingAction(bookingId);
    setLoadingId(null);

    if (res.success) {
      toast.success("Reserva cancelada correctamente.");
    } else {
      toast.error(res.error || "Error al cancelar la reserva");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <PageHeader
        title="Horario de Clases en Vivo"
        description="Asegura tu cupo en tus disciplinas favoritas en tiempo real."
        badge="Reserva de Clases Grupales"
        actions={
          classes.length > 0 ? (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-2 border border-border">
              {[
                { id: "ALL", label: `Todas (${classes.length})` },
                { id: "BOOKED", label: `Mis Reservas (${bookedCount})` },
                { id: "AVAILABLE", label: "Con Cupo" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as "ALL" | "BOOKED" | "AVAILABLE")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    filter === tab.id
                      ? "bg-card text-foreground shadow-xs border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : undefined
        }
      />

      {!classes || classes.length === 0 ? (
        <Section>
          <EmptyState
            icon={Calendar}
            title="No hay clases programadas hoy"
            description="Revisa más tarde o consulta los horarios con la recepción de tu gimnasio."
          />
        </Section>
      ) : filteredClasses.length === 0 ? (
        <Section>
          <EmptyState
            icon={Calendar}
            title="Sin clases en esta categoría"
            description="Prueba seleccionando otro filtro para ver más horarios disponibles."
          />
        </Section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredClasses.map((cls) => {
            const isBooked = cls.isBookedByMe;
            const availableSlots = cls.capacity - (cls.bookedCount || 0);
            const isFull = availableSlots <= 0;
            const occupancyPct = cls.capacity > 0 ? Math.min(100, Math.round(((cls.bookedCount || 0) / cls.capacity) * 100)) : 0;
            const isLoading = loadingId === cls.id || loadingId === cls.myBookingId;

            return (
              <div
                key={cls.id}
                className={`bg-card border rounded-xl p-5 space-y-5 transition-colors flex flex-col justify-between ${
                  isBooked
                    ? "border-primary/50"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className={`text-xs font-medium ${
                        isBooked
                          ? "bg-success-subtle text-success border-success/30"
                          : isFull
                          ? "bg-danger-subtle text-danger border-danger/30"
                          : "bg-primary/10 text-primary border-primary/25"
                      }`}
                    >
                      {isBooked ? "✓ Reservado" : isFull ? "Agotado" : `${availableSlots} Cupos Libres`}
                    </Badge>

                    {cls.branchName && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1 font-medium">
                        <MapPin className="size-3.5 text-primary" /> {cls.branchName}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-lg font-semibold tracking-tight text-foreground">
                      {cls.name}
                    </h3>
                    {cls.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">{cls.description}</p>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-border text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5 font-medium text-foreground capitalize">
                      <Clock className="size-3.5 text-primary shrink-0" />
                      {typeof cls.schedule === "string" || cls.schedule instanceof Date
                        ? format(new Date(cls.schedule), "EEEE d 'de' MMMM, HH:mm 'hrs'", { locale: es })
                        : "Por definir"}
                    </div>

                    {cls.trainerName && (
                      <div className="flex items-center gap-1.5">
                        <User className="size-3.5 text-muted-foreground shrink-0" />
                        <span>Instructor: <strong className="text-foreground">{cls.trainerName}</strong></span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Users className="size-3.5 text-muted-foreground" />
                          Aforo registrado
                        </span>
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {cls.bookedCount} / {cls.capacity}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-500 ${
                            isFull ? "bg-danger" : "bg-primary"
                          }`}
                          style={{ width: `${occupancyPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  {isBooked ? (
                    <Button
                      onClick={() => cls.myBookingId && handleCancel(cls.myBookingId)}
                      disabled={isLoading}
                      variant="outline"
                      className="w-full h-10 rounded-lg bg-danger-subtle text-danger hover:bg-danger/20 border-danger/30 text-xs font-semibold gap-2"
                    >
                      {isLoading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <XCircle className="size-4" />
                      )}
                      Cancelar Reserva
                    </Button>
                  ) : (
                    <Button
                      onClick={() => handleBook(cls.id)}
                      disabled={isLoading || isFull}
                      className="w-full h-10 rounded-lg text-xs font-semibold gap-2"
                    >
                      {isLoading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="size-4" />
                      )}
                      {isFull ? "Sin Cupos Disponibles" : "Reservar Mi Cupo"}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
