"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckCircle2 } from "lucide-react";

interface JoinPlanSelectorProps {
  plans: any[];
  branches: any[];
  selectedPlan: any;
  setSelectedPlan: (plan: any) => void;
  selectedBranchId: string;
  setSelectedBranchId: (id: string) => void;
  onContinue: () => void;
}

export function JoinPlanSelector({
  plans,
  branches,
  selectedPlan,
  setSelectedPlan,
  selectedBranchId,
  setSelectedBranchId,
  onContinue,
}: JoinPlanSelectorProps) {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-1.5">
        <h2 className="text-2xl font-semibold tracking-tight">Selecciona tu Plan de Entrenamiento</h2>
        <p className="text-xs text-muted-foreground">Únete hoy y obtén acceso instantáneo con código QR</p>
      </div>

      {branches.length > 0 && (
        <div className="max-w-md mx-auto space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            Selecciona tu Sede Principal
          </Label>
          <Select value={selectedBranchId} onValueChange={setSelectedBranchId}>
            <SelectTrigger className="w-full bg-background border-border h-10 rounded-lg text-xs font-medium">
              <SelectValue placeholder="Todas las Sedes / Acceso Libre" />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border text-foreground rounded-lg">
              <SelectItem value="ALL">Todas las Sedes / Acceso Libre</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name} {b.address ? `(${b.address})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {plans.map((plan) => {
          const isSelected = selectedPlan?.id === plan.id;
          return (
            <div
              key={plan.id}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.currentTarget.click();
                }
              }}
              onClick={() => setSelectedPlan(plan)}
              className={`p-5 rounded-xl border cursor-pointer transition-colors flex flex-col justify-between space-y-5 ${
                isSelected
                  ? "bg-primary/5 border-primary ring-1 ring-primary/30"
                  : "bg-card border-border hover:border-primary/40"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-semibold text-primary tracking-wider">
                    {plan.durationDays >= 360
                      ? "Anual"
                      : plan.durationDays >= 90
                      ? "Trimestral"
                      : "Mensual"}
                  </span>
                  {isSelected && <CheckCircle2 className="size-4 text-primary" />}
                </div>

                <h3 className="text-lg font-semibold tracking-tight text-foreground">{plan.name}</h3>

                <div>
                  <span className="text-3xl font-semibold font-mono tabular-nums text-foreground">
                    S/ {Number(plan.price).toFixed(2)}
                  </span>
                  <span className="text-xs text-muted-foreground"> / {plan.durationDays} días</span>
                </div>

                {plan.description && (
                  <p className="text-xs text-muted-foreground">{plan.description}</p>
                )}
              </div>

              <Button
                onClick={() => {
                  setSelectedPlan(plan);
                  onContinue();
                }}
                variant={isSelected ? "default" : "outline"}
                className="w-full h-10 rounded-lg font-semibold text-xs"
              >
                Inscribirme Ahora
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
