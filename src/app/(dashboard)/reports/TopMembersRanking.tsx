"use client";

import React from "react";
import { Crown, Trophy, Medal, Award, Star, Users } from "lucide-react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Section, EmptyState } from "@/components/app";
import { cn } from "@/lib/utils";

const getRankBadge = (index: number) => {
  switch (index) {
    case 0:
      return {
        icon: Crown,
        style: "bg-warning-subtle text-warning border-warning/30",
      };
    case 1:
      return {
        icon: Trophy,
        style: "bg-surface-2 text-foreground border-border",
      };
    case 2:
      return {
        icon: Medal,
        style: "bg-info-subtle text-info border-info/30",
      };
    default:
      return {
        icon: Award,
        style: "bg-surface text-muted-foreground border-border",
      };
  }
};

export function TopMembersRanking({ topMembers }: { topMembers: any[] }) {
  const members = topMembers.slice(0, 5);
  const maxVisits = Math.max(
    ...members.map((m) => m.visitCount || m.attendancesCount || 1),
    1,
  );

  return (
    <Section
      title="Miembros Elite"
      description="Ranking de lealtad (Top 5)"
      action={<Badge variant="warning">Constancia</Badge>}
      noPadding
      className="h-full flex flex-col"
    >
      {members.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={Users}
            title="Sin registros de asistencia"
            description="Los socios con mayor frecuencia aparecerán aquí."
          />
        </div>
      ) : (
        <div className="divide-y divide-border flex-1">
          {members.map((member: any, i: number) => {
            const rank = getRankBadge(i);
            const RankIcon = rank.icon;
            const visitCount = member.visitCount || member.attendancesCount || 0;
            const progressPercent = Math.round((visitCount / maxVisits) * 100);

            return (
              <div
                key={member.id || member.dni || member.fullName}
                className="p-4 hover:bg-surface/80 transition-colors flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className={cn(
                      "size-8 rounded-lg border flex items-center justify-center shrink-0",
                      rank.style,
                    )}
                  >
                    <RankIcon className="size-4" />
                  </div>

                  <div className="size-10 rounded-lg bg-surface border border-border flex items-center justify-center overflow-hidden relative shrink-0">
                    {member.photo ? (
                      <Image
                        src={member.photo}
                        alt={member.fullName}
                        fill
                        className="object-cover"
                        sizes="40px"
                      />
                    ) : (
                      <span className="text-xs font-semibold text-muted-foreground">
                        {member.fullName?.[0] || "M"}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-medium text-foreground truncate">
                        {member.fullName}
                      </p>
                      {i === 0 && (
                        <Star className="size-3.5 text-warning fill-warning shrink-0" />
                      )}
                    </div>

                    <div className="w-full bg-surface-2 border border-border h-1.5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-lg font-mono tabular-nums font-semibold text-primary leading-none">
                    {visitCount}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Visitas</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="px-5 py-3 bg-surface border-t border-border text-center">
        <p className="text-xs text-muted-foreground">
          Calculado en base al historial de accesos
        </p>
      </div>
    </Section>
  );
}
