"use client";

import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dumbbell, ExternalLink, ClipboardList } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/app";

export function TrainerRoutinesTab({ trainer }: { trainer: any }) {
  const routines = trainer.routines || [];

  if (routines.length === 0) {
    return (
      <EmptyState
        icon={Dumbbell}
        title="Sin Rutinas Asignadas"
        description="Este entrenador aún no ha sido asignado como responsable de rutinas para socios del gimnasio."
        action={
          <Button asChild size="sm">
            <Link href="/routines">Asignar Rutina a un Socio</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-card p-5 rounded-xl border border-border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Planes Prescritos por {trainer.fullName}
          </h3>
          <p className="text-xs text-muted-foreground">
            Rutinas activas y socios en seguimiento técnico
          </p>
        </div>
        <Badge variant="neutral" className="font-mono tabular-nums self-start sm:self-auto">
          {routines.length} Planes Asignados
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {routines.map((r: any) => (
          <Card
            key={r.id}
            className="bg-card border-border rounded-xl overflow-hidden hover:border-primary/40 transition-colors group shadow-xs py-0 gap-0"
          >
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <Badge variant="info">Plan Activo</Badge>
                  <h4 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors truncate">
                    {r.name}
                  </h4>
                </div>
                <div className="size-9 rounded-lg bg-surface border border-border flex items-center justify-center text-primary shrink-0">
                  <ClipboardList className="size-4" />
                </div>
              </div>

              <div className="p-3 bg-surface rounded-xl border border-border space-y-1 text-xs">
                <p className="text-xs text-muted-foreground">Socio Asignado</p>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-foreground truncate">
                    {r.member?.fullName || "Socio Registrado"}
                  </p>
                  {r.member?.id && (
                    <Link
                      href={`/members/${r.member.id}`}
                      className="text-xs font-medium text-primary hover:underline flex items-center gap-1 shrink-0"
                    >
                      Perfil <ExternalLink className="size-3" />
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border">
                <span className="font-mono tabular-nums pt-2">
                  {r.createdAt
                    ? format(new Date(r.createdAt), "dd MMM yyyy", { locale: es })
                    : "N/A"}
                </span>
                <Badge variant="neutral" className="mt-2 font-mono tabular-nums">
                  {r.exercises?.length || 0} Ejercicios
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
