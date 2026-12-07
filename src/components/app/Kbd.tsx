import React from "react";
import { cn } from "@/lib/utils";

export function Kbd({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-border bg-surface-2 px-1.5 font-mono text-xs font-medium text-muted-foreground ring-highlight",
        className
      )}
    >
      {children}
    </kbd>
  );
}
