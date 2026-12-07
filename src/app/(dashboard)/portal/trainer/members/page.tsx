import React from "react";
import { getTrainerPortalDataAction } from "@/lib/actions/routine-actions";
import { verifySession } from "@/lib/security";
import { Users, Search, ChevronRight, Dumbbell, MessageSquare } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { PageHeader, Section, EmptyState } from "@/components/app";

export default async function TrainerMembersPage() {
  await verifySession(["TRAINER", "ADMIN", "SUPER_ADMIN"]);
  const res = await getTrainerPortalDataAction();

  if (!res.success || !res.data || !('assignedMembers' in res.data)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <h2 className="text-lg font-semibold text-muted-foreground">{res.error || "Datos no encontrados"}</h2>
      </div>
    );
  }

  const assignedMembers = (res.data as any).assignedMembers || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mis Alumnos"
        description="Gestiona las rutinas y el progreso de tus alumnos asignados."
      />

      {assignedMembers.length === 0 ? (
        <Section>
          <EmptyState
            icon={Users}
            title="No tienes alumnos asignados actualmente"
            description="Cuando se te asignen socios para seguimiento aparecerán en este listado."
          />
        </Section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {assignedMembers.map((member: any) => (
            <div key={member.id} className="bg-card p-5 rounded-xl border border-border hover:border-primary/40 transition-colors">
              <div className="flex items-start gap-4 mb-5">
                <Avatar className="size-14 border border-border">
                  <AvatarImage src={member.photo || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary text-base font-semibold">
                    {member.fullName.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base truncate text-foreground">{member.fullName}</h3>
                  <p className="text-xs text-muted-foreground font-mono truncate">
                    {member.memberships[0]?.plan?.name || "Sin Membresía"}
                  </p>
                  <Badge variant="outline" className="mt-2 text-xs border-success/30 text-success bg-success-subtle">
                    Activo
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link href={`/portal/trainer/members/${member.id}`} className="w-full">
                  <Button variant="outline" size="sm" className="w-full text-xs font-medium">
                    <Dumbbell className="size-3.5 mr-1.5" /> Rutinas
                  </Button>
                </Link>
                <Button variant="outline" size="sm" className="w-full text-xs font-medium">
                  <MessageSquare className="size-3.5 mr-1.5" /> Contactar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
