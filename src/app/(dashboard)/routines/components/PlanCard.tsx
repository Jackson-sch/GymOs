"use client";

import React from "react";
import { Users, ClipboardList, ChevronRight, Play, Dumbbell, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface PlanCardProps {
  group: any;
  onSelect: (name: string) => void;
  onSimulate?: (group: any) => void;
}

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

export function PlanCard({ group, onSelect, onSimulate }: PlanCardProps) {
  const members = group.routines.flatMap((r: any) => (r.member ? [r.member] : []));
  const trainerName = group.trainer || "Staff Entrenador";
  const category = getPlanCategory(group.name);

  return (
    <div className="bg-card p-5 border border-border hover:border-primary/40 transition-colors group rounded-xl shadow-xs flex flex-col justify-between">
      <div className="space-y-4">
        {/* Card Header: Icon + Category Badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="size-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <ClipboardList className="size-5" />
          </div>
          <Badge variant={category.variant}>{category.label}</Badge>
        </div>

        {/* Plan Title & Trainer */}
        <div className="space-y-1">
          <h3 className="text-base font-semibold tracking-tight text-foreground line-clamp-1 group-hover:text-primary transition-colors">
            {group.name}
          </h3>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <UserCheck className="size-3.5 text-primary shrink-0" />
            Entrenador:{" "}
            <span className="text-foreground font-medium truncate">{trainerName}</span>
          </p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-3 py-3 border-y border-border">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-primary shrink-0" />
            <div>
              <p className="text-sm font-semibold font-mono tabular-nums text-foreground">
                {group.routines.length}
              </p>
              <p className="text-xs text-muted-foreground">Socios</p>
            </div>
          </div>
          <div className="flex items-center gap-2 border-l border-border pl-3">
            <Dumbbell className="size-4 text-primary shrink-0" />
            <div>
              <p className="text-sm font-semibold font-mono tabular-nums text-foreground">
                {group.exerciseCount}
              </p>
              <p className="text-xs text-muted-foreground">Ejercicios</p>
            </div>
          </div>
        </div>

        {/* Assigned Members Avatar Stack */}
        {members.length > 0 && (
          <div className="flex items-center justify-between pt-0.5">
            <span className="text-xs font-medium text-muted-foreground">Asignado a:</span>
            <div className="flex items-center -space-x-2">
              {members.slice(0, 4).map((m: any) => (
                <Avatar
                  key={m.id || m.dni || m.fullName}
                  className="size-6 border-2 border-card"
                >
                  <AvatarFallback className="bg-primary/15 text-primary text-xs font-semibold">
                    {m.fullName?.substring(0, 2).toUpperCase() || "M"}
                  </AvatarFallback>
                </Avatar>
              ))}
              {members.length > 4 && (
                <span className="size-6 rounded-full bg-surface-2 border-2 border-card text-xs font-semibold flex items-center justify-center text-muted-foreground font-mono tabular-nums">
                  +{members.length - 4}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Card Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-border mt-4">
        <Button
          onClick={() => onSelect(group.name)}
          variant="outline"
          size="sm"
          className="gap-1"
        >
          Gestionar <ChevronRight className="size-3.5" />
        </Button>
        <Button
          onClick={() => (onSimulate ? onSimulate(group) : onSelect(group.name))}
          size="sm"
          className="gap-1.5"
        >
          <Play className="size-3.5 fill-current" /> Simular
        </Button>
      </div>
    </div>
  );
}
