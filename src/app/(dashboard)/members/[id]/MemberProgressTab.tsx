"use client";

import React, { type SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, TrendingUp, Camera } from "lucide-react";
import { StackedAreaChart } from "@/components/charts/StackedAreaChart";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "sonner";
import { addBodyMetricAction } from "@/lib/actions/anthropometry-actions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ImageUpload } from "@/components/shared/ImageUpload";
import Image from "next/image";
import { Section, EmptyState } from "@/components/app";

interface BodyMetric {
  id: string;
  weight?: number | null;
  height?: number | null;
  bodyFat?: number | null;
  muscle?: number | null;
  photoFrontUrl?: string | null;
  photoBackUrl?: string | null;
  photoSideUrl?: string | null;
  measuredAt?: string | Date | null;
  createdAt?: string | Date;
  date?: string | Date;
}

const progressReducer = (state: any, action: any) => {
  switch (action.type) {
    case "SET_METRICS":
      return { ...state, metrics: action.payload };
    case "ADD_METRIC":
      return { ...state, metrics: [...state.metrics, action.payload] };
    case "SET_ADDING":
      return { ...state, isAdding: action.payload };
    case "SET_SUBMITTING":
      return { ...state, isSubmitting: action.payload };
    case "UPDATE_FORM":
      return { ...state, formData: { ...state.formData, ...action.payload } };
    case "RESET_FORM":
      return {
        ...state,
        formData: {
          weight: "",
          height: "",
          bodyFat: "",
          muscle: "",
          notes: "",
          photoFrontUrl: "",
          photoBackUrl: "",
          photoSideUrl: "",
        },
      };
    case "SET_MOUNTED":
      return { ...state, mounted: true };
    default:
      return state;
  }
};

export function MemberProgressTab({ member }: { member: any }) {
  const [state, dispatch] = React.useReducer(progressReducer, {
    metrics: member.bodyMetrics || [],
    isAdding: false,
    isSubmitting: false,
    mounted: false,
    formData: {
      weight: "",
      height: "",
      bodyFat: "",
      muscle: "",
      notes: "",
      photoFrontUrl: "",
      photoBackUrl: "",
      photoSideUrl: "",
    },
  });

  const { metrics, isAdding, isSubmitting, formData, mounted } = state;

  React.useEffect(() => {
    dispatch({ type: "SET_MOUNTED" });
  }, []);

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    dispatch({ type: "SET_SUBMITTING", payload: true });

    const data = {
      memberId: member.id,
      weight: formData.weight ? parseFloat(formData.weight) : undefined,
      height: formData.height ? parseFloat(formData.height) : undefined,
      bodyFat: formData.bodyFat ? parseFloat(formData.bodyFat) : undefined,
      muscle: formData.muscle ? parseFloat(formData.muscle) : undefined,
      notes: formData.notes,
      photoFrontUrl: formData.photoFrontUrl || undefined,
      photoBackUrl: formData.photoBackUrl || undefined,
      photoSideUrl: formData.photoSideUrl || undefined,
    };

    const res = await addBodyMetricAction(data);
    if (res.success && res.metric) {
      toast.success("Métrica registrada con éxito");
      dispatch({ type: "ADD_METRIC", payload: res.metric });
      dispatch({ type: "SET_ADDING", payload: false });
      dispatch({ type: "RESET_FORM" });
    } else {
      toast.error(res.error || "Error al registrar métrica");
    }

    dispatch({ type: "SET_SUBMITTING", payload: false });
  };

  const weightData = metrics.reduce((acc: { name: string; value: number }[], m: BodyMetric) => {
    if (m.weight) {
      const date = m.measuredAt || m.createdAt || m.date || new Date();
      acc.push({
        name: format(new Date(date), "dd/MM", { locale: es }),
        value: Number(m.weight),
      });
    }
    return acc;
  }, []);

  const latestWithPhotos = metrics
    .slice()
    .reverse()
    .find((m: any) => m.photoFrontUrl || m.photoBackUrl || m.photoSideUrl);

  return (
    <div className="space-y-6" suppressHydrationWarning>
      <div className="flex justify-between items-center gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Progreso Corporal</h2>
          <p className="text-xs text-muted-foreground">
            Seguimiento antropométrico y comparativa visual
          </p>
        </div>
        <Dialog
          open={isAdding}
          onOpenChange={(val) => dispatch({ type: "SET_ADDING", payload: val })}
        >
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="size-4" /> Nueva Métrica
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-popover border-border sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Registrar Medidas y Fotos
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-5 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">Peso (kg)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.weight}
                    onChange={(e) =>
                      dispatch({ type: "UPDATE_FORM", payload: { weight: e.target.value } })
                    }
                    className="bg-background border-border h-10 font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">Estatura (cm)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.height}
                    onChange={(e) =>
                      dispatch({ type: "UPDATE_FORM", payload: { height: e.target.value } })
                    }
                    className="bg-background border-border h-10 font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">% Grasa</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.bodyFat}
                    onChange={(e) =>
                      dispatch({ type: "UPDATE_FORM", payload: { bodyFat: e.target.value } })
                    }
                    className="bg-background border-border h-10 font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">% Músculo</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.muscle}
                    onChange={(e) =>
                      dispatch({ type: "UPDATE_FORM", payload: { muscle: e.target.value } })
                    }
                    className="bg-background border-border h-10 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-border">
                <Label className="text-xs font-semibold text-foreground">
                  Fotos de Progreso (Opcional)
                </Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col items-center gap-2 bg-surface p-4 rounded-xl border border-border">
                    <span className="text-xs font-medium text-primary">Frontal</span>
                    <ImageUpload
                      value={formData.photoFrontUrl}
                      onChange={(url) =>
                        dispatch({ type: "UPDATE_FORM", payload: { photoFrontUrl: url } })
                      }
                      onRemove={() =>
                        dispatch({ type: "UPDATE_FORM", payload: { photoFrontUrl: "" } })
                      }
                      disabled={isSubmitting}
                      className="w-32 h-32"
                    />
                  </div>
                  <div className="flex flex-col items-center gap-2 bg-surface p-4 rounded-xl border border-border">
                    <span className="text-xs font-medium text-primary">Espalda</span>
                    <ImageUpload
                      value={formData.photoBackUrl}
                      onChange={(url) =>
                        dispatch({ type: "UPDATE_FORM", payload: { photoBackUrl: url } })
                      }
                      onRemove={() =>
                        dispatch({ type: "UPDATE_FORM", payload: { photoBackUrl: "" } })
                      }
                      disabled={isSubmitting}
                      className="w-32 h-32"
                    />
                  </div>
                  <div className="flex flex-col items-center gap-2 bg-surface p-4 rounded-xl border border-border">
                    <span className="text-xs font-medium text-primary">Perfil</span>
                    <ImageUpload
                      value={formData.photoSideUrl}
                      onChange={(url) =>
                        dispatch({ type: "UPDATE_FORM", payload: { photoSideUrl: url } })
                      }
                      onRemove={() =>
                        dispatch({ type: "UPDATE_FORM", payload: { photoSideUrl: "" } })
                      }
                      disabled={isSubmitting}
                      className="w-32 h-32"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Notas</Label>
                <Input
                  value={formData.notes}
                  onChange={(e) =>
                    dispatch({ type: "UPDATE_FORM", payload: { notes: e.target.value } })
                  }
                  className="bg-background border-border h-10"
                  placeholder="Ej. Después del desayuno"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => dispatch({ type: "SET_ADDING", payload: false })}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Guardando..." : "Guardar Registro"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Section
            title="Evolución de Peso (kg)"
            action={<TrendingUp className="size-4 text-primary" />}
          >
            {weightData.length > 0 ? (
              <StackedAreaChart data={weightData} />
            ) : (
              <EmptyState
                icon={TrendingUp}
                title="No hay datos suficientes"
                description="Registra mediciones de peso para visualizar la tendencia."
              />
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section
            title="Progreso Visual"
            action={<Camera className="size-4 text-primary" />}
          >
            {latestWithPhotos ? (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground font-mono">
                  Últimas fotos (
                  {mounted &&
                    format(
                      new Date(latestWithPhotos.measuredAt || latestWithPhotos.createdAt || 0),
                      "dd MMM yyyy",
                      { locale: es },
                    )}
                  )
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {latestWithPhotos.photoFrontUrl && (
                    <div className="relative aspect-square rounded-xl overflow-hidden border border-border bg-surface">
                      <Image
                        src={latestWithPhotos.photoFrontUrl}
                        alt="Frontal"
                        fill
                        sizes="(max-width: 768px) 33vw, 20vw"
                        className="object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-card/90 border-t border-border p-1 text-xs font-medium text-center text-foreground">
                        Frontal
                      </div>
                    </div>
                  )}
                  {latestWithPhotos.photoBackUrl && (
                    <div className="relative aspect-square rounded-xl overflow-hidden border border-border bg-surface">
                      <Image
                        src={latestWithPhotos.photoBackUrl}
                        alt="Espalda"
                        fill
                        sizes="(max-width: 768px) 33vw, 20vw"
                        className="object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-card/90 border-t border-border p-1 text-xs font-medium text-center text-foreground">
                        Espalda
                      </div>
                    </div>
                  )}
                  {latestWithPhotos.photoSideUrl && (
                    <div className="relative aspect-square rounded-xl overflow-hidden border border-border bg-surface">
                      <Image
                        src={latestWithPhotos.photoSideUrl}
                        alt="Perfil"
                        fill
                        sizes="(max-width: 768px) 33vw, 20vw"
                        className="object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-card/90 border-t border-border p-1 text-xs font-medium text-center text-foreground">
                        Perfil
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <EmptyState
                icon={Camera}
                title="Sin fotos de progreso"
                description="Registra una métrica con fotos para visualizar aquí."
              />
            )}
          </Section>

          <Section title="Últimos Registros">
            {metrics.length === 0 ? (
              <div className="text-center py-4 text-xs text-muted-foreground">Sin registros</div>
            ) : (
              <div className="space-y-2.5">
                {metrics
                  .slice()
                  .reverse()
                  .slice(0, 3)
                  .map((m: any) => (
                    <div
                      key={m.id}
                      className="flex justify-between items-center p-3 rounded-lg bg-surface border border-border"
                    >
                      <div>
                        <div className="text-sm font-semibold font-mono tabular-nums text-foreground">
                          {m.weight ? `${m.weight} kg` : "---"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {mounted
                            ? format(new Date(m.measuredAt || m.createdAt || m.date || 0), "dd MMM yyyy", {
                                locale: es,
                              })
                            : "..."}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        {m.bodyFat ? (
                          <div className="text-xs text-primary">{m.bodyFat}% Grasa</div>
                        ) : null}
                        {m.muscle ? (
                          <div className="text-xs text-info">{m.muscle}% Músculo</div>
                        ) : null}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
