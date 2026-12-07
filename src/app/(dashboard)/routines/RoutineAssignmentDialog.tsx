"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, UserPlus, Dumbbell, UserCheck, Loader2, ClipboardList } from "lucide-react";
import { assignRoutineAction } from "@/lib/actions/routine-management-actions";
import { toast } from "sonner";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { MemberCombobox } from "@/components/shared/MemberCombobox";
import { Combobox } from "@/components/ui/combobox";
import { RoutineExerciseRow } from "./components/RoutineExerciseRow";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/app";

interface Props {
  members: any[];
  trainers: any[];
  exercises: any[];
  onSuccess: (newRoutine: any) => void;
}

const routineSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  description: z.string().optional(),
  memberId: z.string().min(1, "Debes seleccionar un socio"),
  trainerId: z.string().min(1, "Debes seleccionar un entrenador"),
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

export type RoutineFormValues = z.infer<typeof routineSchema>;

export function RoutineAssignmentDialog({ members, trainers, exercises, onSuccess }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const form = useForm<RoutineFormValues>({
    resolver: zodResolver(routineSchema),
    defaultValues: {
      name: "",
      description: "",
      memberId: "",
      trainerId: "",
      exercises: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    name: "exercises",
    control: form.control,
  });

  const onSubmit = async (values: RoutineFormValues) => {
    setLoading(true);
    try {
      const data = {
        ...values,
        exercises: values.exercises.map((ex, i) => ({ ...ex, order: i })),
      };

      const result = await assignRoutineAction(data);
      if (result.success) {
        toast.success("Rutina asignada correctamente");
        onSuccess(result.data);
        setOpen(false);
        form.reset();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error al guardar la rutina");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-9 gap-1.5">
          <UserPlus className="size-4" />
          Asignar Nueva Rutina
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-popover border border-border rounded-xl shadow-md">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border shrink-0">
          <div className="flex items-start gap-3.5 pr-8">
            <div className="size-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <ClipboardList className="size-5" />
            </div>
            <div className="space-y-1 text-left">
              <DialogTitle className="text-lg font-semibold text-foreground">
                Asignar Plan de Entrenamiento
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Configura los detalles generales y prescribe los ejercicios semanales para el socio.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-5 space-y-6">
              {/* General Info */}
              <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
                <div className="border-b border-border pb-2.5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Detalles del Plan & Asignación
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-xs font-medium text-muted-foreground">
                          Nombre del Plan
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ej: Ganancia de Masa"
                            className="h-10 rounded-lg bg-background border-border"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="memberId"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-xs font-medium text-muted-foreground">
                          Socio
                        </FormLabel>
                        <FormControl>
                          <MemberCombobox
                            members={members}
                            value={field.value}
                            onChange={field.onChange}
                            triggerClassName="h-10 rounded-lg bg-background border-border"
                          />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-xs font-medium text-muted-foreground">
                          Descripción
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Objetivos y recomendaciones..."
                            className="h-10 rounded-lg bg-background border-border"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="trainerId"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-xs font-medium text-muted-foreground">
                          Entrenador
                        </FormLabel>
                        <FormControl>
                          <Combobox
                            items={trainers.map((t) => ({ label: t.fullName, value: t.id }))}
                            value={field.value}
                            onSelect={field.onChange}
                            placeholder="Seleccionar entrenador"
                            searchPlaceholder="Buscar entrenador..."
                            triggerClassName="h-10 rounded-lg bg-background border-border"
                            icon={UserCheck}
                          />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Exercises List */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-foreground">Ejercicios</h3>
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
                    Añadir Ejercicio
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

                  {fields.length === 0 && (
                    <EmptyState
                      icon={Dumbbell}
                      title="No hay ejercicios añadidos a esta rutina"
                      description="Agrega al menos un ejercicio con sus series, repeticiones y día asignado."
                      action={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            append({ exerciseId: "", day: "Lunes", sets: 3, reps: "12", notes: "" })
                          }
                          className="gap-1.5"
                        >
                          <Plus className="size-3.5" />
                          Añadir primer ejercicio
                        </Button>
                      }
                    />
                  )}

                  {form.formState.errors.exercises && (
                    <p className="text-xs font-medium text-danger text-center pt-1">
                      {form.formState.errors.exercises.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-4 border-t border-border bg-surface shrink-0 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {fields.length === 0
                  ? "Añade al menos 1 ejercicio para continuar"
                  : `${fields.length} ${fields.length === 1 ? "ejercicio configurado" : "ejercicios configurados"}`}
              </p>
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={loading}
                  className="flex-1 sm:flex-initial"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 sm:flex-initial gap-2"
                >
                  {loading && <Loader2 className="size-4 animate-spin" />}
                  {loading ? "Guardando..." : "Asignar Rutina al Socio"}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
