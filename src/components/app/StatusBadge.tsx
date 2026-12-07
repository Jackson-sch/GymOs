import React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusVariant = "success" | "warning" | "destructive" | "info" | "neutral";

const STATUS_MAP: Record<string, { label: string; variant: StatusVariant }> = {
  ACTIVE: { label: "Activo", variant: "success" },
  COMPLETED: { label: "Completado", variant: "success" },
  PAID: { label: "Pagado", variant: "success" },
  OPERATIONAL: { label: "Operativo", variant: "success" },
  CONFIRMED: { label: "Confirmada", variant: "success" },
  ATTENDED: { label: "Asistió", variant: "success" },

  PENDING: { label: "Pendiente", variant: "warning" },
  PARTIAL: { label: "Parcial", variant: "warning" },
  FROZEN: { label: "Congelada", variant: "info" },
  MAINTENANCE: { label: "Mantenimiento", variant: "warning" },
  WAITLISTED: { label: "Lista de espera", variant: "warning" },
  IN_PROGRESS: { label: "En curso", variant: "info" },
  SCHEDULED: { label: "Programada", variant: "info" },

  INACTIVE: { label: "Inactivo", variant: "neutral" },
  CANCELLED: { label: "Cancelado", variant: "neutral" },
  REFUNDED: { label: "Reembolsado", variant: "info" },

  SUSPENDED: { label: "Suspendido", variant: "destructive" },
  EXPIRED: { label: "Vencida", variant: "destructive" },
  FAILED: { label: "Fallido", variant: "destructive" },
  OUT_OF_SERVICE: { label: "Fuera de servicio", variant: "destructive" },
  NO_SHOW: { label: "No asistió", variant: "destructive" },
  DELETED: { label: "Eliminado", variant: "destructive" },

  NEW: { label: "Nuevo", variant: "info" },
  CONTACTED: { label: "Contactado", variant: "info" },
  TRIAL_SCHEDULED: { label: "Pase de prueba", variant: "warning" },
  NEGOTIATION: { label: "Negociación", variant: "warning" },
  CONVERTED: { label: "Convertido", variant: "success" },
  LOST: { label: "Perdido", variant: "neutral" },

  DRAFT: { label: "Borrador", variant: "neutral" },
  SENT: { label: "Enviada", variant: "success" },
  ACCEPTED: { label: "Aceptado", variant: "success" },
  REJECTED: { label: "Rechazado", variant: "destructive" },
  VOIDED: { label: "Anulado", variant: "neutral" },
};

interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const key = status?.toUpperCase() || "";
  const config = STATUS_MAP[key] || { label: status, variant: "neutral" as const };

  return (
    <Badge variant={config.variant} className={cn(className)}>
      {label ?? config.label}
    </Badge>
  );
}
