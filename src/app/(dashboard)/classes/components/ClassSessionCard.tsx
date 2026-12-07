"use client";

import React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Users, Clock, MapPin, MoreVertical, Edit2, Trash2, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatTime } from "@/lib/formats";
import { ActivityRing, LivePulse, SpotlightCard, StatusBadge } from "@/components/app";

interface ClassSessionCardProps {
  session: any;
  mounted: boolean;
  onSelect: (id: string) => void;
  onEdit: (session: any) => void;
  onDelete: (id: string) => void;
}

export function ClassSessionCard({
  session,
  mounted,
  onSelect,
  onEdit,
  onDelete,
}: ClassSessionCardProps) {
  const bookingsCount = session._count?.bookings || 0;
  const maxCap = session.maxCapacity || 1;
  const pct = Math.min(100, Math.round((bookingsCount / maxCap) * 100));
  const ringTone =
    pct >= 90 ? "text-danger" : pct >= 70 ? "text-warning" : "text-primary";

  const statusLabel =
    session.status === "COMPLETED"
      ? "Dictada"
      : session.status === "IN_PROGRESS"
        ? "En Curso"
        : "Programada";

  return (
    <SpotlightCard
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(session.id);
        }
      }}
      onClick={() => onSelect(session.id)}
      className="group overflow-hidden flex flex-col md:flex-row relative cursor-pointer text-card-foreground"
    >
      {/* Actions Dropdown */}
      <div className="absolute top-3 right-3 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
              onClick={(e) => e.stopPropagation()}
              aria-label="Acciones de sesión"
            >
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-popover border-border rounded-xl">
            <DropdownMenuItem
              className="gap-2 text-xs font-medium cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(session);
              }}
            >
              <Edit2 className="size-3.5 text-primary" /> Editar Sesión
            </DropdownMenuItem>
            <DropdownMenuItem
              className="gap-2 text-xs font-medium text-danger focus:text-danger cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(session.id);
              }}
            >
              <Trash2 className="size-3.5" /> Cancelar Clase
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Time Column */}
      <div className="bg-surface-2/60 p-5 md:w-36 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-border shrink-0 gap-1.5">
        <p className="font-display text-3xl font-semibold tabular-nums text-foreground leading-none">
          {mounted ? formatTime(new Date(session.startTime), "HH:mm") : "--:--"}
        </p>
        <p className="text-xs uppercase tracking-wider text-primary font-mono font-medium">
          {mounted ? formatDate(new Date(session.startTime), "aaaa") : "..."}
        </p>
        {session.status === "IN_PROGRESS" && <LivePulse tone="primary" label="En curso" />}
      </div>

      {/* Session Details Column */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 pr-8 flex-wrap">
            <h3 className="font-display text-base font-semibold text-foreground group-hover:text-primary transition-colors">
              {session.name}
            </h3>
            <StatusBadge status={session.status || "SCHEDULED"} label={statusLabel} />
          </div>

          {/* Technical Indicators */}
          <div className="flex flex-wrap gap-4 text-xs font-medium text-muted-foreground">
            <div className="flex items-center gap-1.5 text-foreground tabular-nums">
              <Users className="size-3.5 text-primary shrink-0" />
              <span>
                {bookingsCount} / {maxCap} Cupos
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-foreground tabular-nums">
              <Clock className="size-3.5 text-primary shrink-0" />
              <span>{session.durationMins} Minutos</span>
            </div>
            <div className="flex items-center gap-1.5 text-foreground">
              <MapPin className="size-3.5 text-primary shrink-0" />
              <span>{session.location || "Sala Principal"}</span>
            </div>
          </div>
        </div>

        {/* Capacity Meter Bar + Compact ActivityRing */}
        <div className="flex items-center gap-3.5">
          <ActivityRing
            value={pct / 100}
            size={44}
            stroke={4}
            toneClassName={ringTone}
            className="shrink-0"
          >
            <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
              {pct}
            </span>
          </ActivityRing>

          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Aforo Reservado</span>
              <span
                className={cn(
                  "font-mono tabular-nums font-semibold",
                  pct >= 90 ? "text-danger" : pct >= 70 ? "text-warning" : "text-success"
                )}
              >
                {pct}% ({bookingsCount}/{maxCap})
              </span>
            </div>
            <div className="h-2 w-full bg-surface-2 rounded-full overflow-hidden border border-border">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  pct >= 90 ? "bg-danger" : pct >= 70 ? "bg-warning" : "bg-primary"
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Trainer Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-semibold text-primary text-xs overflow-hidden relative shrink-0">
              {session.trainer?.photo ? (
                <Image
                  src={session.trainer.photo}
                  alt={session.trainer?.fullName || "Trainer"}
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              ) : (
                session.trainer?.fullName?.[0] || "T"
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground leading-tight">
                {session.trainer?.fullName || "Instructor Sin Asignar"}
              </p>
              <p className="text-xs text-muted-foreground">Entrenador Sede</p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-primary text-xs font-medium">
            <span>Ver Asistentes</span>
            <ChevronRight className="size-4" />
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}
