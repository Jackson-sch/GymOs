import React from "react";
import { cn } from "@/lib/utils";

interface SectionProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  noPadding?: boolean;
  className?: string;
}

export function Section({
  title,
  description,
  action,
  icon: Icon,
  children,
  noPadding = false,
  className,
}: SectionProps) {
  const hasHeader = Boolean(title || description || action);

  return (
    <section
      className={cn(
        "surface-elevated text-card-foreground rounded-2xl overflow-hidden transition-[border-color] duration-300 hover:border-border-strong",
        className
      )}
    >
      {hasHeader && (
        <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <div className="size-8 rounded-lg bg-surface-2 border border-border flex items-center justify-center text-primary shrink-0 ring-highlight">
                <Icon className="size-4" />
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h2 className="text-sm font-semibold tracking-tight text-foreground truncate">{title}</h2>
              )}
              {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
            </div>
          </div>
          {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
        </div>
      )}
      <div className={cn(!noPadding && "p-5")}>{children}</div>
    </section>
  );
}
