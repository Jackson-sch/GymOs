"use client";

import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const days = ["Lun", "Mar", "Mie", "Jue", "Vie", "Sab", "Dom"];
const hours = ["06h", "08h", "10h", "12h", "14h", "16h", "18h", "20h", "22h"];

export function ActivityHeatmap({ data }: { data?: number[][] }) {
  if (!data) {
    return (
      <div className="w-full h-[300px] flex items-center justify-center">
        <div className="size-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Heatmap Grid Container */}
      <div className="relative overflow-x-auto pb-2 custom-scrollbar">
        <div className="min-w-[440px] sm:min-w-0">
        {/* Days Header */}
        <div className="grid grid-cols-[3rem_1fr] mb-3">
          <div /> {/* Spacer for hour labels */}
          <div className="grid grid-cols-7 gap-2">
            {days.map((day) => (
              <div key={day} className="text-center">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                  {day}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Rows */}
        <div className="space-y-2">
          {hours.map((hour, hIndex) => (
            <div key={hour} className="grid grid-cols-[3rem_1fr] items-center">
              <span className="text-xs text-right pr-3 text-muted-foreground font-medium font-mono">
                {hour}
              </span>
              <div className="grid grid-cols-7 gap-2">
                {(data[hIndex] || Array(7).fill(0)).map((intensity, dIndex) => (
                  <Tooltip key={`${hIndex}-${dIndex}`} delayDuration={0}>
                    <TooltipTrigger asChild>
                      <div
                        className="h-11 rounded-md transition-colors cursor-pointer"
                        style={{
                          backgroundColor: `color-mix(in oklab, var(--primary) ${Math.round(Math.max(0.08, intensity) * 100)}%, var(--surface))`,
                          border: "1px solid var(--border)"
                        }}
                      />
                    </TooltipTrigger>
                    <TooltipContent className="bg-popover border-border text-popover-foreground font-medium">
                      {days[dIndex]} a las {hours[hIndex]}: {Math.round(intensity * 100)}%
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </div>
          ))}
        </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
        <span className="text-xs text-muted-foreground font-medium">Menos</span>
        <div className="flex gap-1.5">
          {[0.2, 0.4, 0.6, 0.8, 1].map((lvl) => (
            <div
              key={lvl}
              className="size-4 rounded-sm border border-border"
              style={{ backgroundColor: `color-mix(in oklab, var(--primary) ${Math.round(lvl * 100)}%, var(--surface))` }}
            />
          ))}
        </div>
        <span className="text-xs text-muted-foreground font-medium">Más</span>
      </div>
    </div>
  );
}
