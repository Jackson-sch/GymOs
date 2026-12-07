"use client";

import React from "react";
import { format, addDays, startOfWeek, isSameDay, eachDayOfInterval } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WeeklyCalendarProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
}

export function WeeklyCalendar({ selectedDate, onDateSelect }: WeeklyCalendarProps) {
  const [currentWeekStart, setCurrentWeekStart] = React.useState(
    () => startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const today = React.useMemo(() => new Date(), []);

  const days = eachDayOfInterval({
    start: currentWeekStart,
    end: addDays(currentWeekStart, 6),
  });

  const nextWeek = () => setCurrentWeekStart(addDays(currentWeekStart, 7));
  const prevWeek = () => setCurrentWeekStart(addDays(currentWeekStart, -7));

  return (
    <div className="space-y-4">
      {/* Calendar Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-primary/10 border border-primary/25 text-primary">
            <CalendarIcon className="size-4" />
          </div>
          <div>
            <h3 className="font-semibold text-sm tracking-tight text-foreground capitalize">
              {format(currentWeekStart, "MMMM yyyy", { locale: es })}
            </h3>
            <p className="text-xs text-muted-foreground font-medium">
              Semana Actual
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={prevWeek}
            className="size-9 rounded-lg border-border bg-background hover:bg-surface-2 hover:border-primary/40 text-foreground transition-colors"
            title="Semana anterior"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={nextWeek}
            className="size-9 rounded-lg border-border bg-background hover:bg-surface-2 hover:border-primary/40 text-foreground transition-colors"
            title="Semana siguiente"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {/* 7-Day Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="grid grid-cols-7 gap-2.5 md:gap-3 min-w-135 sm:min-w-0">
          {days.map((day) => {
            const isSelected = isSameDay(day, selectedDate);
            const isToday = isSameDay(day, today);

            return (
              <button
                key={day.toString()}
                type="button"
                onClick={() => onDateSelect(day)}
                className={cn(
                  "flex flex-col items-center justify-center p-3 md:p-4 rounded-xl border transition-colors group",
                  isSelected
                    ? "bg-primary border-primary text-primary-foreground font-semibold"
                    : isToday
                    ? "bg-primary/10 border-primary/40 text-primary hover:bg-primary/15 hover:border-primary"
                    : "bg-surface border-border hover:bg-surface-2 hover:border-primary/40 text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn(
                  "text-xs uppercase font-medium mb-1",
                  isSelected ? "text-primary-foreground/90" : "text-muted-foreground group-hover:text-primary"
                )}>
                  {format(day, "EEE", { locale: es })}
                </span>
                <span className={cn(
                  "text-lg md:text-xl font-semibold font-mono tabular-nums leading-none",
                  isSelected ? "text-primary-foreground" : isToday ? "text-primary" : "text-foreground"
                )}>
                  {format(day, "d")}
                </span>
                {isToday && !isSelected && (
                  <div className="mt-1.5 size-1.5 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
