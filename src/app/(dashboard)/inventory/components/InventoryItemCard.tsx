"use client";

import React from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dumbbell, MoreVertical, Edit, Wrench, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/formats";
import { StatusBadge } from "@/components/app";

interface InventoryItemCardProps {
  item: any;
  status?: { label: string; color: string; bg: string };
  isOverdue: boolean;
  onEdit: (item: any) => void;
  onService: (item: any) => void;
  onDelete: (id: string) => void;
}

export function InventoryItemCard({
  item,
  isOverdue,
  onEdit,
  onService,
  onDelete,
}: InventoryItemCardProps) {
  return (
    <Card className="bg-card border-border overflow-hidden hover:border-primary/40 transition-colors group relative p-0 gap-0 rounded-xl shadow-xs">
      <div className="h-52 relative overflow-hidden bg-surface border-b border-border">
        {item.photo ? (
          <Image
            src={item.photo}
            alt={item.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
            <Dumbbell className="size-16" />
          </div>
        )}

        <div className="absolute top-3 left-3">
          <StatusBadge status={item.status} />
        </div>

        <div className="absolute top-3 right-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className="size-8 rounded-lg bg-card/90 border border-border text-foreground hover:bg-surface-2"
                aria-label="Acciones del equipo"
              >
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-48 bg-popover border-border rounded-xl p-1"
            >
              <DropdownMenuItem
                onClick={() => onEdit(item)}
                className="text-xs font-medium py-2 rounded-lg cursor-pointer"
              >
                <Edit className="size-3.5 mr-2" /> Editar Equipo
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onService(item)}
                className="text-xs font-medium py-2 rounded-lg text-success focus:text-success cursor-pointer"
              >
                <Wrench className="size-3.5 mr-2" /> Registrar Servicio
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onDelete(item.id)}
                className="text-xs font-medium py-2 rounded-lg text-danger focus:text-danger cursor-pointer"
              >
                <Trash2 className="size-3.5 mr-2" /> Eliminar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <CardContent className="p-5 space-y-4">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-primary truncate">{item.category}</p>
            <h3 className="text-base font-semibold text-foreground mt-0.5 group-hover:text-primary transition-colors truncate">
              {item.name}
            </h3>
          </div>
          {isOverdue && (
            <Badge variant="destructive" className="shrink-0">
              Vencido
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 bg-surface p-3 rounded-xl border border-border text-xs">
          <div>
            <p className="text-xs text-muted-foreground">Último Mant.</p>
            <p className="font-mono tabular-nums font-medium text-foreground mt-0.5">
              {item.lastMaintenance ? formatDate(item.lastMaintenance) : "Pendiente"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Próximo Mant.</p>
            <p
              className={cn(
                "font-mono tabular-nums font-medium mt-0.5",
                isOverdue ? "text-danger" : "text-foreground",
              )}
            >
              {item.nextMaintenance ? formatDate(item.nextMaintenance) : "No programado"}
            </p>
          </div>
        </div>

        <div className="pt-1 flex justify-between items-center text-xs border-t border-border">
          <div className="flex flex-col pt-2">
            <span className="text-xs text-muted-foreground">N° de Serie</span>
            <span className="font-mono text-xs text-foreground">
              {item.serialNumber || "N/A"}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onService(item)}
            className="mt-2 h-8 text-xs font-medium gap-1.5"
          >
            <Wrench className="size-3.5 text-primary" /> Mantenimiento
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
