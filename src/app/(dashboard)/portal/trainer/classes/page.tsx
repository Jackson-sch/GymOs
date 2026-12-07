import React from "react";
import { getTrainerPortalDataAction } from "@/lib/actions/routine-actions";
import { verifySession } from "@/lib/security";
import { Calendar, Clock, MapPin, ChevronRight, Users } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader, Section, EmptyState } from "@/components/app";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default async function TrainerClassesPage() {
  await verifySession(["TRAINER", "ADMIN", "SUPER_ADMIN"]);
  const res = await getTrainerPortalDataAction();

  if (!res.success || !res.data || !('upcomingClasses' in res.data)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <h2 className="text-lg font-semibold text-muted-foreground">{res.error || "Datos no encontrados"}</h2>
      </div>
    );
  }

  const upcomingClasses = (res.data as any).upcomingClasses || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestión de Clases"
        description="Consulta tu horario y gestiona la asistencia de tus clases próximas."
      />

      {upcomingClasses.length === 0 ? (
        <Section>
          <EmptyState
            icon={Calendar}
            title="No tienes clases próximas asignadas"
            description="Cuando te asignen clases aparecerán listadas en esta vista."
          />
        </Section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {upcomingClasses.map((cls: any) => (
            <div key={cls.id} className="bg-card rounded-xl overflow-hidden border border-border hover:border-primary/40 transition-colors flex flex-col">
              <div className="p-5 space-y-4 flex-1">
                <div className="flex justify-between items-start gap-3">
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-foreground">{cls.name}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="size-3.5 text-primary" />
                      {cls.location || "Sala Principal"}
                    </div>
                  </div>
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/25 font-mono text-xs">
                    {cls.bookings.length} / {cls.maxCapacity}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-4 py-3 border-y border-border text-xs text-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="size-4 text-primary" />
                    <span className="capitalize">{format(new Date(cls.startTime), "EEEE d 'de' MMMM", { locale: es })}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <Clock className="size-4 text-primary" />
                    <span>
                      {format(new Date(cls.startTime), "HH:mm")} - {format(new Date(cls.endTime), "HH:mm")}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-surface border-t border-border flex justify-between items-center">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Users className="size-3.5" />
                  {cls.bookings.length} Reservas confirmadas
                </div>
                <Link href={`/portal/trainer/classes/${cls.id}/attendance`}>
                  <Button size="sm" variant="outline" className="text-xs font-medium gap-1">
                    Pasar Lista <ChevronRight className="size-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
