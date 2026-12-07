"use client";

import React from "react";
import { MapPin, Building2, Phone, Mail, Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/app";
import { formatCurrency } from "@/lib/formats";

interface BranchAnalytic {
  id: string;
  name: string;
  slug: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive: boolean;
  totalMembers: number;
  totalAttendances: number;
  totalTrainers: number;
  totalRevenue: number;
}

interface BranchCardProps {
  branch: BranchAnalytic;
  revenueSharePct: number;
  onEdit: (branch: BranchAnalytic) => void;
  onDelete: (branch: BranchAnalytic) => void;
}

export function BranchCard({ branch, revenueSharePct, onEdit, onDelete }: BranchCardProps) {
  return (
    <div className="group flex flex-col justify-between p-6 rounded-xl border border-border bg-card hover:border-primary/40 transition-colors shadow-xs">
      {/* Branch Card Top Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="size-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <Building2 className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                {branch.name}
              </h3>
              <p className="text-xs font-mono text-muted-foreground truncate">
                slug: {branch.slug}
              </p>
            </div>
          </div>

          <StatusBadge
            status={branch.isActive ? "ACTIVE" : "INACTIVE"}
            label={branch.isActive ? "Activa" : "Inactiva"}
          />
        </div>

        {/* Contact Info Details */}
        <div className="space-y-1.5 text-xs text-foreground p-3.5 rounded-xl bg-surface border border-border">
          {branch.address ? (
            <p className="flex items-center gap-2">
              <MapPin className="size-3.5 text-primary shrink-0" />
              <span className="truncate">{branch.address}</span>
            </p>
          ) : (
            <p className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" />
              <span>Sin dirección registrada</span>
            </p>
          )}

          {branch.phone && (
            <p className="flex items-center gap-2 text-xs font-mono tabular-nums">
              <Phone className="size-3.5 text-primary shrink-0" />
              <span>{branch.phone}</span>
            </p>
          )}

          {branch.email && (
            <p className="flex items-center gap-2 text-xs">
              <Mail className="size-3.5 text-primary shrink-0" />
              <span className="truncate">{branch.email}</span>
            </p>
          )}
        </div>

        {/* Branch Performance Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-lg bg-surface border border-border space-y-0.5 min-w-0">
            <p className="text-xs text-muted-foreground truncate">Socios</p>
            <p className="text-base font-mono tabular-nums font-semibold text-foreground">
              {branch.totalMembers}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-surface border border-border space-y-0.5 min-w-0">
            <p className="text-xs text-muted-foreground truncate">Asistencias</p>
            <p className="text-base font-mono tabular-nums font-semibold text-foreground">
              {branch.totalAttendances}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-surface border border-border space-y-0.5 min-w-0">
            <p className="text-xs text-muted-foreground truncate">Facturación</p>
            <p className="text-xs font-mono tabular-nums font-semibold text-success truncate pt-1">
              {formatCurrency(branch.totalRevenue)}
            </p>
          </div>
        </div>

        {/* Share of Network Revenue Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Participación Red</span>
            <span className="font-mono tabular-nums font-medium text-primary">
              {revenueSharePct}% del total
            </span>
          </div>
          <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden border border-border">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${revenueSharePct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Card Action Controls Footer */}
      <div className="flex items-center justify-end gap-2 pt-4 border-t border-border mt-5">
        <Button
          onClick={() => onEdit(branch)}
          variant="outline"
          size="sm"
          className="gap-1.5"
        >
          <Edit2 className="size-3.5 text-primary" />
          Editar Sede
        </Button>
        <Button
          onClick={() => onDelete(branch)}
          variant="outline"
          size="icon"
          className="size-8 text-danger border-danger/30 hover:bg-danger-subtle"
          title="Eliminar Sede"
          aria-label="Eliminar Sede"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
