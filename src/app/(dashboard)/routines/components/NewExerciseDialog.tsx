"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Loader2 } from "lucide-react";

interface NewExerciseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formState: {
    name: string;
    muscleGroup: string;
    description: string;
    demoUrl: string;
  };
  setFormState: React.Dispatch<
    React.SetStateAction<{
      name: string;
      muscleGroup: string;
      description: string;
      demoUrl: string;
    }>
  >;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
}

export function NewExerciseDialog({
  open,
  onOpenChange,
  formState,
  setFormState,
  onSubmit,
  isLoading,
}: NewExerciseDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-9 gap-1.5">
          <Plus className="size-4" />
          Nuevo Ejercicio
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-popover border-border text-foreground max-w-md rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-foreground">
            Registrar Nuevo Ejercicio
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Añade movimientos a la biblioteca del gimnasio con guía de ejecución.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              Nombre del Ejercicio
            </Label>
            <Input
              value={formState.name}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Ej: Sentadilla Búlgara con Mancuernas"
              className="bg-background border-border h-10 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              Grupo Muscular Principal
            </Label>
            <Select
              value={formState.muscleGroup}
              onValueChange={(val) =>
                setFormState((prev) => ({ ...prev, muscleGroup: val }))
              }
            >
              <SelectTrigger className="bg-background border-border h-10 text-sm">
                <SelectValue placeholder="Seleccionar grupo" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                <SelectItem value="Pecho">Pecho (Pectoral)</SelectItem>
                <SelectItem value="Espalda">Espalda (Dorsal/Trapecio)</SelectItem>
                <SelectItem value="Piernas">Piernas (Cuádriceps/Isquios)</SelectItem>
                <SelectItem value="Brazos">Brazos (Bíceps/Tríceps)</SelectItem>
                <SelectItem value="Hombros">Hombros (Deltoides)</SelectItem>
                <SelectItem value="Core">Core (Abdomen/Lumbar)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              URL de Demostración (Video YouTube / GIF)
            </Label>
            <Input
              value={formState.demoUrl}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, demoUrl: e.target.value }))
              }
              placeholder="https://youtube.com/watch?v=..."
              className="bg-background border-border h-10 text-sm font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-ex-desc" className="text-xs font-medium text-muted-foreground">
              Instrucciones Técnicas de Ejecución
            </Label>
            <Textarea
              id="new-ex-desc"
              value={formState.description}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Consejos de postura, respiración y recorrido del movimiento..."
              rows={3}
              className="bg-background border-border text-sm resize-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading} className="gap-2">
              {isLoading && <Loader2 className="size-3.5 animate-spin" />}
              Guardar Ejercicio
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
