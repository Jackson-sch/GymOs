"use client";

import React from "react";
import { 
  Users, 
  Calendar, 
  Clock, 
  ChevronRight,
  Sparkles,
  Dumbbell,
  Search,
  MessageSquare,
  CheckCircle2
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader, StatCard, Section, EmptyState } from "@/components/app";

export function TrainerPortalClient({ data }: { data: any }) {
  const { trainer, upcomingClasses, assignedMembers } = data;
  const [searchTerm, setSearchTerm] = React.useState("");

  const filteredMembers = assignedMembers.filter((m: any) => 
    m.fullName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={`Hola, ${trainer.fullName.split(" ")[0]}`}
        description="Gestiona tus clases y realiza el seguimiento de tus alumnos asignados."
        badge="Panel de Control"
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Alumnos Activos"
          value={data.stats.activeMembersCount}
          icon={Users}
        />
        <StatCard
          label="Comisiones Proyectadas"
          value={`$${data.stats.projectedCommissions.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`}
          deltaTone="success"
          icon={CheckCircle2}
        />
        <StatCard
          label="Clases Hoy"
          value={upcomingClasses.length}
          icon={Calendar}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Próximas Clases */}
        <div className="lg:col-span-5">
          <Section
            title="Tus Clases"
            action={
              <Link href="/portal/trainer/classes" className="text-xs font-semibold text-primary hover:underline">
                Ver todas
              </Link>
            }
          >
            <div className="space-y-3">
              {upcomingClasses.length > 0 ? (
                upcomingClasses.map((cls: any) => (
                  <div key={cls.id} className="bg-surface p-4 rounded-xl border border-border hover:border-primary/40 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/25 text-primary shrink-0">
                          <Calendar className="size-4" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm text-foreground">{cls.name}</h3>
                          <p className="text-xs text-muted-foreground">{cls.location || "Sala Principal"}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs bg-success-subtle border-success/30 text-success font-medium">
                        {cls.bookings.length} Reservas
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-border">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                        <Clock className="size-3.5" />
                        {format(new Date(cls.startTime), "HH:mm")} - {format(new Date(cls.endTime), "HH:mm")}
                      </div>
                      <Link href={`/portal/trainer/classes/${cls.id}/attendance`}>
                        <Button size="sm" variant="ghost" className="h-8 rounded-lg hover:bg-primary/10 hover:text-primary text-xs font-medium">
                          Pasar Lista <ChevronRight className="size-3.5 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  icon={Calendar}
                  title="Sin clases próximas"
                  description="No tienes clases próximas asignadas."
                />
              )}
            </div>
          </Section>
        </div>

        {/* Mis Alumnos */}
        <div className="lg:col-span-7">
          <Section
            title="Mis Alumnos"
            action={
              <div className="relative w-full sm:w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar alumno..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 h-9 bg-background border-border rounded-lg text-xs"
                />
              </div>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredMembers.map((member: any) => (
                <div key={member.id} className="bg-surface p-4 rounded-xl border border-border hover:border-primary/40 transition-colors">
                  <div className="flex items-start gap-3 mb-3">
                    <Avatar className="size-11 border border-border">
                      <AvatarImage src={member.photo || ""} />
                      <AvatarFallback className="bg-primary/10 text-primary font-semibold uppercase text-xs">
                        {member.fullName.substring(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate text-foreground">{member.fullName}</h3>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {member.memberships[0]?.plan?.name || "Sin Plan Activo"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    <Badge variant="outline" className="text-xs border-border text-muted-foreground font-normal">
                      <CheckCircle2 className="size-3 mr-1 text-success" /> Rutina OK
                    </Badge>
                    <Badge variant="outline" className="text-xs border-border text-muted-foreground font-normal">
                      Faltan Medidas
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs font-medium">
                      <MessageSquare className="size-3 mr-1.5" /> Mensaje
                    </Button>
                    <Link href={`/portal/trainer/members/${member.id}`} className="w-full">
                      <Button size="sm" variant="secondary" className="w-full h-8 rounded-lg text-xs font-medium text-primary">
                        <Dumbbell className="size-3 mr-1.5" /> Rutina
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}

              {filteredMembers.length === 0 && (
                <div className="col-span-full">
                  <EmptyState
                    icon={Users}
                    title="No se encontraron alumnos"
                    description="Intenta con otro nombre."
                  />
                </div>
              )}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
