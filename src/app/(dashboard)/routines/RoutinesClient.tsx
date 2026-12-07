"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Dumbbell,
  ClipboardList,
  Video,
  LayoutGrid,
  List,
  Loader2,
  Users,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  createExerciseAction,
  seedOpenExerciseCatalogAction,
} from "@/lib/actions/routine-management-actions";
import { RoutineAssignmentDialog } from "./RoutineAssignmentDialog";
import { useQueryState, parseAsInteger } from "nuqs";
import { PlanDetail } from "./components/PlanDetail";
import { PlanCard } from "./components/PlanCard";
import { RoutineSimulator } from "./components/RoutineSimulator";
import { NewExerciseDialog } from "./components/NewExerciseDialog";
import { PaginationBar } from "@/components/shared/PaginationBar";
import { PageHeader, StatCard, FilterBar, EmptyState, Section } from "@/components/app";

interface RoutinesClientProps {
  initialExercises: any[];
  initialRoutines: any[];
  members: any[];
  trainers: any[];
}

const MUSCLE_GROUPS = [
  { id: "ALL", label: "Todos" },
  { id: "Pecho", label: "Pecho" },
  { id: "Espalda", label: "Espalda" },
  { id: "Piernas", label: "Piernas" },
  { id: "Brazos", label: "Brazos" },
  { id: "Hombros", label: "Hombros" },
  { id: "Core", label: "Core / Abs" },
];

export function RoutinesClient({
  initialExercises,
  initialRoutines,
  members,
  trainers,
}: RoutinesClientProps) {
  const [exercises, setExercises] = useState(initialExercises);
  const [routines, setRoutines] = useState(initialRoutines);

  const [activeTab, setActiveTab] = useQueryState("tab", {
    defaultValue: "rutinas",
  });
  const [planName, setPlanName] = useQueryState("plan");
  const [searchTerm, setSearchTerm] = useQueryState("search", {
    defaultValue: "",
  });
  const [routineSearchTerm, setRoutineSearchTerm] = useQueryState("q", {
    defaultValue: "",
  });
  const [selectedMuscle, setSelectedMuscle] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Exercise Pagination State
  const [exercisePage, setExercisePage] = useQueryState(
    "exPage",
    parseAsInteger.withDefault(1),
  );
  const [exercisePageSize, setExercisePageSize] = useQueryState(
    "exSize",
    parseAsInteger.withDefault(12),
  );

  // Plans Pagination State
  const [plansPage, setPlansPage] = useQueryState(
    "pPage",
    parseAsInteger.withDefault(1),
  );
  const [plansPageSize, setPlansPageSize] = useQueryState(
    "pSize",
    parseAsInteger.withDefault(8),
  );

  // Simulator State
  const [simulatingPlan, setSimulatingPlan] = useState<any | null>(null);

  // Seeder State
  const [isSeeding, setIsSeeding] = useState(false);

  const handleSeedCatalog = async () => {
    setIsSeeding(true);
    toast.info("Conectando con el repositorio open-source para poblar catálogo...");
    const res = await seedOpenExerciseCatalogAction();
    setIsSeeding(false);

    if (res.success && res.data) {
      setExercises(res.data);
      setExercisePage(1);
      if (res.addedCount > 0) {
        toast.success(
          `¡Sincronizado! Se agregaron ${res.addedCount} nuevos ejercicios. Total: ${res.totalCount}`,
        );
      } else {
        toast.success(
          `El catálogo ya está actualizado con los ${res.totalCount} ejercicios.`,
        );
      }
    } else {
      toast.error(res.error || "Error al sincronizar el catálogo de ejercicios");
    }
  };

  // New Exercise Form State
  const [newExForm, setNewExForm] = useState({
    name: "",
    muscleGroup: "Pecho",
    description: "",
    demoUrl: "",
  });
  const [creatingEx, setCreatingEx] = useState(false);
  const [isNewExOpen, setIsNewExOpen] = useState(false);

  const handleCreateExerciseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExForm.name.trim()) {
      toast.error("El nombre del ejercicio es obligatorio");
      return;
    }
    setCreatingEx(true);
    try {
      const res = await createExerciseAction({
        name: newExForm.name,
        muscleGroup: newExForm.muscleGroup,
        demoUrl: newExForm.demoUrl,
      });
      if (res.success && res.data) {
        toast.success("Ejercicio creado correctamente");
        setExercises((prev) => [res.data, ...prev]);
        setIsNewExOpen(false);
        setNewExForm({
          name: "",
          muscleGroup: "Pecho",
          description: "",
          demoUrl: "",
        });
      } else {
        toast.error(res.error || "Error al crear el ejercicio");
      }
    } catch {
      toast.error("Error de servidor al guardar el ejercicio");
    } finally {
      setCreatingEx(false);
    }
  };

  // Reset exercise page on filter change
  useEffect(() => {
    setExercisePage(1);
  }, [searchTerm, selectedMuscle, setExercisePage]);

  // Reset plan page on search change
  useEffect(() => {
    setPlansPage(1);
  }, [routineSearchTerm, setPlansPage]);

  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      const matchesSearch =
        ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ex.muscleGroup?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesMuscle =
        selectedMuscle === "ALL" ||
        ex.muscleGroup?.toLowerCase().includes(selectedMuscle.toLowerCase());

      return matchesSearch && matchesMuscle;
    });
  }, [exercises, searchTerm, selectedMuscle]);

  const totalExercisePages = Math.ceil(
    filteredExercises.length / (exercisePageSize || 16),
  );

  const paginatedExercises = useMemo(() => {
    const p = exercisePage || 1;
    const s = exercisePageSize || 16;
    return filteredExercises.slice((p - 1) * s, p * s);
  }, [filteredExercises, exercisePage, exercisePageSize]);

  const filteredRoutines = useMemo(() => {
    return routines.filter((routine) => {
      if (!routineSearchTerm.trim()) return true;
      const term = routineSearchTerm.toLowerCase();
      const planNameMatches = routine.name?.toLowerCase().includes(term);
      const memberNameMatches = routine.member?.fullName?.toLowerCase().includes(term);
      const trainerNameMatches = routine.trainer?.fullName?.toLowerCase().includes(term);
      return Boolean(planNameMatches || memberNameMatches || trainerNameMatches);
    });
  }, [routines, routineSearchTerm]);

  const groupedRoutines = useMemo(() => {
    const groups: Record<string, any> = {};
    filteredRoutines.forEach((routine) => {
      if (!groups[routine.name]) {
        groups[routine.name] = {
          name: routine.name,
          routines: [],
          exerciseCount: routine._count?.exercises || 0,
          trainer: routine.trainer?.fullName || "N/A",
          isActive: routine.isActive,
          rawExercises: routine.exercises || [],
        };
      }
      groups[routine.name].routines.push(routine);
    });
    return Object.values(groups);
  }, [filteredRoutines]);

  const totalPlanPages = Math.ceil(
    groupedRoutines.length / (plansPageSize || 12),
  );

  const paginatedGroups = useMemo(() => {
    const p = plansPage || 1;
    const s = plansPageSize || 12;
    return groupedRoutines.slice((p - 1) * s, p * s);
  }, [groupedRoutines, plansPage, plansPageSize]);

  const activePlan = useMemo(
    () => (planName ? groupedRoutines.find((g) => g.name === planName) : null),
    [planName, groupedRoutines],
  );

  if (activePlan) {
    return (
      <PlanDetail
        plan={activePlan}
        exercises={exercises}
        members={members}
        trainers={trainers}
        onRoutineAssigned={(newRoutine) =>
          setRoutines((prev) => [newRoutine, ...prev])
        }
        onRoutinesUpdated={(updatedRoutines) => {
          const updatedMap = new Map(updatedRoutines.map((r: any) => [r.id, r]));
          setRoutines((prev) => prev.map((r) => updatedMap.get(r.id) ?? r));
        }}
        onBack={() => setPlanName(null)}
      />
    );
  }

  const totalAssignedMembers = new Set(routines.map((r) => r.memberId)).size;

  return (
    <div className="space-y-6 w-full pb-8">
      <PageHeader
        eyebrow="Programación Física"
        title="Rutinas & Catálogo Deportivo"
        description="Diseño de planes personalizados, prescripción de cargas y biblioteca de ejercicios."
        badge={
          <Badge variant="neutral" className="font-mono tabular-nums">
            {groupedRoutines.length} planes
          </Badge>
        }
      />

      {/* Studio KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab("rutinas")}
          className="text-left cursor-pointer"
        >
          <StatCard
            label="Planes Activos"
            value={groupedRoutines.length}
            icon={ClipboardList}
            className="hover:border-primary/40 transition-colors"
          />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("ejercicios")}
          className="text-left cursor-pointer"
        >
          <StatCard
            label="Ejercicios"
            value={exercises.length}
            icon={Dumbbell}
            className="hover:border-primary/40 transition-colors"
          />
        </button>
        <StatCard label="Socios con Rutina" value={totalAssignedMembers} icon={Users} />
        <StatCard label="Entrenadores" value={trainers.length} icon={UserCheck} />
      </div>

      {/* Main Tabs Navigation */}
      <Tabs
        value={activeTab ?? "rutinas"}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList className="bg-surface-2 border border-border p-1 rounded-xl grid grid-cols-2 max-w-md w-full">
          <TabsTrigger
            value="rutinas"
            className="rounded-lg py-2 px-4 text-xs font-medium gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors"
          >
            <ClipboardList className="size-4" />
            <span>Planes ({groupedRoutines.length})</span>
          </TabsTrigger>
          <TabsTrigger
            value="ejercicios"
            className="rounded-lg py-2 px-4 text-xs font-medium gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-colors"
          >
            <Dumbbell className="size-4" />
            <span>Ejercicios ({exercises.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: PLANES DE ENTRENAMIENTO */}
        <TabsContent value="rutinas" className="space-y-6 outline-hidden">
          <FilterBar
            searchValue={routineSearchTerm ?? ""}
            onSearchChange={setRoutineSearchTerm}
            searchPlaceholder="Buscar plan por nombre, socio o entrenador..."
            actions={
              <RoutineAssignmentDialog
                members={members}
                trainers={trainers}
                exercises={exercises}
                onSuccess={(newRoutine) =>
                  setRoutines((prev) => [newRoutine, ...prev])
                }
              />
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
            {paginatedGroups.map((group) => (
              <PlanCard
                key={group.name || group.id}
                group={group}
                onSelect={setPlanName}
                onSimulate={(g) => setSimulatingPlan(g)}
              />
            ))}
          </div>

          {groupedRoutines.length === 0 && (
            <EmptyState
              icon={ClipboardList}
              title="No se encontraron planes"
              description="Prueba con otro término de búsqueda o asigna una nueva rutina a un socio."
            />
          )}

          <PaginationBar
            currentPage={plansPage || 1}
            totalPages={totalPlanPages}
            pageSize={plansPageSize || 12}
            totalItems={groupedRoutines.length}
            onPageChange={(p) => setPlansPage(p)}
            onPageSizeChange={(s) => setPlansPageSize(s)}
            pageSizeOptions={[8, 12, 24, 48]}
            itemLabel="planes"
          />
        </TabsContent>

        {/* TAB 2: CATÁLOGO DE EJERCICIOS */}
        <TabsContent value="ejercicios" className="space-y-6 outline-hidden">
          <FilterBar
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Buscar ejercicio por nombre o grupo muscular..."
            actions={
              <>
                <div className="flex items-center p-1 rounded-lg bg-surface-2 border border-border">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={cn(
                      "p-1.5 rounded-md transition-colors cursor-pointer",
                      viewMode === "grid"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    title="Vista Cuadrícula"
                    aria-label="Vista Cuadrícula"
                  >
                    <LayoutGrid className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={cn(
                      "p-1.5 rounded-md transition-colors cursor-pointer",
                      viewMode === "list"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    title="Vista Lista"
                    aria-label="Vista Lista"
                  >
                    <List className="size-4" />
                  </button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSeedCatalog}
                  disabled={isSeeding}
                  className="h-9 gap-1.5"
                  title="Importar catálogo open-source gratuito (+800 ejercicios)"
                >
                  {isSeeding ? (
                    <Loader2 className="size-4 animate-spin text-primary" />
                  ) : (
                    <Sparkles className="size-4 text-warning" />
                  )}
                  {isSeeding ? "Sincronizando..." : "Poblar Catálogo (+800)"}
                </Button>

                <NewExerciseDialog
                  open={isNewExOpen}
                  onOpenChange={setIsNewExOpen}
                  formState={newExForm}
                  setFormState={setNewExForm}
                  onSubmit={handleCreateExerciseSubmit}
                  isLoading={creatingEx}
                />
              </>
            }
          />

          {/* Muscle Group Quick Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
            <span className="text-xs font-medium text-muted-foreground mr-1 shrink-0">
              Grupo:
            </span>
            {MUSCLE_GROUPS.map((mg) => (
              <button
                key={mg.id}
                type="button"
                onClick={() => setSelectedMuscle(mg.id)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer",
                  selectedMuscle === mg.id
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-card border-border text-muted-foreground hover:text-foreground hover:bg-surface-2",
                )}
              >
                {mg.label}
              </button>
            ))}
          </div>

          {/* Exercises Presentation View */}
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {paginatedExercises.map((ex) => (
                <div
                  key={ex.id}
                  className="bg-card p-5 rounded-xl border border-border hover:border-primary/40 transition-colors group flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="size-9 rounded-lg bg-surface border border-border flex items-center justify-center text-primary shrink-0">
                        <Dumbbell className="size-4" />
                      </div>
                      <Badge variant="neutral">{ex.muscleGroup || "General"}</Badge>
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold text-foreground leading-snug group-hover:text-primary transition-colors">
                        {ex.name}
                      </h4>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                        {ex.description || "Sin descripción de postura cargada."}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 mt-4 border-t border-border flex items-center justify-between">
                    {ex.demoUrl || ex.videoUrl ? (
                      <a
                        href={ex.demoUrl || ex.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-primary flex items-center gap-1.5 hover:underline"
                      >
                        <Video className="size-3.5" /> Ver Demo
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">Guía Estándar</span>
                    )}
                    <span className="text-xs text-muted-foreground font-mono">
                      #{ex.id.substring(0, 5)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Section noPadding>
              <div className="divide-y divide-border">
                {paginatedExercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-surface/80 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="size-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                        <Dumbbell className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-semibold text-foreground">{ex.name}</h4>
                          <Badge variant="neutral">{ex.muscleGroup || "General"}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {ex.description || "Sin descripción de ejecución."}
                        </p>
                      </div>
                    </div>

                    {(ex.demoUrl || ex.videoUrl) && (
                      <a
                        href={ex.demoUrl || ex.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-primary flex items-center gap-1 hover:underline shrink-0"
                      >
                        <Video className="size-3.5" /> Demo Video
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {filteredExercises.length === 0 && (
            <EmptyState
              icon={Dumbbell}
              title="No se encontraron ejercicios"
              description="Prueba filtrando por otro grupo muscular o agrega uno nuevo al catálogo."
            />
          )}

          <PaginationBar
            currentPage={exercisePage || 1}
            totalPages={totalExercisePages}
            pageSize={exercisePageSize || 12}
            totalItems={filteredExercises.length}
            onPageChange={(p) => setExercisePage(p)}
            onPageSizeChange={(s) => setExercisePageSize(s)}
            pageSizeOptions={[8, 12, 24, 48]}
            itemLabel="ejercicios"
          />
        </TabsContent>
      </Tabs>

      {simulatingPlan && (
        <RoutineSimulator
          isOpen={!!simulatingPlan}
          onClose={() => setSimulatingPlan(null)}
          planName={simulatingPlan.name}
          exercises={simulatingPlan.rawExercises || []}
        />
      )}
    </div>
  );
}
