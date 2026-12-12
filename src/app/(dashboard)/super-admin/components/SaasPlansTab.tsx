"use client";

import React from "react";
import { Award, CheckCircle2, Crown, Zap } from "lucide-react";
import { SAAS_PLANS, type SaasPlanTier } from "@/lib/saas-plans";
import { Section } from "@/components/app";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const SAAS_TIER_VISUALS: Record<
  SaasPlanTier,
  {
    icon: typeof Zap;
    accentBorder: string;
    iconBg: string;
    badgeColor: string;
  }
> = {
  STARTER: {
    icon: Zap,
    accentBorder: "border-info/30",
    iconBg: "bg-info-subtle text-info border-info/30",
    badgeColor: "bg-info-subtle text-info border-info/30",
  },
  PRO: {
    icon: Award,
    accentBorder: "border-primary/40",
    iconBg: "bg-primary/10 text-primary border-primary/30",
    badgeColor: "bg-primary/10 text-primary border-primary/30",
  },
  ENTERPRISE: {
    icon: Crown,
    accentBorder: "border-border",
    iconBg: "bg-surface-2 text-primary border-border",
    badgeColor: "bg-surface-2 text-foreground border-border",
  },
};

interface SaasPlansTabProps {
  onSelectPlanForCreate: (tier: SaasPlanTier) => void;
}

export function SaasPlansTab({ onSelectPlanForCreate }: SaasPlansTabProps) {
  return (
    <Section
      title="Planes SaaS & Paquetes de Suscripción"
      description="Definición de límites, características y tarifas de los gimnasios en GymOS"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
        {SAAS_PLANS.map((plan) => {
          const visual = SAAS_TIER_VISUALS[plan.tier];
          const Icon = visual.icon;

          return (
            <div
              key={plan.tier}
              className={`p-6 rounded-xl bg-surface border ${visual.accentBorder} space-y-5 flex flex-col justify-between relative`}
            >
              {plan.highlight && (
                <Badge className="absolute -top-2.5 right-4 text-xs font-semibold">
                  Más Vendido
                </Badge>
              )}

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`size-10 rounded-lg border flex items-center justify-center ${visual.iconBg}`}
                  >
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold tracking-tight text-foreground">
                      {plan.name}
                    </h3>
                    <Badge
                      variant="outline"
                      className={`text-xs font-medium mt-0.5 ${visual.badgeColor}`}
                    >
                      Tier {plan.tier}
                    </Badge>
                  </div>
                </div>

                <div className="pt-1">
                  <span className="text-3xl font-semibold font-mono tabular-nums text-foreground">
                    {plan.priceLabel}
                  </span>
                  <span className="text-xs text-muted-foreground"> / mes por gimnasio</span>
                </div>

                <ul className="space-y-2.5 pt-4 border-t border-border">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-center gap-2.5 text-xs text-foreground/90"
                    >
                      <CheckCircle2 className="size-4 text-success shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-border">
                <Button
                  onClick={() => onSelectPlanForCreate(plan.tier)}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  Asignar a Nuevo Gimnasio
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
