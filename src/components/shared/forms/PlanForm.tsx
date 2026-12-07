"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { createPlanAction, updatePlanAction } from "@/lib/actions/plans-actions";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

const planSchema = z.object({
  name: z.string().min(3, "Mínimo 3 caracteres"),
  description: z.string().optional(),
  price: z.string().refine((val) => !isNaN(parseFloat(val)), "Precio inválido"),
  durationDays: z.string().refine((val) => !isNaN(parseInt(val)), "Duración inválida"),
  maxFreezeDays: z.string().optional(),
  totalSessions: z.string().optional(),
  accessStartHour: z.string().optional(),
  accessEndHour: z.string().optional(),
  category: z.string().min(1, "Categoría requerida"),
  allowedClasses: z.boolean(),
});

type PlanFormValues = z.infer<typeof planSchema>;

interface PlanFormProps {
  initialData?: any;
  onSuccess: () => void;
}

export function PlanForm({ initialData, onSuccess }: PlanFormProps) {
  const [loading, setLoading] = React.useState(false);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<PlanFormValues>({
    resolver: zodResolver(planSchema),
    defaultValues: initialData ? {
      ...initialData,
      price: initialData.price.toString(),
      durationDays: initialData.durationDays.toString(),
      maxFreezeDays: initialData.maxFreezeDays?.toString() || "0",
      totalSessions: initialData.totalSessions?.toString() || "",
      accessStartHour: initialData.accessStartHour?.toString() || "",
      accessEndHour: initialData.accessEndHour?.toString() || "",
      allowedClasses: initialData.allowedClasses ?? false,
    } : {
      allowedClasses: false,
      category: "GENERAL",
      name: "",
      description: "",
      price: "",
      durationDays: "",
      maxFreezeDays: "0",
      totalSessions: "",
      accessStartHour: "",
      accessEndHour: "",
    }
  });

  const allowedClasses = watch("allowedClasses");

  const onSubmit = async (values: PlanFormValues) => {
    setLoading(true);
    const result = initialData 
      ? await updatePlanAction(initialData.id, values)
      : await createPlanAction(values);

    if (result.success) {
      toast.success(initialData ? "Plan actualizado" : "Plan creado");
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
          <Label className="text-xs font-medium text-muted-foreground">Nombre del Plan</Label>
          <Input {...register("name")} className="bg-background border-border h-10" placeholder="Anual VIP" />
          {errors.name && <p className="text-xs text-danger font-medium">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Categoría</Label>
          <Input {...register("category")} className="bg-background border-border h-10" placeholder="FITNESS" />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">Descripción</Label>
        <Textarea {...register("description")} className="bg-background border-border" placeholder="Describe los beneficios..." />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Precio (S/.)</Label>
          <Input {...register("price")} className="bg-background border-border h-10 font-mono" placeholder="120.00" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Días (Duración)</Label>
          <Input {...register("durationDays")} className="bg-background border-border h-10 font-mono" placeholder="30" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Días Congelación</Label>
          <Input {...register("maxFreezeDays")} className="bg-background border-border h-10 font-mono" placeholder="15" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Sesiones (opcional)</Label>
          <Input
            {...register("totalSessions")}
            type="number"
            min="1"
            className="bg-background border-border h-10 font-mono"
            placeholder="Ilimitado"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Hora inicio (0-23)</Label>
          <Input
            {...register("accessStartHour")}
            type="number"
            min="0"
            max="23"
            className="bg-background border-border h-10 font-mono"
            placeholder="06"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Hora fin (0-23)</Label>
          <Input
            {...register("accessEndHour")}
            type="number"
            min="0"
            max="23"
            className="bg-background border-border h-10 font-mono"
            placeholder="16"
          />
        </div>
      </div>

      <div className="flex items-center space-x-2.5 p-3.5 rounded-lg bg-surface border border-border">
        <Checkbox
          id="allowedClasses"
          checked={allowedClasses}
          onCheckedChange={(checked) => setValue("allowedClasses", !!checked)}
        />
        <Label htmlFor="allowedClasses" className="text-xs cursor-pointer">Permitir acceso a Clases Grupales</Label>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full h-11 rounded-lg font-semibold gap-2"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {initialData ? "Guardar Cambios" : "Crear Plan Maestro"}
      </Button>
    </form>
  );
}
