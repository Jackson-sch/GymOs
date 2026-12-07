import React from "react";
import { cn } from "@/lib/utils";

interface ActivityRingProps {
  /** Progreso entre 0 y 1. */
  value: number;
  size?: number;
  stroke?: number;
  toneClassName?: string;
  className?: string;
  children?: React.ReactNode;
}

/** Anillo de progreso estilo reloj deportivo. */
export function ActivityRing({
  value,
  size = 96,
  stroke = 9,
  toneClassName = "text-primary",
  className,
  children,
}: ActivityRingProps) {
  const clamped = Math.max(0, Math.min(1, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className={cn("-rotate-90", toneClassName)} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          className="transition-[stroke-dashoffset] duration-1000 ease-out-expo"
        />
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>}
    </div>
  );
}
