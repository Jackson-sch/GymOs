"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sparkles,
  Edit2,
  Trash2,
  MoreVertical,
  CheckCircle2,
  ShieldCheck,
  Gift,
  Clock,
  Users,
} from "lucide-react";
import { SpotlightCard } from "@/components/app";
import { formatCurrency } from "@/lib/formats";
import { cn } from "@/lib/utils";

interface MembershipPlanCardProps {
  plan: any;
  baseMonthlyPrice: number;
  onEdit: (plan: any) => void;
  onDelete: (id: string) => void;
  onViewMembers: (plan: any) => void;
}

export function MembershipPlanCard({
  plan,
  baseMonthlyPrice,
  onEdit,
  onDelete,
  onViewMembers,
}: MembershipPlanCardProps) {
  const days = Number(plan.durationDays) || 30;
  const price = Number(plan.price) || 0;
  const monthlyEquivalent = Math.round((price / days) * 30);
  const isBestValue = days >= 180 || plan.allowedClasses;
  const discountPct =
    monthlyEquivalent < baseMonthlyPrice
      ? Math.round(((baseMonthlyPrice - monthlyEquivalent) / baseMonthlyPrice) * 100)
      : 0;

  return (
    <SpotlightCard
      className={cn(
        "relative overflow-hidden flex flex-col p-6 text-card-foreground",
        isBestValue && "border-primary/50 ring-1 ring-primary/20"
      )}
    >
      {isBestValue && (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-mesh opacity-55" />
      )}

      {/* Top Bar: Category, Highlights & Actions */}
      <div className="relative flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="neutral" className="uppercase">
            {plan.category || "GENERAL"}
          </Badge>
          {isBestValue && (
            <Badge variant="default" className="gap-1">
              <Sparkles className="size-3" /> Destacado
            </Badge>
          )}
          {discountPct > 0 && <Badge variant="success">Ahorro {discountPct}%</Badge>}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-lg text-muted-foreground hover:text-foreground shrink-0"
              aria-label="Acciones del plan"
            >
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-popover border-border rounded-xl">
            <DropdownMenuItem
              className="gap-2 text-xs font-medium cursor-pointer"
              onClick={() => onEdit(plan)}
            >
              <Edit2 className="size-3.5 text-primary" /> Editar Plan
            </DropdownMenuItem>
            <DropdownMenuItem
              className="gap-2 text-xs font-medium text-danger focus:text-danger cursor-pointer"
              onClick={() => onDelete(plan.id)}
            >
              <Trash2 className="size-3.5" /> Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Name & Short Description */}
      <div className="relative space-y-1.5 mb-5">
        <h3 className="font-display text-xl font-semibold text-foreground">{plan.name}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 min-h-8">
          {plan.description || "Acceso completo a las instalaciones de entrenamiento."}
        </p>
      </div>

      {/* Pricing & Monthly Equivalence Breakdown */}
      <div className="relative p-4 rounded-xl bg-surface-2/80 border border-border ring-highlight space-y-2 mb-5">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="font-display text-4xl font-semibold tabular-nums text-foreground leading-none">
            {formatCurrency(price)}
          </span>
          <span className="text-xs text-muted-foreground font-mono font-medium whitespace-nowrap">
            / {days} días
          </span>
        </div>
        {days > 31 && (
          <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
            <span className="text-muted-foreground">Equivalente mensual:</span>
            <span className="font-mono tabular-nums font-semibold text-success">
              {formatCurrency(monthlyEquivalent)} / mes
            </span>
          </div>
        )}
      </div>

      {/* Explicit Tier Feature Checklist */}
      <div className="relative space-y-2.5 mb-6 flex-1">
        <div className="flex items-center gap-2.5 text-xs font-medium text-foreground">
          <CheckCircle2 className="size-4 text-success shrink-0" />
          <span>Acceso a Zona de Pesas & Cardio</span>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-medium">
          <CheckCircle2
            className={cn(
              "size-4 shrink-0",
              plan.allowedClasses ? "text-success" : "text-muted-foreground/40"
            )}
          />
          <span
            className={cn(
              plan.allowedClasses ? "text-foreground" : "text-muted-foreground line-through"
            )}
          >
            {plan.allowedClasses
              ? "Clases Grupales Incluidas (Spinning, HIIT, Yoga)"
              : "Clases Grupales no incluidas"}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-medium">
          <ShieldCheck
            className={cn(
              "size-4 shrink-0",
              plan.maxFreezeDays > 0 ? "text-success" : "text-muted-foreground/40"
            )}
          />
          <span
            className={cn(
              plan.maxFreezeDays > 0 ? "text-foreground" : "text-muted-foreground line-through"
            )}
          >
            {plan.maxFreezeDays > 0
              ? `Congelación: ${plan.maxFreezeDays} días permitidos`
              : "Sin días de congelación"}
          </span>
        </div>

        {(plan.name?.toLowerCase().includes("premium") ||
          plan.name?.toLowerCase().includes("vip")) && (
          <div className="flex items-center gap-2.5 text-xs font-medium text-warning">
            <Sparkles className="size-4 shrink-0" />
            <span>2 Pases Mensuales de Invitado Gratis</span>
          </div>
        )}

        {plan.durationDays >= 365 && (
          <div className="flex items-center gap-2.5 text-xs font-medium text-info">
            <Gift className="size-4 shrink-0" />
            <span>Locker Personal Exclusivo Incluido</span>
          </div>
        )}

        <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums text-muted-foreground pt-1">
          <Clock className="size-3.5 text-primary shrink-0" />
          <span>Duración: {days} días calendario</span>
        </div>
      </div>

      {/* Card Footer: Active Members Count & View List Button */}
      <div className="relative flex items-center justify-between pt-4 border-t border-border mt-auto">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-primary/10 border border-primary/20 ring-highlight flex items-center justify-center text-primary">
            <Users className="size-4" />
          </div>
          <div>
            <p className="text-sm font-semibold font-mono tabular-nums text-foreground">
              {plan._count?.memberships || 0}
            </p>
            <p className="text-xs text-muted-foreground">Socios Activos</p>
          </div>
        </div>

        <Button
          onClick={() => onViewMembers(plan)}
          variant="outline"
          size="sm"
          className="text-xs font-medium"
        >
          Ver Lista
        </Button>
      </div>
    </SpotlightCard>
  );
}
