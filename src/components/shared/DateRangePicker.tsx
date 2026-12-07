"use client";

import React, { useMemo } from "react";
import { format, subDays, startOfMonth, startOfYear } from "date-fns";
import { DateRange } from "react-day-picker";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DateRangePickerProps {
  from?: string | null;
  to?: string | null;
  onSelectRange: (range: { from: string | null; to: string | null }) => void;
  placeholder?: string;
  className?: string;
  showPresets?: boolean;
  align?: "start" | "center" | "end";
}

export function DateRangePicker({
  from,
  to,
  onSelectRange,
  placeholder = "Filtrar por fechas",
  className,
  showPresets = true,
  align = "end",
}: DateRangePickerProps) {
  // Convert string (YYYY-MM-DD) to Date object safely
  const dateRange: DateRange | undefined = useMemo(() => {
    const fromDate = from ? new Date(from.includes("T") ? from : `${from}T00:00:00`) : undefined;
    const toDate = to ? new Date(to.includes("T") ? to : `${to}T00:00:00`) : undefined;

    if (!fromDate && !toDate) return undefined;
    return { from: fromDate, to: toDate };
  }, [from, to]);

  const handleSelect = (range: DateRange | undefined) => {
    const fromStr = range?.from ? format(range.from, "yyyy-MM-dd") : null;
    const toStr = range?.to ? format(range.to, "yyyy-MM-dd") : null;
    onSelectRange({ from: fromStr, to: toStr });
  };

  const handleQuickPreset = (days: number | "month" | "year") => {
    const now = new Date();
    let startDate: Date;

    if (days === "month") {
      startDate = startOfMonth(now);
    } else if (days === "year") {
      startDate = startOfYear(now);
    } else {
      startDate = subDays(now, days);
    }

    onSelectRange({
      from: format(startDate, "yyyy-MM-dd"),
      to: format(now, "yyyy-MM-dd"),
    });
  };

  const handleReset = () => {
    onSelectRange({ from: null, to: null });
  };

  const hasSelection = Boolean(from || to);

  return (
    <div className={cn("flex flex-col space-y-2", className)}>
      {showPresets && (
        <div className="flex items-center gap-1 flex-wrap justify-end">
          <span className="text-xs font-medium text-muted-foreground mr-1">Rápido:</span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => handleQuickPreset(7)}
            className="h-7 text-xs font-medium px-2 rounded-md hover:bg-surface-2"
          >
            7D
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => handleQuickPreset(30)}
            className="h-7 text-xs font-medium px-2 rounded-md hover:bg-surface-2"
          >
            30D
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => handleQuickPreset("month")}
            className="h-7 text-xs font-medium px-2 rounded-md hover:bg-surface-2"
          >
            Este Mes
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => handleQuickPreset("year")}
            className="h-7 text-xs font-medium px-2 rounded-md hover:bg-surface-2"
          >
            Año
          </Button>
        </div>
      )}

      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="bg-background hover:bg-surface-2 border-border rounded-lg h-10 px-3.5 font-medium text-xs gap-2 transition-colors"
          >
            <CalendarIcon className="size-4 text-primary shrink-0" />
            <span className="truncate">
              {dateRange?.from && dateRange?.to
                ? `${format(dateRange.from, "dd MMM")} - ${format(dateRange.to, "dd MMM yyyy")}`
                : dateRange?.from
                ? `Desde ${format(dateRange.from, "dd MMM yyyy")}`
                : placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="p-0 border-border bg-popover w-auto rounded-xl"
          align={align}
        >
          <Calendar
            mode="range"
            defaultMonth={dateRange?.from}
            selected={dateRange}
            onSelect={handleSelect}
            numberOfMonths={2}
            captionLayout="dropdown"
            startMonth={new Date(2020, 0)}
            endMonth={new Date(2035, 11)}
            className="p-3"
          />
          {hasSelection && (
            <div className="p-3 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="w-full h-9 text-xs font-medium hover:bg-danger-subtle text-danger transition-colors gap-2"
              >
                <X className="size-3.5" />
                Resetear Rango de Fechas
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
