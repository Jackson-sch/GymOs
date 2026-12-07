"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { History, Calendar } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Section, EmptyState } from "@/components/app";

export function MemberActivityHistory({ attendances }: { attendances: any[] }) {
  return (
    <Section
      title="Historial de Asistencia"
      action={<History className="size-4 text-primary" />}
    >
      {attendances.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Sin asistencias registradas"
          description="Las entradas del socio al gimnasio aparecerán aquí."
        />
      ) : (
        <div className="space-y-2.5">
          {attendances.slice(0, 5).map((att: any) => (
            <div
              key={att.id}
              className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface hover:border-primary/40 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="size-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-mono tabular-nums font-semibold text-sm shrink-0">
                  {format(new Date(att.checkIn), "dd")}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground capitalize truncate">
                    {format(new Date(att.checkIn), "EEEE dd 'de' MMMM", { locale: es })}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-muted-foreground">
                    {format(new Date(att.checkIn), "HH:mm")}
                  </div>
                </div>
              </div>
              <Badge variant="neutral" className="shrink-0">
                Entrada
              </Badge>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}
