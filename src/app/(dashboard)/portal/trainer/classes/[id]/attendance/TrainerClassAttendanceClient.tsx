"use client";

import React, { useState, useMemo } from "react";
import { 
  Users, 
  Search, 
  CheckCircle2, 
  UserMinus,
  Loader2,
  Calendar,
  Clock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { StatCard, FilterBar, Section, EmptyState } from "@/components/app";
import { markClassAttendanceAction } from "@/lib/actions/attendance-actions";
import { toast } from "sonner";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export function TrainerClassAttendanceClient({ gymClass }: { gymClass: any }) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [loadingIds, setLoadingIds] = React.useState<string[]>([]);

  const filteredBookings = gymClass.bookings.filter((b: any) => 
    b.member.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.member.dni.includes(searchTerm)
  );
  const loadingSet = useMemo(() => new Set(loadingIds), [loadingIds]);

  const handleToggleAttendance = async (memberId: string, currentStatus: string) => {
    setLoadingIds(prev => [...prev, memberId]);
    const isAttended = currentStatus === "ATTENDED";
    
    try {
      const res = await markClassAttendanceAction({
        classId: gymClass.id,
        memberId,
        attended: !isAttended
      });

      if (res.success) {
        toast.success(isAttended ? "Asistencia removida" : "Asistencia registrada");
      } else {
        toast.error(res.error || "Error al procesar");
      }
    } catch (error) {
      toast.error("Error de conexión");
    } finally {
      setLoadingIds(prev => prev.filter(id => id !== memberId));
    }
  };

  const attendedCount = gymClass.bookings.filter((b: any) => b.status === "ATTENDED").length;

  return (
    <div className="space-y-6">
      {/* Resumen de Clase */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Inscritos"
          value={`${gymClass.bookings.length} / ${gymClass.maxCapacity}`}
          icon={Users}
        />
        <StatCard
          label="Presentes"
          value={attendedCount}
          deltaTone="success"
          icon={CheckCircle2}
        />
        <StatCard
          label="Horario"
          value={`${format(new Date(gymClass.startTime), "HH:mm")} - ${format(new Date(gymClass.endTime), "HH:mm")}`}
          icon={Clock}
        />
      </div>

      {/* Buscador */}
      <FilterBar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Buscar por nombre o DNI..."
      />

      {/* Lista de Socios */}
      <div className="space-y-3">
        {filteredBookings.length > 0 ? (
          filteredBookings.map((booking: any) => (
            <div
              key={booking.id}
              className={cn(
                "bg-card p-4 rounded-xl border flex items-center justify-between transition-colors",
                booking.status === "ATTENDED"
                  ? "bg-success-subtle/30 border-success/30"
                  : "border-border"
              )}
            >
              <div className="flex items-center gap-3.5">
                <Avatar className="size-11 border border-border">
                  <AvatarImage src={booking.member.photo || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                    {booking.member.fullName.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold text-sm text-foreground">{booking.member.fullName}</h3>
                  <p className="text-xs font-mono text-muted-foreground">DNI: {booking.member.dni}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden sm:flex flex-col items-end">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs font-medium",
                      booking.status === "ATTENDED"
                        ? "border-success/30 text-success bg-success-subtle"
                        : "border-border bg-surface-2 text-muted-foreground"
                    )}
                  >
                    {booking.status === "ATTENDED" ? "Presente" : "Ausente"}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  {loadingSet.has(booking.memberId) ? (
                    <Loader2 className="size-5 animate-spin text-primary" />
                  ) : (
                    <Switch
                      checked={booking.status === "ATTENDED"}
                      onCheckedChange={() => handleToggleAttendance(booking.memberId, booking.status)}
                      className="data-[state=checked]:bg-success"
                    />
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <Section>
            <EmptyState
              icon={UserMinus}
              title="No se encontraron inscritos"
              description={
                searchTerm ? "Intenta con otro término de búsqueda" : "No hay reservas para esta clase"
              }
            />
          </Section>
        )}
      </div>
    </div>
  );
}
