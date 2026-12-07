"use client";

import React from "react";
import { Dumbbell, Target, Play, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/app";

interface PlanTechnicalSequenceProps {
  exercises: any[];
  exerciseCount: number;
  onAddExercises?: () => void;
  onSimulate: () => void;
}

export function PlanTechnicalSequence({
  exercises,
  exerciseCount,
  onAddExercises,
  onSimulate,
}: PlanTechnicalSequenceProps) {
  return (
    <div className="bg-card border border-border rounded-xl flex flex-col h-full overflow-hidden shadow-xs">
      <div className="p-5 border-b border-border bg-surface flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-9 bg-primary/10 rounded-lg border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Target className="size-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-foreground">Secuencia Técnica</h3>
            <p className="text-xs text-muted-foreground">Prescripción de cargas del plan</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="neutral" className="font-mono tabular-nums">
            {exerciseCount} Ejercicios
          </Badge>
          {onAddExercises && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onAddExercises}
              className="h-8 gap-1 text-xs"
            >
              <Plus className="size-3.5" />
              Agregar
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-3 max-h-[600px]">
        {exercises.length > 0 ? (
          exercises.map((item: any, idx: number) => (
            <div
              key={item.id || item.exerciseId || item.exercise?.id || item.exercise?.name || idx}
              className="p-4 rounded-xl bg-surface border border-border hover:border-primary/40 transition-colors space-y-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-mono font-semibold text-primary shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </div>
                <div className="min-w-0">
                  <h4 className="font-semibold text-sm text-foreground truncate">
                    {item.exercise?.name}
                  </h4>
                  <p className="text-xs text-muted-foreground truncate">
                    {item.exercise?.muscleGroup || "General"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4 gap-2">
                <div className="p-2.5 rounded-lg bg-card border border-border text-center">
                  <p className="text-xs text-muted-foreground">Series</p>
                  <p className="text-sm font-mono tabular-nums font-semibold text-foreground">
                    {item.sets}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-card border border-border text-center">
                  <p className="text-xs text-muted-foreground">Reps</p>
                  <p className="text-sm font-mono tabular-nums font-semibold text-foreground">
                    {item.reps}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-card border border-border text-center">
                  <p className="text-xs text-muted-foreground">Descanso</p>
                  <p className="text-sm font-mono tabular-nums font-semibold text-success">
                    60s
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-card border border-border text-center">
                  <p className="text-xs text-muted-foreground">Objetivo</p>
                  <p className="text-sm font-mono tabular-nums font-semibold text-warning">
                    RPE 8
                  </p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            icon={Dumbbell}
            title="Sin ejercicios configurados"
            description="Añade ejercicios para completar la secuencia técnica de este plan."
            action={
              onAddExercises ? (
                <Button type="button" variant="outline" size="sm" onClick={onAddExercises}>
                  <Plus className="size-3.5 mr-1.5" />
                  Añadir Ejercicios al Plan
                </Button>
              ) : undefined
            }
          />
        )}
      </div>

      <div className="p-4 bg-surface border-t border-border mt-auto">
        <Button
          onClick={onSimulate}
          disabled={!exercises.length}
          className="w-full h-10 gap-2"
        >
          <Play className="size-4 fill-current" />
          Simular Rutina Interactivamente
        </Button>
      </div>
    </div>
  );
}
