"use client";

import React, { useCallback } from "react";
import { cn } from "@/lib/utils";

type SpotlightCardProps = React.HTMLAttributes<HTMLDivElement> & {
  as?: "div" | "section" | "article";
  elevated?: boolean;
  ambient?: boolean;
};

/**
 * Tarjeta sólida con elevación Pulse y halo radial que sigue al cursor (`.pulse-card--spotlight`).
 * Las coordenadas `--mouse-x` / `--mouse-y` se actualizan directo en CSS sin re-render de React.
 */
export function SpotlightCard({
  as: Tag = "div",
  elevated = false,
  ambient: _ambient = false,
  className,
  onPointerMove,
  children,
  ...props
}: SpotlightCardProps) {
  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
      onPointerMove?.(e);
    },
    [onPointerMove]
  );

  return (
    <Tag
      onPointerMove={handlePointerMove}
      className={cn(
        "pulse-card pulse-card--spotlight",
        elevated && "pulse-card--elevated",
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
