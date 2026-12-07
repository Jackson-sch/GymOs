export interface ClassOccurrence {
  startTime: Date;
  endTime: Date;
  index: number;
  total: number;
}

/**
 * Genera fechas de ocurrencias recurrentes semanales o por días específicos de la semana.
 */
export function generateClassOccurrences(input: {
  startTime: Date;
  durationMins: number;
  recurrenceWeeks?: number;
  recurrenceDays?: number[];
}): ClassOccurrence[] {
  const weeks = Math.min(Math.max(1, Math.trunc(input.recurrenceWeeks ?? 1)), 52);
  const durationMs = Math.max(1, input.durationMins) * 60_000;

  const validDays = Array.from(
    new Set(
      (input.recurrenceDays ?? []).filter(
        (d) => Number.isInteger(d) && d >= 0 && d <= 6
      )
    )
  ).sort((a, b) => a - b);

  const starts: Date[] = [];

  if (validDays.length > 0) {
    const base = new Date(input.startTime);
    const baseHours = base.getHours();
    const baseMinutes = base.getMinutes();
    const baseSeconds = base.getSeconds();
    const baseMs = base.getMilliseconds();

    for (let dayOffset = 0; dayOffset < weeks * 7; dayOffset++) {
      const candidate = new Date(base);
      candidate.setDate(base.getDate() + dayOffset);
      candidate.setHours(baseHours, baseMinutes, baseSeconds, baseMs);
      if (validDays.includes(candidate.getDay())) {
        starts.push(candidate);
      }
    }
  } else {
    for (let i = 0; i < weeks; i++) {
      starts.push(new Date(input.startTime.getTime() + i * 7 * 24 * 60 * 60_000));
    }
  }

  const total = starts.length;
  return starts.map((startTime, index) => ({
    startTime,
    endTime: new Date(startTime.getTime() + durationMs),
    index,
    total,
  }));
}

/**
 * Determina si una cancelación ocurre dentro de la ventana de penalización (por defecto 2 horas).
 */
export function isLateCancellation(
  classStartTime: Date,
  now: Date,
  cutoffHours = 2
): boolean {
  const diffMs = classStartTime.getTime() - now.getTime();
  return diffMs > 0 && diffMs < cutoffHours * 3_600_000;
}
