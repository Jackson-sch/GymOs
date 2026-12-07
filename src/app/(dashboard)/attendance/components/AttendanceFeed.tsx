"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserCheck, QrCode, ArrowRight } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { EmptyState } from "@/components/app";

export default function AttendanceFeed({
  history,
  mounted,
}: {
  history: any[];
  mounted: boolean;
}) {
  if (!history || history.length === 0) {
    return (
      <EmptyState
        icon={UserCheck}
        title="Sin ingresos registrados"
        description="Escanea un código QR o realiza un check-in manual para iniciar el registro de marcaciones."
      />
    );
  }

  return (
    <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1 custom-scrollbar">
      {history.map((entry: any) => {
        const isQr = (entry.method || "").toUpperCase() === "QR";
        const memberName = entry.member?.fullName || "Socio Registrado";
        const planName = entry.member?.memberships?.[0]?.plan?.name || "Membresía Activa";
        const initials = memberName.substring(0, 2).toUpperCase();

        return (
          <div
            key={entry.id}
            className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-surface hover:bg-surface-2 hover:border-primary/40 transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="size-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-semibold text-xs shrink-0">
                {isQr ? <QrCode className="size-4 text-primary" /> : initials}
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {memberName}
                  </p>
                  <Badge variant="success" className="text-xs font-medium">
                    {planName}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    {isQr ? (
                      <>
                        <QrCode className="size-3.5" />
                        <span>Acceso QR</span>
                      </>
                    ) : (
                      <>
                        <UserCheck className="size-3.5" />
                        <span>Check-in Manual</span>
                      </>
                    )}
                  </span>
                  <span aria-hidden="true">&bull;</span>
                  <span>
                    {mounted
                      ? formatDistanceToNow(new Date(entry.checkIn), {
                          locale: es,
                          addSuffix: true,
                        })
                      : "..."}
                  </span>
                  <span aria-hidden="true">&bull;</span>
                  <span className="text-foreground font-medium">
                    {mounted ? format(new Date(entry.checkIn), "HH:mm:ss") : "--:--"}
                  </span>
                </div>
              </div>
            </div>

            {entry.member?.id && (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-8 text-xs font-medium text-primary shrink-0"
              >
                <Link href={`/members/${entry.member.id}`}>
                  Expediente <ArrowRight className="size-3.5 ml-1" />
                </Link>
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
