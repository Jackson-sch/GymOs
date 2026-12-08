"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  getClassDetailWithBookingsAction,
  getMembersForBookingAction,
  createBookingAction,
  updateBookingStatusAction,
  cancelBookingAction,
  completeClassAction,
  markClassNoShowAction,
} from "@/lib/actions/classes-actions";
import { MemberCombobox } from "@/components/shared/MemberCombobox";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { toast } from "sonner";
import {
  Users,
  Calendar,
  Clock,
  MapPin,
  UserPlus,
  Loader2,
  Trash2,
  Check,
  UserX,
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatusBadge, EmptyState } from "@/components/app";

interface ClassDetailsDialogProps {
  classId: string | null;
  onClose: () => void;
}

export function ClassDetailsDialog({ classId, onClose }: ClassDetailsDialogProps) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [classData, setClassData] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [isConfirmCompleteOpen, setIsConfirmCompleteOpen] = useState(false);

  const loadData = React.useCallback(async () => {
    if (!classId) return;
    setLoading(true);
    const [classRes, membersRes] = await Promise.all([
      getClassDetailWithBookingsAction(classId),
      getMembersForBookingAction(),
    ]);

    if (classRes.success) setClassData(classRes.data);
    if (membersRes.success) setMembers(membersRes.data || []);
    setLoading(false);
  }, [classId]);

  const handleCompleteClassConfirm = async () => {
    setIsConfirmCompleteOpen(false);
    setSubmitting(true);
    const res = await completeClassAction(classId!);
    if (res.success) {
      toast.success("Sesión finalizada");
      loadData();
    } else {
      toast.error(res.error);
    }
    setSubmitting(false);
  };

  useEffect(() => {
    if (classId) loadData();
  }, [classId, loadData]);

  const handleAddBooking = async () => {
    if (!selectedMemberId || !classId) return;
    setSubmitting(true);
    const res = await createBookingAction(classId, selectedMemberId);
    if (res.success) {
      toast.success(
        res.waitlisted
          ? "Clase llena: socio agregado a lista de espera"
          : "Socio inscrito correctamente"
      );
      setSelectedMemberId("");
      loadData();
    } else {
      toast.error(res.error);
    }
    setSubmitting(false);
  };

  const handleUpdateStatus = async (
    bookingId: string,
    status: "CONFIRMED" | "CANCELLED" | "ATTENDED",
  ) => {
    const res = await updateBookingStatusAction(bookingId, status);
    if (res.success) {
      toast.success("Estado actualizado");
      loadData();
    } else {
      toast.error(res.error);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    const res = await cancelBookingAction(bookingId);
    if (res.success) {
      toast.success(
        res.promotedMemberId
          ? "Reserva cancelada y cupo asignado al siguiente en lista de espera"
          : res.lateCancellation
            ? "Reserva cancelada fuera de plazo"
            : "Reserva cancelada"
      );
      loadData();
    } else {
      toast.error(res.error);
    }
  };

  const handleMarkNoShow = async (bookingId: string) => {
    const res = await markClassNoShowAction(bookingId);
    if (res.success) {
      toast.success("Marcado como inasistencia (No asistió)");
      loadData();
    } else {
      toast.error(res.error);
    }
  };

  if (!classId) return null;

  return (
    <Dialog open={!!classId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl bg-popover border-border text-foreground p-0 overflow-hidden rounded-xl shadow-md">
        <DialogHeader className="sr-only">
          <DialogTitle>Detalles de la Clase</DialogTitle>
          <DialogDescription>
            Detalles de la sesión, lista de inscritos y gestión de asistencia.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="h-96 flex items-center justify-center">
            <Loader2 className="size-8 animate-spin text-primary" />
          </div>
        ) : classData ? (
          <div className="flex flex-col">
            {/* Header / Info */}
            <div className="p-6 border-b border-border bg-surface">
              <div className="flex justify-between items-start gap-4 mb-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusBadge
                      status={classData.status}
                      label={classData.status === "COMPLETED" ? "Finalizada" : undefined}
                    />
                    {classData.status !== "COMPLETED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsConfirmCompleteOpen(true)}
                        className="h-7 text-xs font-medium"
                      >
                        Finalizar Sesión
                      </Button>
                    )}
                  </div>
                  <h2 className="text-xl font-semibold tracking-tight text-foreground">
                    {classData.name}
                  </h2>
                </div>
                <div className="text-right shrink-0">
                  <div className="flex items-center justify-end gap-2 text-primary font-semibold font-mono tabular-nums text-xl">
                    <Users className="size-5" />
                    <span>
                      {
                        classData.bookings.filter(
                          (b: any) => b.status === "CONFIRMED" || b.status === "ATTENDED"
                        ).length
                      }{" "}
                      / {classData.maxCapacity}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">Capacidad</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-card border border-border rounded-lg">
                    <Calendar className="size-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Fecha</p>
                    <p className="text-sm font-medium capitalize">
                      {format(new Date(classData.startTime), "EEEE dd", { locale: es })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-card border border-border rounded-lg">
                    <Clock className="size-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Hora</p>
                    <p className="text-sm font-medium font-mono tabular-nums">
                      {format(new Date(classData.startTime), "HH:mm")} -{" "}
                      {format(new Date(classData.endTime), "HH:mm")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-card border border-border rounded-lg">
                    <MapPin className="size-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Sala</p>
                    <p className="text-sm font-medium">
                      {classData.location || "Sala Principal"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Inscription Form */}
            <div className="p-5 bg-surface-2/60 border-b border-border">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="flex-1">
                  <MemberCombobox
                    members={members}
                    value={selectedMemberId}
                    onChange={setSelectedMemberId}
                    placeholder="Buscar socio para inscribir..."
                  />
                </div>
                <Button
                  onClick={handleAddBooking}
                  disabled={submitting || !selectedMemberId}
                  className="h-10 px-5 gap-2"
                >
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <UserPlus className="size-4" />
                  )}
                  {classData.bookings.filter((b: any) => b.status === "CONFIRMED").length >=
                  classData.maxCapacity
                    ? "Lista de espera"
                    : "Inscribir"}
                </Button>
              </div>
            </div>

            {/* Bookings List */}
            <div className="max-h-96 overflow-y-auto p-5 space-y-3 custom-scrollbar">
              <p className="text-xs font-medium text-muted-foreground">Socios Inscritos</p>
              {classData.bookings.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="Sin inscritos aún"
                  description="Utiliza el buscador superior para inscribir socios en esta sesión."
                />
              ) : (
                <div className="space-y-2">
                  {classData.bookings.map((booking: any) => (
                    <div
                      key={booking.id}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border transition-colors",
                        booking.status === "CANCELLED"
                          ? "bg-danger-subtle/50 border-danger/20 opacity-70"
                          : "bg-surface border-border hover:bg-surface-2",
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="size-9 border border-border shrink-0">
                          <AvatarImage src={booking.member.photo} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                            {booking.member.fullName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {booking.member.fullName}
                          </p>
                          <p className="text-xs text-muted-foreground font-mono tabular-nums">
                            DNI: {booking.member.dni}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {booking.status === "CONFIRMED" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateStatus(booking.id, "ATTENDED")}
                              className="h-8 text-xs text-success border-success/30 hover:bg-success-subtle gap-1.5"
                            >
                              <Check className="size-3.5" />
                              <span>Presente</span>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleMarkNoShow(booking.id)}
                              className="h-8 text-xs text-muted-foreground border-border hover:bg-surface-2 gap-1.5"
                            >
                              <UserX className="size-3.5" />
                              <span>No asistió</span>
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleCancelBooking(booking.id)}
                              className="size-8 text-danger hover:bg-danger-subtle"
                              aria-label="Cancelar reserva"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        )}
                        {booking.status === "WAITLISTED" && (
                          <>
                            <StatusBadge status="WAITLISTED" />
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleCancelBooking(booking.id)}
                              className="size-8 text-danger hover:bg-danger-subtle"
                              aria-label="Salir de lista de espera"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        )}
                        {booking.status === "ATTENDED" && <StatusBadge status="ATTENDED" />}
                        {booking.status === "NO_SHOW" && <StatusBadge status="NO_SHOW" />}
                        {booking.status === "CANCELLED" && <StatusBadge status="CANCELLED" />}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-8 text-center text-danger text-sm">
            Error al cargar la clase
          </div>
        )}
      </DialogContent>

      <ConfirmDialog
        isOpen={isConfirmCompleteOpen}
        onOpenChange={setIsConfirmCompleteOpen}
        onConfirm={handleCompleteClassConfirm}
        title="Finalizar Clase Programada"
        description="Esta acción cerrará la asistencia actual para esta sesión y la registrará para el cálculo de nómina. ¿Deseas continuar?"
        confirmText="Finalizar Sesión"
        cancelText="Volver"
        variant="warning"
        isLoading={submitting}
      />
    </Dialog>
  );
}
