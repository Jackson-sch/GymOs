"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { LivePulse, PageHeader } from "@/components/app";

interface BranchOption {
  id: string;
  name: string;
}

interface DashboardHeaderProps {
  selectedBranchId?: string;
  selectedBranchName: string;
  branches?: BranchOption[];
  loading: boolean;
  onBranchChange?: (branchId: string) => void;
}

export function DashboardHeader({
  selectedBranchName,
  loading,
}: DashboardHeaderProps) {
  const formattedDate = new Date().toLocaleDateString("es-PE", {
    weekday: "short",
    day: "numeric",
    month: "long",
  });

  return (
    <PageHeader
      eyebrow="Operación en tiempo real"
      title="Command Center"
      description={`Monitoreo operativo para ${selectedBranchName}`}
      badge={
        <span className="inline-flex items-center rounded-full border border-border bg-surface-2 px-3 py-1 ring-highlight">
          <LivePulse
            tone={loading ? "warning" : "primary"}
            label={loading ? "Actualizando" : "En vivo"}
          />
        </span>
      }
      actions={
        <div className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border border-border bg-card ring-highlight text-xs font-medium text-muted-foreground capitalize">
          <Calendar className="size-3.5 text-primary shrink-0" />
          <span suppressHydrationWarning>{formattedDate}</span>
        </div>
      }
    />
  );
}
