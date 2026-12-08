"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createMemberAction, updateMemberAction } from "@/lib/actions/members-actions";
import { capitalizeProperName, formatCurrency } from "@/lib/formats";
import { toast } from "sonner";
import { CreditCard, Loader2, Save, Sparkles } from "lucide-react";
import { ImageUpload } from "@/components/shared/ImageUpload";
import { DatePicker } from "@/components/ui/date-picker";

const memberSchema = z.object({
  fullName: z.string().min(3, "Mínimo 3 caracteres"),
  email: z.union([z.email({ message: "Email inválido" }), z.literal("")]).optional(),
  phone: z.string().min(7, "Teléfono inválido"),
  dni: z.union([z.string().min(5, "DNI inválido"), z.literal("")]).optional(),
  address: z.string().optional(),
  pin: z.string().optional(),
  photo: z.string().optional(),
  birthDate: z.string().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "DELETED"]),
});

type MemberFormValues = z.infer<typeof memberSchema>;

interface MemberFormProps {
  initialData?: any;
  plans?: any[];
  onSuccess?: () => void;
}

const PAYMENT_METHODS = [
  { value: "CASH", label: "Efectivo" },
  { value: "YAPE", label: "Yape" },
  { value: "PLIN", label: "Plin" },
  { value: "CARD", label: "Tarjeta" },
  { value: "TRANSFER", label: "Transferencia" },
];

export function MemberForm({ initialData, plans = [], onSuccess }: MemberFormProps) {
  const [loading, setLoading] = React.useState(false);
  const [activatePlan, setActivatePlan] = React.useState(false);
  const [initialPlanId, setInitialPlanId] = React.useState("");
  const [initialPaymentMethod, setInitialPaymentMethod] = React.useState("CASH");
  const [initialDiscount, setInitialDiscount] = React.useState("");
  const [initialAmountPaid, setInitialAmountPaid] = React.useState("");

  const activePlans = React.useMemo(
    () => plans.filter((p) => p.isActive !== false),
    [plans]
  );

  const selectedPlan = activePlans.find((p) => p.id === initialPlanId);
  const basePrice = Number(selectedPlan?.price ?? 0);
  const parsedDiscount = Math.max(0, Number(initialDiscount || 0));
  const netTotal = Math.max(0, Number((basePrice - parsedDiscount).toFixed(2)));
  const parsedAmountPaid =
    initialAmountPaid !== ""
      ? Math.min(netTotal, Math.max(0, Number(initialAmountPaid)))
      : netTotal;
  const pendingBalance =
    activatePlan && selectedPlan && initialPaymentMethod
      ? Math.max(0, Number((netTotal - parsedAmountPaid).toFixed(2)))
      : 0;

  const form = useForm<MemberFormValues>({
    resolver: zodResolver(memberSchema),
    defaultValues: initialData
      ? {
          fullName: initialData.fullName || "",
          email: initialData.email || "",
          phone: initialData.phone || "",
          dni: initialData.dni || "",
          address: initialData.address || "",
          pin: initialData.pin || "",
          photo: initialData.photo || "",
          birthDate: initialData.birthDate
            ? new Date(initialData.birthDate).toISOString().split("T")[0]
            : "",
          status: initialData.status || "ACTIVE",
        }
      : {
          fullName: "",
          email: "",
          phone: "",
          dni: "",
          address: "",
          pin: "",
          photo: "",
          birthDate: "",
          status: "ACTIVE",
        },
  });

  const onSubmit = async (values: MemberFormValues) => {
    if (loading) return;
    if (!initialData && activatePlan && !initialPlanId) {
      toast.error("Selecciona un plan para activar la membresía");
      return;
    }

    setLoading(true);
    try {
      const normalizedValues: MemberFormValues = {
        ...values,
        fullName: capitalizeProperName(values.fullName),
      };
      const result = initialData
        ? await updateMemberAction(initialData.id, normalizedValues)
        : await createMemberAction({
            ...normalizedValues,
            ...(activatePlan && initialPlanId
              ? {
                  initialPlanId,
                  initialPaymentMethod: initialPaymentMethod || undefined,
                  initialDiscount: parsedDiscount > 0 ? parsedDiscount : undefined,
                  initialAmountPaid:
                    initialPaymentMethod && initialAmountPaid !== ""
                      ? parsedAmountPaid
                      : undefined,
                }
              : {}),
          });

      if (result.success) {
        toast.success(
          initialData
            ? "Socio actualizado"
            : activatePlan && initialPlanId
              ? "Socio registrado con membresía activa"
              : "Socio registrado"
        );
        onSuccess?.();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Error al procesar los datos del socio");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium text-muted-foreground">
                  Nombre Completo
                </FormLabel>
                <FormControl>
                  <Input
                    className="bg-background border-border h-10"
                    placeholder="Ej. Juan Pérez"
                    {...field}
                    onBlur={(e) => {
                      field.onBlur();
                      const formatted = capitalizeProperName(e.target.value);
                      if (formatted !== field.value) {
                        field.onChange(formatted);
                      }
                    }}
                  />
                </FormControl>
                <FormMessage className="text-xs font-medium" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="dni"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium text-muted-foreground">
                  DNI / Documento (Opcional)
                </FormLabel>
                <FormControl>
                  <Input
                    className="bg-background border-border h-10 font-mono"
                    placeholder="88888888"
                    {...field}
                  />
                </FormControl>
                <FormMessage className="text-xs font-medium" />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium text-muted-foreground">
                  Email Personal (Opcional)
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    className="bg-background border-border h-10"
                    placeholder="juan@ejemplo.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage className="text-xs font-medium" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium text-muted-foreground">
                  Teléfono
                </FormLabel>
                <FormControl>
                  <Input
                    className="bg-background border-border h-10"
                    placeholder="+51 999..."
                    {...field}
                  />
                </FormControl>
                <FormMessage className="text-xs font-medium" />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium text-muted-foreground">
                  Dirección (Opcional)
                </FormLabel>
                <FormControl>
                  <Input
                    className="bg-background border-border h-10"
                    placeholder="Calle Ejemplo 123..."
                    {...field}
                  />
                </FormControl>
                <FormMessage className="text-xs font-medium" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="pin"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium text-muted-foreground">
                  PIN de Acceso (4-6 dígitos)
                </FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    maxLength={6}
                    className="bg-background border-border h-10 tracking-widest font-mono"
                    placeholder="••••"
                    {...field}
                  />
                </FormControl>
                <FormMessage className="text-xs font-medium" />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="birthDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium text-muted-foreground">
                  Fecha de Nacimiento
                </FormLabel>
                <FormControl>
                  <DatePicker
                    value={field.value}
                    onChange={(date) =>
                      field.onChange(date ? date.toISOString().split("T")[0] : "")
                    }
                    placeholder="Seleccionar fecha de nacimiento..."
                  />
                </FormControl>
                <FormMessage className="text-xs font-medium" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium text-muted-foreground">
                  Estado
                </FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="bg-background border-border text-foreground h-10 w-full">
                      <SelectValue placeholder="Seleccionar estado" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-popover border-border text-popover-foreground">
                    <SelectItem value="ACTIVE">Activo</SelectItem>
                    <SelectItem value="INACTIVE">Inactivo</SelectItem>
                    <SelectItem value="SUSPENDED">Suspendido</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage className="text-xs font-medium" />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="photo"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs font-medium text-muted-foreground">
                Foto de Perfil (Opcional)
              </FormLabel>
              <FormControl>
                <ImageUpload
                  value={field.value}
                  onChange={(url) => field.onChange(url || "")}
                  onRemove={() => field.onChange("")}
                />
              </FormControl>
              <FormMessage className="text-xs font-medium" />
            </FormItem>
          )}
        />

        {!initialData && activePlans.length > 0 && (
          <div className="p-4 rounded-xl bg-surface-2 border border-border space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <Label className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
                  <Sparkles className="size-3.5 text-primary" />
                  Activar membresía y cobrar ahora
                </Label>
                <p className="text-xs text-muted-foreground">
                  Crea la ficha, activa el plan y registra el pago en un solo paso.
                </p>
              </div>
              <input
                type="checkbox"
                checked={activatePlan}
                onChange={(e) => setActivatePlan(e.target.checked)}
                aria-label="Activar membresía y cobrar ahora"
                className="size-4 rounded border-border bg-background text-primary accent-primary cursor-pointer"
              />
            </div>

            {activatePlan && (
              <div className="space-y-3 pt-2 border-t border-border">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Plan de Membresía *
                    </Label>
                    <Select value={initialPlanId} onValueChange={setInitialPlanId}>
                      <SelectTrigger className="bg-background border-border h-10 w-full">
                        <SelectValue placeholder="Seleccionar plan..." />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border text-popover-foreground">
                        {activePlans.map((plan) => (
                          <SelectItem key={plan.id} value={plan.id}>
                            {plan.name} — {formatCurrency(plan.price)} ({plan.durationDays}d)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Método de Pago
                    </Label>
                    <Select
                      value={initialPaymentMethod}
                      onValueChange={setInitialPaymentMethod}
                    >
                      <SelectTrigger className="bg-background border-border h-10 w-full">
                        <SelectValue placeholder="Solo activar sin cobro" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border text-popover-foreground">
                        {PAYMENT_METHODS.map((pm) => (
                          <SelectItem key={pm.value} value={pm.value}>
                            <span className="inline-flex items-center gap-2">
                              <CreditCard className="size-3.5 text-muted-foreground" />
                              {pm.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {selectedPlan && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-muted-foreground">
                        Descuento S/ (opcional)
                      </Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={initialDiscount}
                        onChange={(e) => setInitialDiscount(e.target.value)}
                        placeholder="0.00"
                        className="h-10 font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-muted-foreground">
                        Monto recibido S/ (vacío = total)
                      </Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        max={netTotal}
                        value={initialAmountPaid}
                        onChange={(e) => setInitialAmountPaid(e.target.value)}
                        placeholder={netTotal.toFixed(2)}
                        className="h-10 font-mono"
                      />
                    </div>
                  </div>
                )}

                {selectedPlan && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-card border border-border px-3 py-2 text-xs">
                    <span className="text-muted-foreground">
                      Total neto:{" "}
                      <strong className="font-mono text-foreground">
                        {formatCurrency(netTotal)}
                      </strong>
                    </span>
                    {pendingBalance > 0 ? (
                      <Badge variant="warning" className="font-mono tabular-nums">
                        Saldo pendiente: {formatCurrency(pendingBalance)}
                      </Badge>
                    ) : (
                      <Badge variant="success" className="font-mono tabular-nums">
                        Pago completo
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-lg font-semibold gap-2"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {initialData ? "Actualizar Socio" : "Registrar Socio"}
        </Button>
      </form>
    </Form>
  );
}
