"use client";

import React from "react";
import { RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/formats";
import { Section } from "@/components/app";

interface AuditTabProps {
  auditLogs: any[];
  loadingLogs: boolean;
  currentPage: number;
  totalPages: number;
  onRefresh: () => void;
  setCurrentPage: (page: any) => void;
}

export function AuditTab({
  auditLogs,
  loadingLogs,
  currentPage,
  totalPages,
  onRefresh,
  setCurrentPage,
}: AuditTabProps) {
  return (
    <Section
      title="Registro de Auditoría"
      description="Historial de acciones administrativas críticas"
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={loadingLogs}
          className="gap-1.5"
        >
          <RefreshCw className={cn("size-3.5", loadingLogs && "animate-spin")} />
          Actualizar
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="border border-border rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface border-b border-border">
              <tr>
                <th className="px-4 py-3 font-medium text-muted-foreground">Fecha</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Usuario</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Acción</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Entidad</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loadingLogs ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-4 py-3.5 bg-surface h-11" />
                  </tr>
                ))
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                    No hay registros de auditoría disponibles
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface/80 transition-colors">
                    <td className="px-4 py-3 text-muted-foreground font-mono tabular-nums whitespace-nowrap">
                      {formatDate(new Date(log.createdAt), "dd MMM, HH:mm")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">{log.user.name}</span>
                        <span className="text-xs text-muted-foreground">{log.user.role}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          log.action === "DELETE"
                            ? "destructive"
                            : log.action === "CREATE"
                              ? "success"
                              : "neutral"
                        }
                      >
                        {log.action}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">{log.entity}</span>
                        <span className="text-xs text-muted-foreground font-mono">
                          {log.entityId}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground font-mono">
                      {log.ipAddress || "Internal"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-3 border-t border-border">
            <p className="text-xs text-muted-foreground font-mono tabular-nums">
              Página <span className="text-foreground font-medium">{currentPage}</span> de{" "}
              <span className="text-foreground font-medium">{totalPages}</span>
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1 || loadingLogs}
                onClick={() => setCurrentPage((prev: any) => Math.max(1, prev - 1))}
              >
                <ChevronLeft className="size-4 mr-1" />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages || loadingLogs}
                onClick={() => setCurrentPage((prev: any) => Math.min(totalPages, prev + 1))}
              >
                Siguiente
                <ChevronRight className="size-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
