"use client";

import React from "react";
import { scaleBand, scaleLinear, max } from "d3";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface DataItem {
  key: string;
  value: number;
}

const defaultData: DataItem[] = [
  { key: "Membresías", value: 65 },
  { key: "Entrenamientos", value: 45 },
  { key: "Clases Grupales", value: 30 },
  { key: "Cafetería", value: 20 },
  { key: "Suplementos", value: 15 },
].toSorted((a, b) => b.value - a.value);

export function RosenChart({ data = defaultData }: { data?: DataItem[] }) {
  const [isMobile, setIsMobile] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const width = 600;
  const height = 300;
  const margin = { 
    top: 20, 
    right: 40, 
    bottom: 20, 
    left: isMobile ? 80 : 120 
  };
  
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const yScale = scaleBand()
    .domain(data.map((d) => d.key))
    .range([0, innerHeight])
    .padding(data.length < 3 ? 0.8 : data.length < 5 ? 0.6 : 0.4);

  const xScale = scaleLinear()
    .domain([0, max(data.map((d) => d.value)) ?? 0])
    .range([0, innerWidth]);

  return (
    <div className="relative w-full aspect-video md:aspect-2/1 min-h-[250px] md:min-h-[300px]">
      {!mounted ? null : (
        <svg 
          viewBox={`0 0 ${width} ${height}`} 
          className="w-full h-full select-none"
          preserveAspectRatio="xMidYMid meet"
        >
        {/* Grid Lines */}
        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {xScale.ticks(5).map((t) => (
            <line
              key={`grid-${t}`}
              x1={xScale(t)}
              x2={xScale(t)}
              y1="0"
              y2={innerHeight}
              stroke="white"
              strokeOpacity="0.05"
              strokeDasharray="4 4"
            />
          ))}

          {/* Bars */}
          {data.map((d) => (
            <TooltipProvider key={d.key}>
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <g className="cursor-pointer group">
                    <rect
                      x="0"
                      y={yScale(d.key)}
                      width={xScale(d.value)}
                      height={yScale.bandwidth()}
                      fill="var(--chart-1)"
                      fillOpacity="0.85"
                      rx="4"
                      className="group-hover:fill-opacity-100 transition-opacity"
                    />
                    <line
                      x1={xScale(d.value)}
                      x2={xScale(d.value)}
                      y1={yScale(d.key)}
                      y2={yScale(d.key)! + yScale.bandwidth()}
                      stroke="var(--border)"
                      strokeWidth="1"
                    />
                  </g>
                </TooltipTrigger>
                <TooltipContent className="bg-popover border-border text-popover-foreground font-medium">
                  {d.key}: S/. {d.value.toLocaleString()}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ))}
        </g>

        {/* Labels */}
        <g transform={`translate(${margin.left - 10}, ${margin.top})`}>
          {data.map((d) => (
            <text
              key={`label-${d.key}`}
              x="0"
              y={yScale(d.key)! + yScale.bandwidth() / 2}
              textAnchor="end"
              alignmentBaseline="middle"
              className="fill-muted-foreground font-sans font-medium text-xs"
            >
              {isMobile ? d.key.substring(0, 8) + ".." : d.key}
            </text>
          ))}
        </g>
      </svg>
      )}
    </div>
    
  );
}
