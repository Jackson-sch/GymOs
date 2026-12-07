"use client";

import React, { useState } from "react";
import { DataTable } from "@/components/shared/DataTable";
import { columns } from "./columns";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatTime } from "@/lib/formats";
import {
  User,
  Activity,
  Globe,
  Database,
  ArrowRight,
  Users,
  Zap,
} from "lucide-react";
import { PageHeader, StatCard, Section } from "@/components/app";

const renderDiff = (oldData: any, newData: any) => {
  if (!newData) {
    return (
      <p className="text-muted-foreground text-xs">
        Sin datos de cambio registrados.
      </p>
    );
  }

  if (!oldData || Object.keys(oldData).length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold text-success">Datos Iniciales</p>
        <pre className="bg-success-subtle border border-success/30 p-4 rounded-xl text-xs font-mono overflow-x-auto text-foreground">
          {JSON.stringify(newData, null, 2)}
        </pre>
      </div>
    );
  }

  const changes = Object.keys(newData).filter(
    (key) => JSON.stringify(oldData[key]) !== JSON.stringify(newData[key]),
  );

  return (
    <div className="space-y-5">
      {changes.length > 0 ? (
        changes.map((key) => (
          <div key={key} className="space-y-2">
            <p className="text-xs font-semibold text-primary font-mono">{key}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="bg-danger-subtle border border-danger/30 p-3.5 rounded-xl space-y-1.5">
                <Badge variant="destructive">Anterior</Badge>
                <pre className="text-xs font-mono text-foreground break-words whitespace-pre-wrap overflow-x-auto">
                  {JSON.stringify(oldData[key], null, 2)}
                </pre>
              </div>
              <div className="bg-success-subtle border border-success/30 p-3.5 rounded-xl space-y-1.5">
                <Badge variant="success">Nuevo</Badge>
                <pre className="text-xs font-mono text-foreground break-words whitespace-pre-wrap overflow-x-auto">
                  {JSON.stringify(newData[key], null, 2)}
                </pre>
              </div>
            </div>
          </div>
        ))
      ) : (
        <p className="text-muted-foreground text-xs">
          No se detectaron cambios estructurales.
        </p>
      )}
    </div>
  );
};

interface AuditStats {
  totalToday: number;
  activeAdmins: number;
  topEntity: string;
}

export function AuditLogClient({
  data,
  stats,
}: {
  data: any[];
  stats?: AuditStats;
}) {
  const [selectedLog, setSelectedLog] = useState<any>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Seguridad y Trazabilidad"
        title="Auditoría"
        description="Registro histórico de acciones administrativas y cambios de estado en el sistema."
        badge={
          <Badge variant="neutral" className="font-mono tabular-nums">
            {data.length} eventos
          </Badge>
        }
      />

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard label="Eventos Hoy" value={stats.totalToday} icon={Activity} />
          <StatCard label="Admins Activos" value={stats.activeAdmins} icon={Users} />
          <StatCard label="Entidad Más Activa" value={stats.topEntity} icon={Zap} />
        </div>
      )}

      <DataTable
        columns={columns}
        data={data}
        filterColumn="entity"
        placeholder="Filtrar por entidad (MEMBER, PAYMENT...)"
        onRowClick={(row) => setSelectedLog(row)}
      />

      <Sheet open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <SheetContent className="bg-popover border-l border-border w-[90vw]! sm:w-[85vw]! md:w-[75vw]! lg:w-[65vw]! xl:w-[55vw]! max-w-none! flex flex-col p-0 overflow-hidden z-50">
          {selectedLog && (
            <>
              <SheetHeader className="p-6 border-b border-border bg-surface shrink-0">
                <div className="flex justify-between items-start gap-4 mr-8">
                  <div className="space-y-1 text-left">
                    <div className="flex items-center gap-2 text-primary text-xs font-semibold">
                      <Activity className="size-4" />
                      <span>Detalle de Auditoría</span>
                    </div>
                    <SheetTitle className="text-xl font-semibold text-foreground">
                      {selectedLog.action} en {selectedLog.entity}
                    </SheetTitle>
                    <SheetDescription className="text-xs text-muted-foreground">
                      ID del Evento:{" "}
                      <span className="text-foreground font-mono">{selectedLog.id}</span>
                    </SheetDescription>
                  </div>
                  <Badge variant="default" className="mt-1 shrink-0">
                    {selectedLog.entity}
                  </Badge>
                </div>
              </SheetHeader>

              <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Metadata Column */}
                  <div className="space-y-5 lg:col-span-1">
                    <section className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                        <User className="size-3.5" /> Ejecutor
                      </h4>
                      <div className="bg-surface rounded-xl p-4 border border-border space-y-1">
                        <p className="text-sm font-medium text-foreground">
                          {selectedLog.user.name}
                        </p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {selectedLog.user.email}
                        </p>
                      </div>
                    </section>

                    <section className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                        <Globe className="size-3.5" /> Contexto Técnico
                      </h4>
                      <div className="bg-surface rounded-xl p-4 border border-border space-y-3">
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">Dirección IP</p>
                          <p className="text-xs font-mono text-foreground">
                            {selectedLog.ipAddress || "Internal/VPN"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">Timestamp</p>
                          <p className="text-xs font-mono tabular-nums text-foreground">
                            {formatDate(selectedLog.createdAt, "PPP")} a las{" "}
                            {formatTime(selectedLog.createdAt)}
                          </p>
                        </div>
                      </div>
                    </section>

                    <section className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                        <Database className="size-3.5" /> Referencia
                      </h4>
                      <div className="bg-surface rounded-xl p-4 border border-border">
                        <p className="text-xs text-muted-foreground mb-0.5">Entity ID</p>
                        <p className="text-xs font-mono break-all text-foreground">
                          {selectedLog.entityId}
                        </p>
                      </div>
                    </section>
                  </div>

                  {/* Diff Column */}
                  <div className="lg:col-span-2 space-y-2">
                    <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                      <ArrowRight className="size-3.5" /> Transformación de Datos
                    </h4>
                    <Section className="min-h-80">
                      {renderDiff(selectedLog.oldData, selectedLog.newData)}
                    </Section>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
