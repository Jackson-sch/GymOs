"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

interface GymOSLogoProps {
  className?: string;
  /**
   * "mark": trazo limpio `currentColor` para contenedores con fondo `bg-brand`.
   * "badge": tile obsidiana completo con monograma en degradado Volt -> Esmeralda.
   */
  variant?: "mark" | "badge";
}

/**
 * Monograma oficial GymOS Pulse ("G" cinética + nodo Pulse).
 */
export function GymOSLogo({ className, variant = "mark" }: GymOSLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `gymos-volt-${uid}`;
  const rimId = `gymos-rim-${uid}`;

  if (variant === "badge") {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
        className={cn("size-9 shrink-0", className)}
      >
        <defs>
          <linearGradient id={gradId} x1="12" y1="11" x2="52" y2="53" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C8F84E" />
            <stop offset="52%" stopColor="#96F042" />
            <stop offset="100%" stopColor="#2AD88A" />
          </linearGradient>
          <linearGradient id={rimId} x1="32" y1="0" x2="32" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#08090C" />
        <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.25" stroke={`url(#${rimId})`} strokeWidth="1.5" />
        <path
          d="M44 20.5L37.5 14H23.5L14 23.5V40.5L23.5 50H39.5L49 40.5V29.5H32.5"
          stroke={`url(#${gradId})`}
          strokeWidth="5.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="46.5" cy="22.5" r="3" fill="#C8F84E" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className={cn("size-5 shrink-0", className)}
    >
      <path
        d="M45 19.5L38 12.5H23L13 22.5V41.5L23 51.5H40L50 41.5V29.5H32.5"
        stroke="currentColor"
        strokeWidth="6.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="47.5" cy="21.5" r="3.4" fill="currentColor" />
    </svg>
  );
}
