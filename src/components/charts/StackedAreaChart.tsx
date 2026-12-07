"use client";

import React from "react";
import { scaleLinear, scalePoint, area, line, curveMonotoneX, max } from "d3";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const days = ["Lun", "Mar", "Mie", "Jue", "Vie", "Sab", "Dom"];

interface DataPoint {
  day: string;
  musculacion: number;
  cardio: number;
  clases: number;
}

const data: DataPoint[] = [
  { day: "Lun", musculacion: 120, cardio: 80, clases: 60 },
  { day: "Mar", musculacion: 100, cardio: 70, clases: 80 },
  { day: "Mie", musculacion: 110, cardio: 90, clases: 50 },
  { day: "Jue", musculacion: 90, cardio: 60, clases: 100 },
  { day: "Vie", musculacion: 130, cardio: 85, clases: 70 },
  { day: "Sab", musculacion: 70, cardio: 40, clases: 30 },
  { day: "Dom", musculacion: 40, cardio: 20, clases: 10 },
];

export function StackedAreaChart({ 
  data,
  tooltipLabel = "Asistencias",
  height = 350
}: { 
  data?: { name: string, value: number }[];
  tooltipLabel?: string;
  height?: number;
}) {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  if (!data) return <div className="h-[200px] flex items-center justify-center animate-pulse bg-surface-2 rounded-lg" />;

  const width = 600;
  // const height = 300; // Removed local fixed height
  const margin = { 
    top: 20, 
    right: 20, 
    bottom: isMobile ? 30 : 40, 
    left: isMobile ? 42 : 52 
  };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const xScale = scalePoint()
    .domain(data.map(d => d.name))
    .range([0, innerWidth]);

  const yScale = scaleLinear()
    .domain([0, max(data, (d) => d.value) || 10])
    .nice()
    .range([innerHeight, 0]);

  const areaGenerator = area<{ name: string, value: number }>()
    .x((d) => xScale(d.name)!)
    .y0(innerHeight)
    .y1((d) => yScale(d.value))
    .curve(curveMonotoneX);

  const lineGenerator = line<{ name: string, value: number }>()
    .x((d) => xScale(d.name)!)
    .y((d) => yScale(d.value))
    .curve(curveMonotoneX);

  return (
    <div className="w-full aspect-video md:aspect-2/1 min-h-[250px] md:min-h-[300px] relative">
      <svg 
        viewBox={`0 0 ${width} ${height}`} 
        className="w-full h-full overflow-visible"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="area-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {/* Grid lines */}
          {yScale.ticks(5).map((t) => (
            <g key={t} transform={`translate(0, ${yScale(t)})`}>
              <line x2={innerWidth} stroke="var(--border)" strokeOpacity="0.6" strokeDasharray="4 4" />
              <text x="-10" dy="0.32em" textAnchor="end" className="fill-muted-foreground text-xs font-mono font-medium">
                {t}
              </text>
            </g>
          ))}

          {/* Area layer */}
          <path
            d={areaGenerator(data)!}
            fill="var(--primary)"
            fillOpacity="0.12"
            className="transition-colors duration-700"
          />

          {/* Line layer */}
          <path
            d={lineGenerator(data)!}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Interactive Points */}
          <TooltipProvider>
            {data.map((d) => (
              <Tooltip key={(d as any).id || `point-${d.name}`} delayDuration={0}>
                <TooltipTrigger asChild>
                  <circle
                    cx={xScale(d.name)}
                    cy={yScale(d.value)}
                    r="4"
                    fill="var(--primary)"
                    className="stroke-background stroke-2 cursor-pointer"
                  />
                </TooltipTrigger>
                <TooltipContent className="bg-popover border-border text-popover-foreground font-medium z-50">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-muted-foreground">{d.name}</span>
                    <span className="text-sm font-semibold font-mono tabular-nums">{tooltipLabel} {d.value.toLocaleString()}</span>
                  </div>
                </TooltipContent>
              </Tooltip>
            ))}
          </TooltipProvider>

          {/* X-Axis labels */}
          {data.map((d, i) => (
            <text
              key={`label-${d.name}-${i}`}
              x={xScale(d.name)}
              y={innerHeight + 25}
              textAnchor="middle"
              className="fill-muted-foreground text-xs font-medium"
            >
              {d.name}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}
