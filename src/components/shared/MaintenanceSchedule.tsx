"use client";

import React from "react";
import { format, isBefore, addDays } from "date-fns";
import { es } from "date-fns/locale";
import { 
  Wrench, 
  AlertCircle, 
  CheckCircle2, 
  Calendar,
  ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { updateEquipmentAction } from "@/lib/actions/inventory-actions";
import { toast } from "sonner";

export function MaintenanceSchedule({ data }: { data: any[] }) {
  const [loading, setLoading] = React.useState<string | null>(null);
  const now = React.useMemo(() => new Date(), []);

  const sortedData = React.useMemo(() => {
    return [...data].sort((a, b) => {
      if (!a.nextMaintenance) return 1;
      if (!b.nextMaintenance) return -1;
      return new Date(a.nextMaintenance).getTime() - new Date(b.nextMaintenance).getTime();
    });
  }, [data]);

  const handleMarkAsMaintained = async (item: any) => {
    setLoading(item.id);
    const today = new Date();
    const nextDate = addDays(today, 90); // Default 3 months interval

    const result = await updateEquipmentAction(item.id, {
      ...item,
      lastMaintenance: today.toISOString(),
      nextMaintenance: nextDate.toISOString(),
      status: "OPERATIONAL"
    });

    if (result.success) {
      toast.success(`${item.name} marcado como mantenido.`);
    } else {
      toast.error(result.error);
    }
    setLoading(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 max-h-[60vh] overflow-y-auto pr-1">
        {sortedData.length === 0 ? (
          <div className="text-center py-10 bg-surface rounded-xl border border-dashed border-border">
            <Calendar className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-xs text-muted-foreground">No hay equipos registrados para mantenimiento.</p>
          </div>
        ) : (
          sortedData.map((item) => {
            const nextDate = item.nextMaintenance ? new Date(item.nextMaintenance) : null;
            const isOverdue = nextDate && isBefore(nextDate, now);
            const daysLeft = nextDate ? Math.ceil((nextDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;

            return (
              <div
                key={item.id}
                className={cn(
                  "bg-card p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors",
                  isOverdue ? "bg-danger-subtle/30 border-danger/30" : "border-border hover:bg-surface"
                )}
              >
                <div className="flex items-center gap-3.5">
                  <div className={cn(
                    "w-11 h-11 rounded-lg flex items-center justify-center border shrink-0",
                    isOverdue ? "bg-danger-subtle border-danger/30 text-danger" : "bg-surface-2 border-border text-muted-foreground"
                  )}>
                    {isOverdue ? <AlertCircle className="w-5 h-5" /> : <Wrench className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-foreground">{item.name}</h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <span className="font-mono">{item.serialNumber || "S/N"}</span>
                      <ChevronRight className="w-3 h-3 opacity-40" />
                      {item.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-muted-foreground font-medium">Próximo</p>
                    <p className={cn(
                      "text-xs font-semibold",
                      isOverdue ? "text-danger" : "text-foreground"
                    )}>
                      {nextDate ? format(nextDate, "d 'de' MMMM", { locale: es }) : "No programado"}
                    </p>
                    {daysLeft !== null && (
                      <p className={cn(
                        "text-xs mt-0.5 font-mono",
                        isOverdue ? "text-danger font-semibold" : "text-muted-foreground"
                      )}>
                        {isOverdue ? `Vencido hace ${Math.abs(daysLeft)} días` : `En ${daysLeft} días`}
                      </p>
                    )}
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={loading === item.id}
                    onClick={() => handleMarkAsMaintained(item)}
                    className="h-9 px-3.5 rounded-lg bg-surface hover:bg-success-subtle hover:text-success hover:border-success/30 border-border transition-colors"
                  >
                    {loading === item.id ? (
                      <div className="w-4 h-4 border-2 border-success border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 mr-1.5" />
                        <span className="text-xs font-medium">Completado</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
