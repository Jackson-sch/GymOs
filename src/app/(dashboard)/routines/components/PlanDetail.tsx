"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RoutineSimulator } from "./RoutineSimulator";
import { PlanAddMemberDialog } from "./PlanAddMemberDialog";
import { PlanAddExercisesDialog } from "./PlanAddExercisesDialog";
import { PlanMembersCard } from "./PlanMembersCard";
import { PlanTechnicalSequence } from "./PlanTechnicalSequence";

const getPlanCategory = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes("fuerza") || n.includes("power") || n.includes("5x5")) {
    return { label: "Fuerza & Potencia", variant: "destructive" as const };
  }
  if (n.includes("hipertrofia") || n.includes("volumen") || n.includes("muscle")) {
    return { label: "Hipertrofia", variant: "default" as const };
  }
  if (n.includes("cardio") || n.includes("hiit") || n.includes("definicion")) {
    return { label: "Definición & HIIT", variant: "warning" as const };
  }
  return { label: "Acondicionamiento", variant: "info" as const };
};

interface PlanDetailProps {
  plan: any;
  exercises?: any[];
  members?: any[];
  trainers?: any[];
  onRoutineAssigned?: (newRoutine: any) => void;
  onRoutinesUpdated?: (updatedRoutines: any[]) => void;
  onBack: () => void;
}

export function PlanDetail({
  plan,
  exercises = [],
  members = [],
  trainers = [],
  onRoutineAssigned,
  onRoutinesUpdated,
  onBack,
}: PlanDetailProps) {
  const [isSimulating, setIsSimulating] = useState(false);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isAddExercisesOpen, setIsAddExercisesOpen] = useState(false);

  const category = getPlanCategory(plan.name);
  const templateExercises = plan.routines?.[0]?.exercises || [];

  return (
    <div className="space-y-6 w-full pb-8">
      <RoutineSimulator
        isOpen={isSimulating}
        onClose={() => setIsSimulating(false)}
        exercises={templateExercises}
        planName={plan.name}
      />

      <PlanAddMemberDialog
        open={isAddMemberOpen}
        onOpenChange={setIsAddMemberOpen}
        plan={plan}
        members={members}
        trainers={trainers}
        onRoutineAssigned={onRoutineAssigned}
      />

      <PlanAddExercisesDialog
        open={isAddExercisesOpen}
        onOpenChange={setIsAddExercisesOpen}
        plan={plan}
        exercises={exercises}
        onRoutinesUpdated={onRoutinesUpdated}
      />

      {/* Detail Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 bg-card p-6 rounded-xl border border-border shadow-xs">
        <div className="space-y-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="gap-1.5 px-2.5 text-primary -ml-2.5"
          >
            <ArrowLeft className="size-4" />
            Volver a Todos los Planes
          </Button>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={category.variant}>{category.label}</Badge>
              <Badge variant="neutral">Plan Prescrito</Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              {plan.name}
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Panel de gestión estratégica para el plan de entrenamiento. Visualiza los socios con
              esta rutina asignada y administra la secuencia técnica de ejercicios.
            </p>
          </div>
        </div>

        {/* KPI Stats */}
        <div className="flex gap-3 shrink-0">
          <div className="px-5 py-3.5 rounded-xl border border-border bg-surface text-center min-w-28">
            <p className="text-xs font-medium text-muted-foreground">Socios Totales</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-primary mt-0.5">
              {plan.routines.length}
            </p>
          </div>
          <div className="px-5 py-3.5 rounded-xl border border-border bg-surface text-center min-w-28">
            <p className="text-xs font-medium text-muted-foreground">Ejercicios</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-0.5">
              {plan.exerciseCount}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 flex flex-col">
          <PlanMembersCard
            routines={plan.routines || []}
            onAddMember={onRoutineAssigned ? () => setIsAddMemberOpen(true) : undefined}
          />
        </div>

        <div className="xl:col-span-5 flex flex-col">
          <PlanTechnicalSequence
            exercises={templateExercises}
            exerciseCount={plan.exerciseCount}
            onAddExercises={onRoutinesUpdated ? () => setIsAddExercisesOpen(true) : undefined}
            onSimulate={() => setIsSimulating(true)}
          />
        </div>
      </div>
    </div>
  );
}
