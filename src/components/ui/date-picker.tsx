"use client";

import * as React from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DatePickerProps {
  value?: Date | string | null;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  clearable?: boolean;
  captionLayout?: "label" | "dropdown";
  startYear?: number;
  endYear?: number;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Seleccionar fecha...",
  className,
  disabled = false,
  clearable = true,
  captionLayout = "dropdown",
  startYear = 1940,
  endYear = 2035,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);

  const selectedDate = React.useMemo(() => {
    if (!value) return undefined;
    if (value instanceof Date) return isNaN(value.getTime()) ? undefined : value;
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? undefined : parsed;
  }, [value]);

  const handleSelect = (date: Date | undefined) => {
    onChange?.(date);
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange?.(undefined);
  };

  const startMonth = React.useMemo(() => new Date(startYear, 0), [startYear]);
  const endMonth = React.useMemo(() => new Date(endYear, 11), [endYear]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative w-full">
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              "w-full h-10 px-3.5 rounded-lg justify-between text-left font-normal border-border bg-background hover:bg-surface-2 text-xs transition-colors",
              clearable && selectedDate && !disabled && "pr-9",
              !selectedDate && "text-muted-foreground",
              className
            )}
          >
            <div className="flex items-center gap-2.5 truncate">
              <CalendarIcon className="size-4 text-primary shrink-0" />
              <span className="truncate font-medium">
                {selectedDate ? (
                  format(selectedDate, "PPP", { locale: es })
                ) : (
                  <span>{placeholder}</span>
                )}
              </span>
            </div>
          </Button>
        </PopoverTrigger>

        {clearable && selectedDate && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-surface-2 text-muted-foreground hover:text-foreground transition-colors shrink-0"
            title="Limpiar fecha"
            aria-label="Limpiar fecha"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <PopoverContent className="w-auto p-0 bg-popover border-border rounded-xl shadow-md" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={handleSelect}
          captionLayout={captionLayout}
          startMonth={startMonth}
          endMonth={endMonth}
          locale={es}
        />
      </PopoverContent>
    </Popover>
  );
}
