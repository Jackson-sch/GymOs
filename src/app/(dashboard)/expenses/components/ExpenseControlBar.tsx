"use client";

import React, { type Dispatch, type SetStateAction } from "react";
import { Plus, Tag, LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DateRangePicker } from "@/components/shared/DateRangePicker";
import ExpenseForm from "@/components/shared/forms/ExpenseForm";
import CategoryForm from "@/components/shared/forms/CategoryForm";
import { FilterBar } from "@/components/app";
import { cn } from "@/lib/utils";

interface CatFormData {
  name: string;
  description: string;
}

interface ExpenseFormData {
  amount: string;
  description: string;
  categoryId: string;
  reference: string;
}

interface ExpenseControlBarProps {
  viewMode: "list" | "grid";
  onViewModeChange: (v: "list" | "grid") => void;
  search: string;
  onSearchChange: (v: string) => void;
  dateFrom: string | null;
  dateTo: string | null;
  onDateRangeChange: (range: { from: string | null; to: string | null }) => void;
  isCatOpen: boolean;
  onCatOpenChange: (open: boolean) => void;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  catFormData: CatFormData;
  onCatFormDataChange: Dispatch<SetStateAction<CatFormData>>;
  handleCreateCategory: (e: React.SyntheticEvent<HTMLFormElement>) => void;
  isSaving: boolean;
  onCatClose: Dispatch<SetStateAction<boolean>>;
  formData: ExpenseFormData;
  onFormDataChange: Dispatch<SetStateAction<ExpenseFormData>>;
  catData: any[];
  handleCreateExpense: (e: React.SyntheticEvent<HTMLFormElement>) => void;
  onExpenseClose: Dispatch<SetStateAction<boolean>>;
}

export function ExpenseControlBar({
  viewMode,
  onViewModeChange,
  search,
  onSearchChange,
  dateFrom,
  dateTo,
  onDateRangeChange,
  isCatOpen,
  onCatOpenChange,
  isOpen,
  onOpenChange,
  catFormData,
  onCatFormDataChange,
  handleCreateCategory,
  isSaving,
  onCatClose,
  formData,
  onFormDataChange,
  catData,
  handleCreateExpense,
  onExpenseClose,
}: ExpenseControlBarProps) {
  return (
    <FilterBar
      searchValue={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Buscar por descripción, categoría o referencia..."
      filters={
        <>
          <div className="flex p-1 bg-surface-2 rounded-lg border border-border">
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer",
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="size-3.5" /> Cuadrícula
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer",
                viewMode === "list"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <List className="size-3.5" /> Tabla
            </button>
          </div>

          <DateRangePicker
            from={dateFrom}
            to={dateTo}
            onSelectRange={onDateRangeChange}
            placeholder="Filtrar por fechas"
            showPresets={false}
            align="start"
          />
        </>
      }
      actions={
        <>
          <Dialog open={isCatOpen} onOpenChange={onCatOpenChange}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 gap-1.5">
                <Tag className="size-3.5 text-primary" /> Categoría
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-popover border-border rounded-xl">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Nueva Categoría
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Crea una categoría para clasificar los egresos (Ej. Mantenimiento, Planilla,
                  Servicios).
                </DialogDescription>
              </DialogHeader>
              <CategoryForm
                catFormData={catFormData}
                setCatFormData={onCatFormDataChange}
                handleCreateCategory={handleCreateCategory}
                isSaving={isSaving}
                setIsCatOpen={onCatClose}
              />
            </DialogContent>
          </Dialog>

          <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-9 gap-1.5">
                <Plus className="size-4" /> Registrar Gasto
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] bg-popover border-border rounded-xl">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-foreground">
                  Registrar Nuevo Gasto
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Ingresa los detalles del egreso operativo o caja chica.
                </DialogDescription>
              </DialogHeader>
              <ExpenseForm
                formData={formData}
                setFormData={onFormDataChange}
                catData={catData}
                handleCreateExpense={handleCreateExpense}
                isSaving={isSaving}
                setIsOpen={onExpenseClose}
              />
            </DialogContent>
          </Dialog>
        </>
      }
    />
  );
}
