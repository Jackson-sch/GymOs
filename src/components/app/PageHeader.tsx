import React from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Texto pequeño sobre el título (contexto o módulo). */
  eyebrow?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  eyebrow,
  badge,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col gap-4 pb-6 mb-6 sm:flex-row sm:items-end sm:justify-between animate-reveal",
        className
      )}
    >
      <div className="space-y-2 min-w-0">
        {eyebrow && (
          <div className="text-xs font-medium uppercase tracking-widest text-primary">{eyebrow}</div>
        )}
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground leading-tight">{title}</h1>
          {badge}
        </div>
        {description && <p className="text-sm text-muted-foreground max-w-2xl">{description}</p>}
      </div>

      {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}

      <div aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-border" />
    </div>
  );
}
