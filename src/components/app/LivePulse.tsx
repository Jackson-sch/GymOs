import React from "react";
import { cn } from "@/lib/utils";

type PulseTone = "primary" | "success" | "warning" | "danger" | "info";

const TONE: Record<PulseTone, string> = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

interface LivePulseProps {
  tone?: PulseTone;
  label?: string;
  className?: string;
}

/** Punto animado que indica un dato en tiempo real. */
export function LivePulse({ tone = "primary", label, className }: LivePulseProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 min-w-0", className)}>
      <span className="relative flex size-2 shrink-0">
        <span
          aria-hidden
          className={cn("absolute inline-flex size-full rounded-full animate-live-pulse", TONE[tone])}
        />
        <span className={cn("relative inline-flex size-2 rounded-full", TONE[tone])} />
      </span>
      {label && <span className="text-xs font-medium text-muted-foreground truncate">{label}</span>}
    </span>
  );
}
