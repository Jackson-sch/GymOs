"use client";

import React, { useState, useEffect } from "react";
import {
  Dumbbell,
  Play,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronRight,
  Flame
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader, Section, EmptyState } from "@/components/app";
import { toast } from "sonner";

interface RoutineExercise {
  id: string;
  name?: string;
  sets: number;
  reps?: string | null;
  restSeconds?: number;
  notes?: string | null;
}

interface Routine {
  id: string;
  name: string;
  description?: string | null;
  category?: string | null;
  exercises: any[];
}

export function RoutineExecutorClient({ routines }: { routines: Routine[] }) {
  const [activeRoutine, setActiveRoutine] = useState<Routine | null>(null);
  const [completedSets, setCompletedSets] = useState<Record<string, boolean>>({});

  const [restSecondsLeft, setRestSecondsLeft] = useState<number | null>(null);
  const timerInitialRef = React.useRef<number>(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && restSecondsLeft !== null && restSecondsLeft > 0) {
      interval = setInterval(() => {
        setRestSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
      }, 1000);
    } else if (restSecondsLeft === 0) {
      setIsTimerRunning(false);
      toast.success("⏰ ¡Tiempo de descanso finalizado! A darlo todo en la siguiente serie.");
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, restSecondsLeft]);

  const startRestTimer = (seconds: number) => {
    timerInitialRef.current = seconds;
    setRestSecondsLeft(seconds);
    setIsTimerRunning(true);
    toast.info(`⏱️ Temporizador de descanso iniciado: ${seconds} segundos`);
  };

  const toggleSetCompleted = (exerciseId: string, setIndex: number, restSec = 60) => {
    const key = `${exerciseId}_${setIndex}`;
    const nextState = !completedSets[key];
    setCompletedSets((prev) => ({ ...prev, [key]: nextState }));

    if (nextState) {
      startRestTimer(restSec);
    }
  };

  if (!routines || routines.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <Section>
          <EmptyState
            icon={Dumbbell}
            title="Sin Rutinas Asignadas"
            description="Aún no tienes rutinas de entrenamiento asignadas por tu entrenador. Pide a tu instructor que configure tu plan en la sede."
          />
        </Section>
      </div>
    );
  }

  const totalSets = activeRoutine
    ? activeRoutine.exercises?.reduce((acc, ex) => acc + (ex.sets || 4), 0) || 0
    : 0;
  const completedCount = activeRoutine
    ? activeRoutine.exercises?.reduce((acc, ex, exIdx) => {
        const count = Array.from({ length: ex.sets || 4 }).filter(
          (_, setIdx) => completedSets[`${ex.id || exIdx}_${setIdx}`]
        ).length;
        return acc + count;
      }, 0) || 0
    : 0;
  const sessionPct = totalSets > 0 ? Math.round((completedCount / totalSets) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <PageHeader
        title="Mis Rutinas de Ejercicio"
        description="Ejecuta tus rutinas diarias con seguimiento de series y temporizador de descanso."
        badge="Entrenamiento Inteligente"
        actions={
          activeRoutine ? (
            <Button
              onClick={() => setActiveRoutine(null)}
              variant="outline"
              size="sm"
            >
              ← Volver a Rutinas
            </Button>
          ) : undefined
        }
      />

      {restSecondsLeft !== null && (
        <div className="sticky top-20 md:top-4 z-50 bg-popover border border-primary/40 rounded-xl p-4 shadow-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center text-primary font-mono font-semibold text-sm tabular-nums">
              {restSecondsLeft}s
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">Tiempo de Descanso</p>
              <p className="text-xs text-muted-foreground">
                {isTimerRunning ? "Recuperando para la siguiente serie..." : "Descanso terminado"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setIsTimerRunning(!isTimerRunning)}
            >
              {isTimerRunning ? "Pausar" : "Reanudar"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setRestSecondsLeft(null)}
            >
              Cerrar
            </Button>
          </div>
        </div>
      )}

      {!activeRoutine ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {routines.map((routine) => (
            <div
              key={routine.id}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}
              onClick={() => setActiveRoutine(routine)}
              className="bg-card p-5 rounded-xl border border-border hover:border-primary/40 cursor-pointer transition-colors space-y-4 group flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/25 text-xs font-medium">
                    {routine.category || "Plan Personalizado"}
                  </Badge>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-lg font-semibold tracking-tight text-foreground group-hover:text-primary transition-colors">
                    {routine.name}
                  </h3>
                  {routine.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{routine.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 border-t border-border">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <Flame className="size-4 text-warning" />
                  {routine.exercises?.length || 0} Ejercicios
                </span>
                <span className="text-primary font-semibold flex items-center gap-1.5">
                  Iniciar Rutina <Play className="size-3.5 fill-primary" />
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          <Section>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/25 text-xs font-medium">
                    Modo Entrenamiento Activo
                  </Badge>
                  <h2 className="text-xl font-semibold tracking-tight text-foreground">{activeRoutine.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    Marca las series a medida que las completes para iniciar el cronómetro de descanso.
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-xs font-medium text-muted-foreground">Progreso</p>
                  <p className="text-2xl font-semibold font-mono text-primary tabular-nums">
                    {completedCount} / {totalSets}{" "}
                    <span className="text-xs font-sans text-muted-foreground font-medium">series</span>
                  </p>
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-surface-2 overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-[width] duration-500"
                  style={{ width: `${sessionPct}%` }}
                />
              </div>
            </div>
          </Section>

          <div className="space-y-4">
            {activeRoutine.exercises?.map((ex, exIdx) => (
              <div key={ex.id || exIdx} className="bg-card p-5 rounded-xl border border-border space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3.5">
                  <div className="flex items-center gap-3">
                    <span className="size-9 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center font-mono font-semibold text-xs text-primary shrink-0">
                      #{exIdx + 1}
                    </span>
                    <div>
                      <h4 className="font-semibold text-sm text-foreground">{ex.name}</h4>
                      <p className="text-xs text-muted-foreground">
                        {ex.sets} Series × {ex.reps} Reps
                      </p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => startRestTimer(ex.restSeconds || 60)}
                    variant="outline"
                    className="gap-1.5 self-start sm:self-auto"
                  >
                    <Clock className="size-3.5 text-primary" />
                    Descanso ({ex.restSeconds || 60}s)
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {Array.from({ length: ex.sets || 4 }).map((_, setIdx) => {
                    const setKey = `${ex.id || exIdx}_${setIdx}`;
                    const isDone = !!completedSets[setKey];
                    return (
                      <button
                        key={setIdx}
                        type="button"
                        onClick={() => toggleSetCompleted(ex.id || String(exIdx), setIdx, ex.restSeconds || 60)}
                        className={`p-3 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors ${
                          isDone
                            ? "bg-success-subtle border-success/40 text-success"
                            : "bg-surface border-border text-foreground hover:bg-surface-2"
                        }`}
                      >
                        <span>Serie {setIdx + 1}</span>
                        {isDone ? (
                          <CheckCircle2 className="size-4 text-success" />
                        ) : (
                          <span className="text-xs text-muted-foreground font-mono">{ex.reps}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
