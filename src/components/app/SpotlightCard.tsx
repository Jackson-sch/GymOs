"use client";

import React, { useCallback } from "react";
import { cn } from "@/lib/utils";

type SpotlightCardProps = React.HTMLAttributes<HTMLDivElement> & {
  as?: "div" | "section" | "article";
};

/**
 * Tarjeta con halo que sigue al cursor (utilidad oficial `spotlight`).
 * El halo se pinta con variables CSS, sin re-render de React.
 */
export function SpotlightCard({
  as: Tag = "div",
  className,
  onMouseMove,
  children,
  ...props
}: SpotlightCardProps) {
  const handleMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
      onMouseMove?.(e);
    },
    [onMouseMove]
  );

  return (
    <Tag
      onMouseMove={handleMove}
      className={cn(
        "spotlight surface-elevated rounded-2xl transition-[box-shadow,border-color] duration-300 hover:shadow-2 hover:border-border-strong",
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
