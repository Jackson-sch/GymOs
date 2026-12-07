"use client";

import React from "react";
import Image from "next/image";
import { 
  Dumbbell, 
  Activity, 
  History, 
  Info,
  Calendar,
  Weight,
  Ruler,
  TrendingUp,
  ExternalLink
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Section, StatusBadge, EmptyState } from "@/components/app";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export function TrainerMemberDetailClient({ member }: { member: any }) {
  const activeRoutine = member.routines?.[0];
  const lastMetrics = member.bodyMetrics?.[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Perfil Lateral */}
      <div className="lg:col-span-4 space-y-5">
        <div className="bg-card p-6 rounded-xl border border-border text-center space-y-4">
          <Avatar className="size-28 mx-auto border-2 border-border">
            <AvatarImage src={member.photo || ""} />
            <AvatarFallback className="text-2xl sm:text-3xl bg-primary/10 text-primary uppercase font-semibold">
              {member.fullName.substring(0, 2)}
            </AvatarFallback>
          </Avatar>

          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">{member.fullName}</h2>
            <p className="text-xs font-mono text-muted-foreground">DNI: {member.dni}</p>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <StatusBadge
              status={member.memberships?.[0]?.status || "INACTIVE"}
              label={member.memberships?.[0]?.status || "Sin Membresía"}
            />
            <Badge variant="outline" className="text-xs border-border">
              {member.memberships?.[0]?.plan?.name || "General"}
            </Badge>
          </div>
        </div>

        {/* Métricas Rápidas */}
        <Section title="Últimas Medidas">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-surface rounded-xl p-4 border border-border">
              <Weight className="size-4 text-primary mb-2" />
              <p className="text-2xl font-semibold font-mono tabular-nums">
                {lastMetrics?.weight || "--"}{" "}
                <span className="text-xs font-sans text-muted-foreground">kg</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">Peso</p>
            </div>
            <div className="bg-surface rounded-xl p-4 border border-border">
              <TrendingUp className="size-4 text-success mb-2" />
              <p className="text-2xl font-semibold font-mono tabular-nums">
                {lastMetrics?.bodyFat || "--"}{" "}
                <span className="text-xs font-sans text-muted-foreground">%</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">Grasa</p>
            </div>
          </div>

          {lastMetrics?.measuredAt && (
            <p className="text-xs text-center text-muted-foreground mt-3">
              Actualizado el {format(new Date(lastMetrics.measuredAt), "PP", { locale: es })}
            </p>
          )}
        </Section>
      </div>

      {/* Contenido Principal */}
      <div className="lg:col-span-8">
        <Tabs defaultValue="routine" className="space-y-5">
          <TabsList className="bg-surface-2 border border-border p-1 rounded-xl w-full sm:w-auto h-auto grid grid-cols-2">
            <TabsTrigger
              value="routine"
              className="rounded-lg py-2 text-xs font-medium data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <Dumbbell className="size-4 mr-2" /> Rutina Activa
            </TabsTrigger>
            <TabsTrigger
              value="progress"
              className="rounded-lg py-2 text-xs font-medium data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <History className="size-4 mr-2" /> Progreso Físico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="routine" className="space-y-4">
            {activeRoutine ? (
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold tracking-tight">{activeRoutine.name}</h3>
                  <p className="text-xs text-muted-foreground">{activeRoutine.description || "Sin descripción"}</p>
                </div>

                <div className="space-y-3">
                  {activeRoutine.exercises.map((item: any, idx: number) => (
                    <div key={item.id} className="bg-card p-4 rounded-xl border border-border flex items-center gap-4 hover:border-primary/40 transition-colors">
                      <div className="size-14 rounded-lg bg-surface-2 overflow-hidden shrink-0 border border-border relative">
                        {item.exercise.demoUrl ? (
                          <Image src={item.exercise.demoUrl} alt={item.exercise.name} fill sizes="56px" className="object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                            <Dumbbell className="size-5" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold font-mono text-primary tabular-nums">#{idx + 1}</span>
                          <h4 className="font-semibold text-sm truncate text-foreground">{item.exercise.name}</h4>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{item.exercise.muscleGroup}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-base font-semibold font-mono tabular-nums leading-none">
                          {item.sets} <span className="text-xs text-muted-foreground font-sans">x</span> {item.reps}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">{item.rest || "60s"} descanso</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <Section>
                <EmptyState
                  icon={Dumbbell}
                  title="Sin Rutina Activa"
                  description="Este alumno no tiene una rutina asignada actualmente o la que tiene está inactiva."
                  action={
                    <Button variant="outline" size="sm">
                      Crear Primera Rutina
                    </Button>
                  }
                />
              </Section>
            )}
          </TabsContent>

          <TabsContent value="progress" className="space-y-4">
            {member.bodyMetrics.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {member.bodyMetrics.map((metric: any) => (
                  <div key={metric.id} className="bg-card p-4 rounded-xl border border-border flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {format(new Date(metric.measuredAt), "PP", { locale: es })}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono mt-1">
                        Peso: {metric.weight}kg | Grasa: {metric.bodyFat}%
                      </p>
                    </div>
                    <div className="size-9 rounded-lg bg-surface-2 flex items-center justify-center border border-border">
                      <TrendingUp className="size-4 text-muted-foreground" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Section>
                <EmptyState
                  icon={Ruler}
                  title="Sin registros antropométricos"
                  description="No hay registros antropométricos todavía."
                />
              </Section>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
