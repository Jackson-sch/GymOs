"use client";

import React, { useEffect, useRef, useState } from "react";

interface NumberTickerProps {
  value: number;
  /** Formateador final (moneda, porcentaje, etc.). */
  format?: (n: number) => string;
  duration?: number;
  decimals?: number;
  className?: string;
}

function easeOutExpo(t: number) {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/** Cifra que cuenta desde 0 hasta su valor. Respeta prefers-reduced-motion. */
export function NumberTicker({
  value,
  format,
  duration = 1100,
  decimals = 0,
  className,
}: NumberTickerProps) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(0);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !Number.isFinite(value)) {
      setDisplay(value);
      return;
    }

    const from = fromRef.current;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const next = from + (value - from) * easeOutExpo(progress);
      setDisplay(next);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  const rounded = Number(display.toFixed(decimals));
  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {format ? format(rounded) : rounded.toLocaleString("es-PE")}
    </span>
  );
}
