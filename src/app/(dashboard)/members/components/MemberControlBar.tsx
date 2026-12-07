"use client";

import React from "react";
import { Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MemberForm } from "@/components/shared/forms/MemberForm";
import { FilterBar } from "@/components/app";
import { cn } from "@/lib/utils";

interface MemberControlBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  onExportCsv: () => void;
  exportDisabled?: boolean;
  isCreateOpen: boolean;
  setIsCreateOpen: (open: boolean) => void;
  plans?: any[];
  onMemberCreated?: () => void;
}

const FILTER_OPTIONS = [
  { id: "ALL", label: "Todos" },
  { id: "ACTIVE", label: "Activos" },
  { id: "EXPIRING", label: "Por vencer" },
  { id: "INACTIVE", label: "Inactivos" },
  { id: "VIP", label: "VIP" },
];

export function MemberControlBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onExportCsv,
  exportDisabled,
  isCreateOpen,
  setIsCreateOpen,
  plans = [],
  onMemberCreated,
}: MemberControlBarProps) {
  return (
    <FilterBar
      searchValue={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Buscar por nombre, DNI, correo o teléfono..."
      filters={
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-2 p-1">
          {FILTER_OPTIONS.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => onStatusFilterChange(s.id)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                statusFilter === s.id
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      }
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onExportCsv}
            disabled={exportDisabled}
            className="h-9 rounded-lg text-xs font-medium gap-1.5"
          >
            <Download className="size-3.5 text-muted-foreground shrink-0" />
            <span>Exportar CSV</span>
          </Button>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="h-9 rounded-lg text-xs font-medium gap-1.5"
            >
              <Plus className="size-3.5 shrink-0" />
              <span>Registrar socio</span>
            </Button>
            <DialogContent className="bg-card border border-border w-[95vw] max-w-4xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Registrar nuevo socio
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  Completa los datos personales y de contacto para incorporar un miembro a GymOS.
                </DialogDescription>
              </DialogHeader>
              {isCreateOpen && (
                <MemberForm
                  plans={plans}
                  onSuccess={() => {
                    setIsCreateOpen(false);
                    onMemberCreated?.();
                  }}
                />
              )}
            </DialogContent>
          </Dialog>
        </>
      }
    />
  );
}
