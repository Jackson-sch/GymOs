"use client";

import React, { type Dispatch } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ClassForm } from "@/components/shared/forms/ClassForm";
import { TrainerForm } from "@/components/shared/forms/TrainerForm";
import { FilterBar } from "@/components/app";
import { cn } from "@/lib/utils";

interface ClassesState {
  isCreateClassOpen: boolean;
  isCreateTrainerOpen: boolean;
  editingClass: any;
  selectedClassId: string | null;
  selectedDate: Date;
  mounted: boolean;
}

type ClassesAction =
  | { type: "SET_CREATE_CLASS_OPEN"; payload: boolean }
  | { type: "SET_CREATE_TRAINER_OPEN"; payload: boolean }
  | { type: "SET_EDITING_CLASS"; payload: any }
  | { type: "SET_SELECTED_CLASS"; payload: string | null }
  | { type: "SET_SELECTED_DATE"; payload: Date }
  | { type: "SET_MOUNTED" };

const STATUS_FILTERS = [
  { id: "ALL", label: "Todas" },
  { id: "SCHEDULED", label: "Programadas" },
  { id: "IN_PROGRESS", label: "En Curso" },
  { id: "COMPLETED", label: "Dictadas" },
] as const;

interface ClassControlBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  dispatch: Dispatch<ClassesAction>;
  state: ClassesState;
  trainers: any[];
}

export function ClassControlBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  dispatch,
  state,
  trainers,
}: ClassControlBarProps) {
  const { isCreateClassOpen, isCreateTrainerOpen } = state;

  return (
    <FilterBar
      searchValue={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Buscar clase por nombre, instructor o sala..."
      filters={
        <div className="flex items-center gap-1 bg-surface-2 p-1 rounded-lg border border-border overflow-x-auto custom-scrollbar">
          {STATUS_FILTERS.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => onStatusFilterChange(s.id)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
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
        <>
          <Dialog
            open={isCreateTrainerOpen}
            onOpenChange={(val) => dispatch({ type: "SET_CREATE_TRAINER_OPEN", payload: val })}
          >
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Plus className="size-3.5 text-primary" />
                <span>Nuevo Entrenador</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-popover border-border w-[95vw] max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Registrar Entrenador
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Añade un nuevo instructor al staff técnico.
                </DialogDescription>
              </DialogHeader>
              {isCreateTrainerOpen && (
                <TrainerForm
                  onSuccess={() => dispatch({ type: "SET_CREATE_TRAINER_OPEN", payload: false })}
                />
              )}
            </DialogContent>
          </Dialog>

          <Dialog
            open={isCreateClassOpen}
            onOpenChange={(val) => dispatch({ type: "SET_CREATE_CLASS_OPEN", payload: val })}
          >
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="size-4" />
                <span>Programar Clase</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-popover border-border w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-xl">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Nueva Sesión Grupal
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Define el horario, aforo y entrenador para la clase dirigida.
                </DialogDescription>
              </DialogHeader>
              {isCreateClassOpen && (
                <ClassForm
                  trainers={trainers}
                  onSuccess={() => dispatch({ type: "SET_CREATE_CLASS_OPEN", payload: false })}
                />
              )}
            </DialogContent>
          </Dialog>
        </>
      }
    />
  );
}
