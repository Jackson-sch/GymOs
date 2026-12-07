"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { createClassAction, updateClassAction } from "@/lib/actions/classes-actions";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { generateClassOccurrences } from "@/lib/class-recurrence";
import { cn } from "@/lib/utils";

const WEEK_DAYS = [
  { day: 1, label: "L" },
  { day: 2, label: "M" },
  { day: 3, label: "X" },
  { day: 4, label: "J" },
  { day: 5, label: "V" },
  { day: 6, label: "S" },
  { day: 0, label: "D" },
] as const;

const classSchema = z.object({
  name: z.string().min(3, "Mínimo 3 caracteres"),
  description: z.string().optional(),
  startTime: z.string().min(1, "Fecha y hora requerida"),
  durationMins: z.string().refine((val) => !isNaN(parseInt(val)), "Inválido"),
  maxCapacity: z.string().refine((val) => !isNaN(parseInt(val)), "Inválido"),
  trainerId: z.string().min(1, "Entrenador requerido"),
  location: z.string().optional(),
  status: z.string().optional(),
  isRecurring: z.boolean(),
  recurrenceWeeks: z.string().optional().refine((val) => !val || !isNaN(parseInt(val)), "Número inválido"),
  recurrenceDays: z.array(z.number()).optional(),
});

type ClassFormValues = z.infer<typeof classSchema>;

interface ClassFormProps {
  initialData?: any;
  trainers: any[];
  onSuccess: () => void;
}

export function ClassForm({ initialData, trainers, onSuccess }: ClassFormProps) {
  const [loading, setLoading] = React.useState(false);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<ClassFormValues>({
    resolver: zodResolver(classSchema),
    defaultValues: initialData ? {
      name: initialData.name || "",
      description: initialData.description || "",
      startTime: new Date(initialData.startTime).toISOString().slice(0, 16),
      durationMins: initialData.durationMins?.toString() || "60",
      maxCapacity: initialData.maxCapacity?.toString() || "20",
      trainerId: initialData.trainerId || "",
      location: initialData.location || "Sala Principal",
      status: initialData.status || "ACTIVE",
      isRecurring: Boolean(initialData.isRecurring),
      recurrenceWeeks: "4",
      recurrenceDays: []
    } : {
      location: "Sala Principal",
      durationMins: "60",
      maxCapacity: "20",
      isRecurring: false,
      recurrenceWeeks: "4",
      recurrenceDays: []
    }
  });

  const isRecurring = watch("isRecurring");
  const recurrenceWeeks = watch("recurrenceWeeks");
  const startTimeVal = watch("startTime");
  const durationVal = watch("durationMins");
  const recurrenceDays = watch("recurrenceDays") || [];

  const toggleDay = (day: number) => {
    const exists = recurrenceDays.includes(day);
    const next = exists
      ? recurrenceDays.filter((d) => d !== day)
      : [...recurrenceDays, day];
    setValue("recurrenceDays", next);
  };

  const previewCount = React.useMemo(() => {
    if (!isRecurring) return 1;
    const start = startTimeVal ? new Date(startTimeVal) : new Date();
    const safeStart = isNaN(start.getTime()) ? new Date() : start;
    const weeks = parseInt(recurrenceWeeks || "1", 10);
    const dur = parseInt(durationVal || "60", 10);
    return generateClassOccurrences({
      startTime: safeStart,
      durationMins: Number.isFinite(dur) ? dur : 60,
      recurrenceWeeks: Number.isFinite(weeks) ? weeks : 1,
      recurrenceDays,
    }).length;
  }, [isRecurring, startTimeVal, recurrenceWeeks, durationVal, recurrenceDays]);

  const onSubmit = async (values: ClassFormValues) => {
    setLoading(true);
    const result = initialData 
      ? await updateClassAction(initialData.id, values)
      : await createClassAction(values);

    if (result.success) {
      toast.success(
        initialData 
          ? "Clase actualizada" 
          : values.isRecurring 
            ? `Programadas ${(result as any).count || 1} sesiones correctamente`
            : "Clase programada"
      );
      onSuccess();
    } else {
      toast.error(result.error);
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Nombre de Clase</Label>
          <Input {...register("name")} className="bg-background border-border h-10" placeholder="Yoga Flow" />
          {errors.name && <p className="text-xs text-danger font-medium">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Entrenador</Label>
          <Select onValueChange={(v) => setValue("trainerId", v)} defaultValue={initialData?.trainerId}>
            <SelectTrigger className="bg-background border-border text-foreground h-10 w-full">
              <SelectValue placeholder="Seleccionar..." />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border text-popover-foreground">
              {trainers.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.fullName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.trainerId && <p className="text-xs text-danger font-medium">{errors.trainerId.message}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">Descripción</Label>
        <Textarea {...register("description")} className="bg-background border-border" placeholder="Detalles de la sesión..." />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Fecha y Hora</Label>
          <Input {...register("startTime")} type="datetime-local" className="bg-background border-border h-10" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Ubicación / Sala</Label>
          <Input {...register("location")} className="bg-background border-border h-10" placeholder="Sala Principal" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Duración (min)</Label>
          <Input {...register("durationMins")} type="number" className="bg-background border-border h-10" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Capacidad Máx.</Label>
          <Input {...register("maxCapacity")} type="number" className="bg-background border-border h-10" />
        </div>
      </div>

      {!initialData && (
        <div className="p-4 rounded-xl bg-surface border border-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-xs font-semibold">Repetir semanalmente</Label>
              <p className="text-xs text-muted-foreground">Generar múltiples sesiones automáticamente</p>
            </div>
            <input
              type="checkbox"
              {...register("isRecurring")}
              className="size-4 rounded border-border bg-background text-primary focus:ring-primary/20 accent-primary"
            />
          </div>

          {isRecurring && (
            <div className="pt-2 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Días de la semana (opcional: si no eliges, repite el mismo día)
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((item) => {
                    const selected = recurrenceDays.includes(item.day);
                    return (
                      <button
                        key={item.day}
                        type="button"
                        onClick={() => toggleDay(item.day)}
                        className={cn(
                          "size-9 rounded-lg border text-xs font-semibold transition-colors cursor-pointer",
                          selected
                            ? "bg-primary text-primary-foreground border-primary shadow-glow"
                            : "bg-surface-2 border-border text-muted-foreground hover:text-foreground hover:border-border-strong"
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex-1 space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">Durante cuántas semanas</Label>
                  <Input
                    {...register("recurrenceWeeks")}
                    type="number"
                    min={1}
                    max={52}
                    className="bg-background border-border h-10"
                    placeholder="Ej: 4"
                  />
                  {errors.recurrenceWeeks && <p className="text-xs text-danger font-medium">{errors.recurrenceWeeks.message}</p>}
                </div>
                <div className="flex-1 pt-5">
                  <p className="text-xs text-muted-foreground">
                    Se programarán{" "}
                    <span className="font-mono font-semibold text-foreground">{previewCount}</span>{" "}
                    sesiones en total.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <Button
        type="submit"
        disabled={loading}
        className="w-full h-11 rounded-lg font-semibold gap-2"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {initialData ? "Actualizar Horario" : "Programar Sesión"}
      </Button>
    </form>
  );
}
