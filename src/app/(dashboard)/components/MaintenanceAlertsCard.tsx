"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Section, StatusBadge } from "@/components/app";
import { Button } from "@/components/ui/button";

interface MaintenanceAlertItem {
  id: string;
  name: string;
  category: string;
  status: string;
  serialNumber?: string | null;
}

interface MaintenanceAlertsCardProps {
  alerts: MaintenanceAlertItem[];
  selectedBranchName: string;
}

export function MaintenanceAlertsCard({
  alerts,
  selectedBranchName,
}: MaintenanceAlertsCardProps) {
  if (!alerts.length) return null;

  return (
    <Section
      title={`Alertas de mantenimiento (${selectedBranchName})`}
      description="Equipos que requieren revisión técnica o tienen mantenimiento próximo."
      icon={AlertTriangle}
      className="border-danger/30"
      action={
        <Button asChild variant="outline" size="sm" className="h-8 rounded-lg text-xs">
          <Link href="/inventory" className="inline-flex items-center gap-1.5">
            Ver inventario
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-3">
        {alerts.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between p-3.5 rounded-xl bg-surface-2 border border-border hover:border-danger/40 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium text-foreground truncate">
                  {item.name}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {item.category}
                </p>
              </div>
              <AlertTriangle className="size-4 text-danger shrink-0 mt-0.5" />
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <StatusBadge
                status={item.status === "MAINTENANCE" ? "MAINTENANCE" : "EXPIRED"}
                label={item.status === "MAINTENANCE" ? "En reparación" : "Vencido"}
              />
              <span className="text-xs text-muted-foreground font-mono truncate">
                {item.serialNumber || "S/N"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
