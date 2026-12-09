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

const PULSE_PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const SEMANTIC_COLOR_MAP: Record<string, string> = {
  primary: "var(--chart-1)",
  volt: "var(--chart-1)",
  lime: "var(--chart-1)",
  emerald: "var(--success)",
  green: "var(--success)",
  success: "var(--success)",
  blue: "var(--chart-2)",
  sky: "var(--chart-2)",
  cyan: "var(--chart-2)",
  info: "var(--chart-2)",
  amber: "var(--chart-3)",
  yellow: "var(--chart-3)",
  orange: "var(--chart-3)",
  warning: "var(--chart-3)",
  purple: "var(--chart-4)",
  violet: "var(--chart-4)",
  indigo: "var(--chart-4)",
  rose: "var(--danger)",
  red: "var(--danger)",
  danger: "var(--danger)",
};

const DARK_BLACKLIST = new Set(["#000", "#000000", "#09090b", "#08090c", "#111", "#111111"]);

function resolveChartColor(raw: string | undefined, index: number): string {
  const cleaned = (raw || "").trim().toLowerCase();
  if (!cleaned) return PULSE_PALETTE[index % PULSE_PALETTE.length];
  if (SEMANTIC_COLOR_MAP[cleaned]) return SEMANTIC_COLOR_MAP[cleaned];
  if (
    !DARK_BLACKLIST.has(cleaned) &&
    (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(cleaned) ||
      /^(oklch|rgb|rgba|hsl|hsla|var)\(/i.test(cleaned))
  ) {
    return raw!.trim();
  }
  return PULSE_PALETTE[index % PULSE_PALETTE.length];
}

const defaultData: DataItem[] = [
  { label: "Premium", value: 45, color: "var(--chart-1)" },
  { label: "Estándar", value: 30, color: "var(--chart-2)" },
  { label: "Básico", value: 25, color: "var(--chart-3)" },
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
    .padAngle(data.length > 1 ? 0.05 : 0);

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

              {arcs.map((d, i) => {
                const resolvedColor = resolveChartColor(data[i]?.color, i);
                return (
                  <Tooltip key={(d.data as any)?.label || (d.data as any)?.name || (d.data as any)?.id || `arc-${i}`} delayDuration={0}>
                    <TooltipTrigger asChild>
                      <path
                        d={arcGenerator(d)!}
                        fill={resolvedColor}
                        className="opacity-95 hover:opacity-100 transition-opacity cursor-pointer"
                      />
                    </TooltipTrigger>
                    <TooltipContent className="bg-popover border-border text-popover-foreground font-medium">
                      {data[i].label}: {data[i].value} ({total > 0 ? Math.round((data[i].value / total) * 100) : 0}%)
                    </TooltipContent>
                  </Tooltip>
                );
              })}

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
            const resolvedColor = resolveChartColor(item.color, i);
            return (
              <div key={item.label || i} className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-1.5 h-6 rounded-full shrink-0"
                    style={{ backgroundColor: resolvedColor }}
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
