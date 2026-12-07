"use client";

import React, { useState } from "react";
import { Dumbbell, Plus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Form } from "@/components/ui/form";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { addExercisesToPlanAction } from "@/lib/actions/routine-management-actions";
import { RoutineExerciseRow } from "./RoutineExerciseRow";
import { toast } from "sonner";

const addExercisesSchema = z.object({
  exercises: z
    .array(
      z.object({
        exerciseId: z.string().min(1, "Selecciona un ejercicio"),
        day: z.string().min(1, "Selecciona un día"),
        sets: z.number().min(1, "Mínimo 1 set"),
        reps: z.string().min(1, "Ingresa las repeticiones"),
        notes: z.string().optional(),
      }),
    )
    .min(1, "Añade al menos un ejercicio"),
});

type AddExercisesFormValues = z.infer<typeof addExercisesSchema>;

interface PlanAddExercisesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: any;
  exercises: any[];
  onRoutinesUpdated?: (updatedRoutines: any[]) => void;
}

export function PlanAddExercisesDialog({
  open,
  onOpenChange,
  plan,
  exercises,
  onRoutinesUpdated,
}: PlanAddExercisesDialogProps) {
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<AddExercisesFormValues>({
    resolver: zodResolver(addExercisesSchema),
    defaultValues: {
      exercises: [{ exerciseId: "", day: "Lunes", sets: 3, reps: "12", notes: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    name: "exercises",
    control: form.control,
  });

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      form.reset({
        exercises: [{ exerciseId: "", day: "Lunes", sets: 3, reps: "12", notes: "" }],
      });
    }
  }

  const handleSubmit = async (values: AddExercisesFormValues) => {
    const routineIds = (plan.routines || []).map((r: any) => r.id).filter(Boolean);
    if (routineIds.length === 0) return;

    setIsSaving(true);
    try {
      const baseOrder = plan.routines?.[0]?.exercises?.length || 0;
      const result = await addExercisesToPlanAction({
        routineIds,
        exercises: values.exercises.map((ex, i) => ({
          ...ex,
          order: baseOrder + i,
        })),
      });

      if (result.success && Array.isArray(result.data)) {
        toast.success("Ejercicios agregados al plan");
        onRoutinesUpdated?.(result.data as any[]);
        onOpenChange(false);
      } else {
        toast.error(result.error || "No se pudieron agregar los ejercicios");
      }
    } catch {
      toast.error("Error al guardar los ejercicios");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-popover border border-border rounded-xl shadow-md">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border shrink-0">
          <div className="flex items-start gap-3.5 pr-8">
            <div className="size-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <Dumbbell className="size-5" />
            </div>
            <div className="space-y-1 text-left">
              <DialogTitle className="text-lg font-semibold text-foreground">
                Agregar Ejercicios al Plan
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Los ejercicios se añadirán a{" "}
                <span className="font-semibold text-foreground">{plan.name}</span> para los{" "}
                {plan.routines?.length || 0} socios vinculados.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-foreground">Nuevos Ejercicios</h3>
                  <Badge variant="neutral" className="font-mono tabular-nums">
                    {fields.length}
                  </Badge>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    append({ exerciseId: "", day: "Lunes", sets: 3, reps: "12", notes: "" })
                  }
                  className="gap-1.5"
                >
                  <Plus className="size-4" />
                  Añadir Fila
                </Button>
              </div>

              <div className="space-y-3">
                {fields.map((field, idx) => (
                  <RoutineExerciseRow
                    key={field.id}
                    form={form}
                    index={idx}
                    exercises={exercises}
                    onRemove={remove}
                  />
                ))}
              </div>

              {form.formState.errors.exercises && (
                <p className="text-xs font-medium text-danger text-center pt-1">
                  {form.formState.errors.exercises.message}
                </p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-border bg-surface shrink-0 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {fields.length}{" "}
                {fields.length === 1 ? "ejercicio por agregar" : "ejercicios por agregar"}
              </p>
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isSaving}
                  className="flex-1 sm:flex-initial"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving || fields.length === 0}
                  className="gap-2 flex-1 sm:flex-initial"
                >
                  {isSaving && <Loader2 className="size-4 animate-spin" />}
                  {isSaving ? "Guardando..." : "Guardar Ejercicios"}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
