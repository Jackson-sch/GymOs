"use client";

import React, { type FormEvent } from "react";
import {
  Plus,
  Building2,
  Globe,
  MapPin,
  Phone,
  Mail,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { FilterBar } from "@/components/app";
import { cn } from "@/lib/utils";

interface CreateForm {
  name: string;
  slug: string;
  address: string;
  phone: string;
  email: string;
}

interface BranchControlBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  isCreateOpen: boolean;
  onCreateOpenChange: (open: boolean) => void;
  createForm: CreateForm;
  onCreateFormChange: (form: CreateForm) => void;
  submittingCreate: boolean;
  onCreateSubmit: (e: FormEvent) => void;
  onNameChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const FILTER_OPTIONS = [
  { id: "ALL", label: "Todas las Sedes" },
  { id: "ACTIVE", label: "Activas" },
  { id: "INACTIVE", label: "Inactivas" },
] as const;

export function BranchControlBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  isCreateOpen,
  onCreateOpenChange,
  createForm,
  onCreateFormChange,
  submittingCreate,
  onCreateSubmit,
  onNameChange,
}: BranchControlBarProps) {
  return (
    <FilterBar
      searchValue={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Buscar por nombre de sede, slug o dirección física..."
      filters={
        <div className="flex flex-wrap items-center gap-1 bg-surface-2 p-1 rounded-lg border border-border">
          {FILTER_OPTIONS.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => onStatusFilterChange(s.id)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer",
                statusFilter === s.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-card",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      }
      actions={
        <Dialog open={isCreateOpen} onOpenChange={onCreateOpenChange}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-9 gap-1.5">
              <Plus className="size-4" /> Registrar Nueva Sede
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-popover border-border w-[95vw] max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Nueva Sede / Sucursal Física
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Ingresa los datos de la ubicación física para habilitar el control multi-sede.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={onCreateSubmit} className="space-y-4 pt-2">
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">
                    Nombre de la Sede *
                  </Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-primary" />
                    <Input
                      value={createForm.name}
                      onChange={onNameChange}
                      placeholder="Ej. Sede Miraflores - Av. Larco"
                      className="pl-9 bg-background border-border h-10 rounded-lg text-sm"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">
                    Slug / Identificador *
                  </Label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-primary" />
                    <Input
                      value={createForm.slug}
                      onChange={(e) =>
                        onCreateFormChange({ ...createForm, slug: e.target.value })
                      }
                      placeholder="miraflores-larco"
                      className="pl-9 bg-background border-border h-10 rounded-lg font-mono text-sm"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">Dirección Física</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-primary" />
                    <Input
                      value={createForm.address}
                      onChange={(e) =>
                        onCreateFormChange({ ...createForm, address: e.target.value })
                      }
                      placeholder="Av. José Larco 1234, Miraflores"
                      className="pl-9 bg-background border-border h-10 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-foreground">Teléfono</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-primary" />
                      <Input
                        value={createForm.phone}
                        onChange={(e) =>
                          onCreateFormChange({ ...createForm, phone: e.target.value })
                        }
                        placeholder="+51 987 654 321"
                        className="pl-9 bg-background border-border h-10 rounded-lg text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-foreground">
                      Email Corporativo
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-primary" />
                      <Input
                        type="email"
                        value={createForm.email}
                        onChange={(e) =>
                          onCreateFormChange({ ...createForm, email: e.target.value })
                        }
                        placeholder="miraflores@gymos.com"
                        className="pl-9 bg-background border-border h-10 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onCreateOpenChange(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={submittingCreate}>
                  {submittingCreate ? (
                    <>
                      <Loader2 className="size-4 animate-spin mr-2" /> Guardando...
                    </>
                  ) : (
                    "Registrar Sede Física"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      }
    />
  );
}
