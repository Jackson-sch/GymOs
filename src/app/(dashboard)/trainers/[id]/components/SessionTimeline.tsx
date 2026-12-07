"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Clock, Activity, Calendar, MapPin, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Section, EmptyState, StatusBadge } from "@/components/app";

interface SessionTimelineProps {
  classes: any[];
  mounted: boolean;
  onSelectClass: (id: string) => void;
}

export function SessionTimeline({ classes, mounted, onSelectClass }: SessionTimelineProps) {
  return (
    <div className="lg:col-span-8">
      <Section
        title="Sesiones & Clases Programadas"
        action={<Badge variant="info">Monitoreo en Vivo</Badge>}
      >
        {!mounted ? (
          <div className="flex items-center justify-center py-12">
            <Activity className="size-7 text-primary animate-spin" />
          </div>
        ) : (classes || []).length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="Sin sesiones programadas"
            description="Este entrenador no posee clases grupales en la agenda actual."
          />
        ) : (
          <div className="grid gap-2.5">
            {(classes || []).slice(0, 10).map((classItem: any) => {
              const statusLabel =
                classItem.status === "COMPLETED"
                  ? "Dictada"
                  : classItem.status === "IN_PROGRESS"
                    ? "En Curso"
                    : "Programada";

              return (
                <div
                  key={classItem.id}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.currentTarget.click();
                    }
                  }}
                  onClick={() => onSelectClass(classItem.id)}
                  className="group flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface hover:border-primary/40 hover:bg-surface-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex flex-col items-center min-w-12 border-r border-border pr-3.5 shrink-0">
                      <span className="text-xs font-medium text-primary uppercase">
                        {format(new Date(classItem.startTime), "MMM", { locale: es })}
                      </span>
                      <span className="text-lg font-mono tabular-nums font-semibold text-foreground">
                        {format(new Date(classItem.startTime), "dd")}
                      </span>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                        {classItem.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground font-mono tabular-nums">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3.5 text-primary" />
                          {format(new Date(classItem.startTime), "HH:mm")}
                        </span>
                        {classItem.location && (
                          <span className="flex items-center gap-1 font-sans">
                            <MapPin className="size-3.5 text-primary" /> {classItem.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <StatusBadge
                      status={classItem.status || "SCHEDULED"}
                      label={statusLabel}
                    />
                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}
