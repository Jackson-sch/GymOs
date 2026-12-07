"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  ChevronRight,
  CreditCard,
  Settings,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { EmptyState, LivePulse, Section } from "@/components/app";
import { cn } from "@/lib/utils";

const getActionIcon = (type: string) => {
  switch (type) {
    case "ATTENDANCE":
      return UserCheck;
    case "MEMBER_CREATE":
      return UserPlus;
    case "PAYMENT":
      return CreditCard;
    case "SYSTEM_UPDATE":
      return Settings;
    default:
      return ShieldCheck;
  }
};

interface RecentActivityCardProps {
  activityData: any[];
}

export function RecentActivityCard({ activityData }: RecentActivityCardProps) {
  return (
    <Section
      title="Actividad reciente"
      description="Últimos eventos de asistencia y auditoría"
      icon={Activity}
      className="xl:col-span-5 flex flex-col min-w-0"
      action={
        <div className="flex items-center gap-2.5">
          <LivePulse tone="primary" />
          <Button asChild variant="outline" size="sm" className="h-8 rounded-lg text-xs">
            <Link href="/audit-log" className="inline-flex items-center gap-1">
              Ver todo
              <ChevronRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1 custom-scrollbar">
        {activityData.length > 0 ? (
          activityData.map((item: any) => {
            const Icon = getActionIcon(item.type);
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 p-2.5 rounded-xl border border-border bg-surface-2/60 hover:bg-surface-2 hover:border-border-strong transition-colors"
              >
                <div
                  className={cn(
                    "size-8 rounded-lg flex items-center justify-center shrink-0 border",
                    item.status === "emerald"
                      ? "bg-success-subtle text-success border-success/20"
                      : item.status === "primary"
                        ? "bg-primary/10 text-primary border-primary/20"
                        : "bg-info-subtle text-info border-info/20"
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate capitalize">
                    {item.action.toLowerCase()}:{" "}
                    <span className="text-muted-foreground font-normal">
                      {item.user}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground" suppressHydrationWarning>
                    Hace{" "}
                    {formatDistanceToNow(new Date(item.date), {
                      locale: es,
                      addSuffix: false,
                    })}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <EmptyState
            icon={Activity}
            title="Sin actividad reciente"
            description="Los próximos check-ins y movimientos aparecerán aquí."
          />
        )}
      </div>
    </Section>
  );
}
