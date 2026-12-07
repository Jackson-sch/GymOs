"use client";

import React from "react";
import { pie, arc } from "d3";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface DataItem {
  label: string;
  value: number;
  color: string;
}

const defaultData: DataItem[] = [
  { label: "Premium", value: 45, color: "oklch(70% 0.15 280)" },
  { label: "Estándar", value: 30, color: "oklch(60% 0.12 250)" },
  { label: "Básico", value: 25, color: "oklch(50% 0.1 220)" },
];

export function RadialDonutChart({ data = defaultData }: { data?: DataItem[] }) {
  const [mounted, setMounted] = React.useState(false);
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  if (!mounted) return null;

  const size = 300; // Increased base size for better scaling
  const thickness = isMobile ? 25 : 35;
  const radius = size / 2;
  
  const pieGenerator = pie<DataItem>()
    .value((d) => d.value)
    .padAngle(0.06);

  const arcGenerator = arc<any>()
    .innerRadius(radius - thickness)
    .outerRadius(radius)
    .cornerRadius(isMobile ? 12 : 16);

  const arcs = pieGenerator(data);
  const total = data.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div className="@container flex flex-col items-center justify-center gap-4 p-2 w-full h-full my-auto min-h-[240px]">
      <div className="flex flex-col @[360px]:flex-row items-center justify-center gap-5 @[360px]:gap-7 w-full max-w-full mx-auto my-auto">
        <div className="relative w-36 sm:w-44 max-w-[180px] aspect-square flex items-center justify-center shrink-0">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full relative select-none"
            preserveAspectRatio="xMidYMid meet"
          >
            <g transform={`translate(${radius}, ${radius})`}>
              {/* Background Track */}
              <circle r={radius - thickness / 2} fill="none" stroke="var(--border)" strokeOpacity="0.5" strokeWidth={thickness} />

              {arcs.map((d, i) => (
                <Tooltip key={(d.data as any)?.label || (d.data as any)?.name || (d.data as any)?.id || `arc-${i}`} delayDuration={0}>
                  <TooltipTrigger asChild>
                    <path
                      d={arcGenerator(d)!}
                      fill={data[i]?.color || "var(--chart-1)"}
                      className="opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
                    />
                  </TooltipTrigger>
                  <TooltipContent className="bg-popover border-border text-popover-foreground font-medium">
                    {data[i].label}: {data[i].value} ({total > 0 ? Math.round((data[i].value / total) * 100) : 0}%)
                  </TooltipContent>
                </Tooltip>
              ))}

              {/* Inner clean circle */}
              <circle r={radius - thickness - 6} fill="var(--surface)" />

              <text
                textAnchor="middle"
                alignmentBaseline="middle"
                className="fill-foreground text-3xl sm:text-4xl font-semibold font-mono tabular-nums tracking-tight"
              >
                {total}
              </text>
              <text
                y={28}
                textAnchor="middle"
                alignmentBaseline="middle"
                className="fill-muted-foreground text-xs uppercase tracking-widest font-semibold"
              >
                Total
              </text>
            </g>
          </svg>
        </div>

        <div className="grid grid-cols-3 @[360px]:grid-cols-1 gap-3 @[360px]:gap-4 w-full @[360px]:w-auto">
          {data.map((item, i) => {
            const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
            return (
              <div key={item.label || i} className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-1.5 h-6 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground font-medium truncate">
                      {item.label}
                    </p>
                    <p className="text-sm @[360px]:text-base font-semibold font-mono tabular-nums text-foreground">
                      {item.value}{" "}
                      <span className="text-xs font-sans text-muted-foreground font-normal">
                        ({pct}%)
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
