"use client";

import Image from "next/image";
import { useState, useEffect } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Target,
  Trophy,
  Activity,
  Timer,
  Play,
  Pause,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface RoutineSimulatorProps {
  exercises: any[];
  isOpen: boolean;
  onClose: () => void;
  planName: string;
}

export function RoutineSimulator({
  exercises,
  isOpen,
  onClose,
  planName,
}: RoutineSimulatorProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [restTime, setRestTime] = useState<number | null>(null);
  const [isRestActive, setIsRestActive] = useState(false);

  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setCurrentIndex(0);
      setRestTime(null);
      setIsRestActive(false);
    }
  }

  const currentExercise = exercises[currentIndex];
  const progress = exercises.length > 0 ? ((currentIndex + 1) / exercises.length) * 100 : 0;

  useEffect(() => {
    let interval: any = null;
    if (isRestActive && restTime !== null && restTime > 0) {
      interval = setInterval(() => {
        setRestTime((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
      }, 1000);
    } else if (restTime === 0) {
      setIsRestActive(false);
    }
    return () => clearInterval(interval);
  }, [isRestActive, restTime]);

  if (!currentExercise) return null;

  const ex = currentExercise.exercise || currentExercise;
  const exerciseName = ex.name || "Ejercicio";
  const muscleGroup = ex.muscleGroup || "General";
  const description =
    ex.description ||
    "Mantén el control en cada movimiento. La técnica es más importante que la carga.";
  const demoUrl = ex.demoUrl || ex.videoUrl || null;
  const sets = currentExercise.sets || 3;
  const reps = currentExercise.reps || "12";

  const handleNext = () => {
    if (currentIndex < exercises.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setRestTime(null);
      setIsRestActive(false);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setRestTime(null);
      setIsRestActive(false);
    }
  };

  const startRestTimer = (seconds: number = 60) => {
    setRestTime(seconds);
    setIsRestActive(true);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[95vw] sm:max-w-4xl p-0! overflow-hidden bg-transparent! border-none! shadow-none! ring-0! focus-visible:outline-none"
      >
        <div className="relative w-full h-[85vh] max-h-[820px] min-h-[560px] flex flex-col bg-popover rounded-2xl border border-border overflow-hidden shadow-md">
          {/* Header */}
          <div className="px-6 py-4 flex items-center justify-between border-b border-border bg-surface shrink-0">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 text-primary">
                <Activity className="size-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Simulador de Entrenamiento
                </span>
              </div>
              <DialogTitle className="text-lg md:text-xl font-semibold text-foreground leading-tight truncate">
                {planName}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Interfaz de simulación interactiva para el plan {planName}.
              </DialogDescription>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {restTime !== null && (
                <div
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono tabular-nums text-xs font-semibold transition-colors",
                    restTime > 0
                      ? "bg-warning-subtle text-warning border-warning/30"
                      : "bg-success-subtle text-success border-success/30",
                  )}
                >
                  <Timer className="size-3.5" />
                  <span>{restTime > 0 ? `${restTime}s Descanso` : "¡A Entrenar!"}</span>
                  <button
                    type="button"
                    aria-label={isRestActive ? "Pause timer" : "Play timer"}
                    onClick={() => setIsRestActive(!isRestActive)}
                    className="p-1 hover:bg-surface rounded-md transition-colors cursor-pointer"
                  >
                    {isRestActive ? <Pause className="size-3" /> : <Play className="size-3" />}
                  </button>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Close simulator"
                onClick={onClose}
                className="size-9"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-8 text-center space-y-6 overflow-y-auto custom-scrollbar min-h-0">
            {/* Image / GIF or Dumbbell Icon Frame */}
            <div className="relative shrink-0">
              <div className="relative size-40 sm:size-48 md:size-52 rounded-2xl bg-surface border border-border flex items-center justify-center shadow-xs overflow-hidden">
                {demoUrl && (demoUrl.startsWith("http") || demoUrl.startsWith("/")) ? (
                  <Image
                    src={demoUrl}
                    alt={exerciseName}
                    fill
                    sizes="(max-width: 768px) 160px, 208px"
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <Dumbbell className="size-16 md:size-20 text-primary" />
                )}
              </div>

              {/* Number Badge */}
              <div className="absolute -bottom-2 -right-2 size-9 rounded-xl bg-primary text-primary-foreground border-2 border-popover flex items-center justify-center font-mono text-sm font-semibold tabular-nums shadow-xs">
                {currentIndex + 1}
              </div>
            </div>

            {/* Exercise Name & Muscle Info */}
            <div className="space-y-2.5 max-w-xl">
              <div className="flex items-center justify-center flex-wrap gap-2">
                <Badge variant="default">{muscleGroup}</Badge>
                {currentExercise.day && (
                  <Badge variant="neutral">{currentExercise.day}</Badge>
                )}
                {demoUrl && <Badge variant="success">Guía Visual GIF</Badge>}
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight leading-tight">
                {exerciseName}
              </h1>
              <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed max-w-md mx-auto">
                &ldquo;{currentExercise.notes || description}&rdquo;
              </p>
            </div>

            {/* Exercise Prescription Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-xl">
              <div className="p-4 rounded-xl bg-surface border border-border space-y-1">
                <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
                  <Target className="size-3.5 text-primary" />
                  <span className="text-xs font-medium">Series</span>
                </div>
                <p className="text-2xl sm:text-3xl font-mono tabular-nums font-semibold text-foreground">
                  {sets}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-surface border border-border space-y-1">
                <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
                  <Activity className="size-3.5 text-success" />
                  <span className="text-xs font-medium">Reps</span>
                </div>
                <p className="text-2xl sm:text-3xl font-mono tabular-nums font-semibold text-foreground">
                  {reps}
                </p>
              </div>

              <button
                type="button"
                onClick={() => startRestTimer(60)}
                className="p-4 rounded-xl bg-surface border border-border hover:border-warning/50 hover:bg-warning-subtle/50 space-y-1 flex flex-col items-center justify-center transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-center gap-1.5 text-warning">
                  <Timer className="size-3.5" />
                  <span className="text-xs font-medium">Descanso</span>
                </div>
                <p className="text-2xl sm:text-3xl font-mono tabular-nums font-semibold text-warning">
                  60s
                </p>
              </button>
            </div>
          </div>

          {/* Footer Navigation */}
          <div className="px-6 py-4 border-t border-border bg-surface flex flex-col gap-3.5 shrink-0">
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <p className="font-medium text-muted-foreground tabular-nums">
                  Progreso ({currentIndex + 1} de {exercises.length})
                </p>
                <p className="font-mono tabular-nums font-semibold text-primary">
                  {Math.round(progress)}% Completado
                </p>
              </div>
              <div className="h-2 w-full bg-surface-2 border border-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-[width] duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                className="gap-1.5 flex-1 sm:flex-none"
              >
                <ChevronLeft className="size-4" />
                Anterior
              </Button>

              <div className="flex-1 hidden sm:flex justify-center">
                <div className="flex items-center gap-1.5">
                  {exercises.map((item, i) => (
                    <button
                      key={`${item.id || item.exerciseId || item.name || "step"}-${i}`}
                      type="button"
                      aria-label={`Go to exercise ${i + 1}`}
                      onClick={() => {
                        setCurrentIndex(i);
                        setRestTime(null);
                        setIsRestActive(false);
                      }}
                      className={cn(
                        "h-2 rounded-full transition-colors cursor-pointer",
                        i === currentIndex
                          ? "w-6 bg-primary"
                          : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50",
                      )}
                    />
                  ))}
                </div>
              </div>

              {currentIndex === exercises.length - 1 ? (
                <Button onClick={onClose} className="gap-1.5 flex-1 sm:flex-none">
                  Finalizar
                  <Trophy className="size-4" />
                </Button>
              ) : (
                <Button onClick={handleNext} className="gap-1.5 flex-1 sm:flex-none">
                  Siguiente
                  <ChevronRight className="size-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
