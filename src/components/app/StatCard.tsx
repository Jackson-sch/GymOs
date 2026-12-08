import React from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { SpotlightCard } from "./SpotlightCard";
import { Sparkline } from "./Sparkline";

export type StatDeltaTone = "success" | "warning" | "danger" | "info" | "neutral";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  delta?: string;
  deltaTone?: StatDeltaTone;
  icon?: React.ComponentType<{ className?: string }>;
  hint?: string;
  loading?: boolean;
  trend?: number[];
  /** Variante héroe: cifra display grande y acento de marca. */
  hero?: boolean;
  className?: string;
}

const DELTA_TONE_CLASSES: Record<StatDeltaTone, string> = {
  success: "bg-success-subtle text-success border-success/20",
  warning: "bg-warning-subtle text-warning border-warning/20",
  danger: "bg-danger-subtle text-danger border-danger/20",
  info: "bg-info-subtle text-info border-info/20",
  neutral: "bg-surface-2 text-muted-foreground border-border",
};

const SPARK_TONE: Record<StatDeltaTone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
  neutral: "text-primary",
};

export function StatCard({
  label,
  value,
  delta,
  deltaTone = "neutral",
  icon: Icon,
  hint,
  loading = false,
  trend,
  hero = false,
  className,
}: StatCardProps) {
  return (
    <SpotlightCard
      className={cn(
        "relative overflow-hidden p-5 flex flex-col justify-between gap-4 text-card-foreground",
        hero && "p-6",
        className
      )}
    >
      <div className="relative flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              "size-9 rounded-xl border flex items-center justify-center shrink-0 ring-highlight",
              hero
                ? "bg-primary text-primary-foreground border-primary shadow-glow"
                : "bg-surface-2 border-border text-muted-foreground"
            )}
          >
            <Icon className="size-4" />
          </div>
        )}
      </div>

      {loading ? (
        <div className="relative space-y-2">
          <Skeleton className={cn(hero ? "h-12 w-40" : "h-8 w-24")} />
          <Skeleton className="h-4 w-16" />
        </div>
      ) : (
        <div className="relative flex items-end justify-between gap-3">
          <div className="space-y-2 min-w-0">
            <div
              className={cn(
                "font-display font-semibold tabular-nums text-foreground leading-none",
                hero ? "text-3xl sm:text-4xl lg:text-5xl" : "text-2xl sm:text-3xl"
              )}
            >
              {value}
            </div>
            {(delta || hint) && (
              <div className="flex items-center gap-2 flex-wrap">
                {delta && (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold",
                      DELTA_TONE_CLASSES[deltaTone]
                    )}
                  >
                    {delta}
                  </span>
                )}
                {hint && <span className="text-xs text-muted-foreground truncate">{hint}</span>}
              </div>
            )}
          </div>
          {trend && trend.length > 1 && (
            <Sparkline
              data={trend}
              toneClassName={hero ? "text-primary" : SPARK_TONE[deltaTone]}
              className="shrink-0"
            />
          )}
        </div>
      )}
    </SpotlightCard>
  );
}
