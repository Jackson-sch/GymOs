"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ColumnDef } from "@tanstack/react-table";
import {
  Crown,
  Edit2,
  ExternalLink,
  Mail,
  MoreHorizontal,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/app";
import { capitalizeProperName } from "@/lib/formats";
import { type MemberStatus } from "@prisma/client";

interface ColumnsProps {
  onEdit: (member: any) => void;
  onDelete: (id: string) => void;
  onRenew: (member: any) => void;
  onStatusChange: (id: string, status: MemberStatus) => void;
}

export const getColumns = ({
  onEdit,
  onDelete,
  onRenew,
  onStatusChange,
}: ColumnsProps): ColumnDef<any>[] => [
  {
    accessorKey: "fullName",
    header: "Socio / Documento",
    filterFn: (row, _id, value) => {
      const search = value.toLowerCase();
      const name = (row.original.fullName || "").toLowerCase();
      const dni = (row.original.dni || "").toLowerCase();
      const email = (row.original.email || "").toLowerCase();
      return name.includes(search) || dni.includes(search) || email.includes(search);
    },
    cell: ({ row }) => {
      const membership = row.original.memberships?.[0];
      const planName = membership?.plan?.name || "";
      const isVip = /vip|premium/i.test(planName);
      const displayName = capitalizeProperName(row.original.fullName || "");

      const initials = (displayName || "SO")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((n: string) => n[0])
        .join("")
        .toUpperCase();

      return (
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="size-10 rounded-lg bg-surface-2 border border-border flex items-center justify-center overflow-hidden relative">
              {row.original.photo ? (
                <Image
                  src={row.original.photo}
                  alt={displayName}
                  fill
                  className="object-cover"
                  style={{ objectPosition: `50% ${row.original.photoPosition ?? 50}%` }}
                  sizes="40px"
                />
              ) : (
                <span className="text-xs font-semibold text-primary">
                  {initials}
                </span>
              )}
            </div>
            {isVip && (
              <div
                title="Plan VIP"
                className="absolute -top-1 -right-1 bg-warning text-warning-foreground rounded-full p-0.5 border border-background"
              >
                <Crown className="size-2.5" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <Link
              href={`/members/${row.original.id}`}
              className="text-sm font-medium text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5 group"
            >
              <span className="truncate">{displayName}</span>
              <ExternalLink className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </Link>
            <p className="text-xs font-mono text-muted-foreground tabular-nums">
              DNI: {row.original.dni || "N/A"}
            </p>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Estado",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "email",
    header: "Contacto",
    cell: ({ row }) => (
      <div className="space-y-0.5">
        {row.original.email && (
          <div className="flex items-center gap-1.5 text-xs text-foreground">
            <Mail className="size-3.5 text-muted-foreground shrink-0" />
            <span className="truncate max-w-48">{row.original.email}</span>
          </div>
        )}
        {row.original.phone && (
          <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground tabular-nums">
            <Smartphone className="size-3.5 text-muted-foreground shrink-0" />
            <span>{row.original.phone}</span>
          </div>
        )}
      </div>
    ),
  },
  {
    id: "membership",
    header: "Membresía",
    cell: ({ row }) => {
      const membership = row.original.memberships?.[0];
      if (!membership) {
        return (
          <span className="text-xs text-muted-foreground">Sin plan activo</span>
        );
      }

      const planName = membership.plan?.name || "Plan activo";
      const isVip = /vip|premium/i.test(planName);

      return (
        <Badge variant={isVip ? "warning" : "info"}>
          <ShieldCheck className="size-3" /> {planName}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Acciones de socio"
            className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="bg-popover border border-border rounded-lg">
          <DropdownMenuItem className="gap-2 text-xs cursor-pointer" asChild>
            <Link href={`/members/${row.original.id}`}>
              <User className="size-3.5 text-muted-foreground" /> Ver perfil
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            className="gap-2 text-xs cursor-pointer"
            onClick={() => onEdit(row.original)}
          >
            <Edit2 className="size-3.5 text-muted-foreground" /> Editar socio
          </DropdownMenuItem>

          <DropdownMenuItem
            className="gap-2 text-xs text-success cursor-pointer"
            onClick={() => onRenew(row.original)}
          >
            <RefreshCw className="size-3.5" /> Renovar membresía
          </DropdownMenuItem>

          {row.original.status !== "ACTIVE" ? (
            <DropdownMenuItem
              className="gap-2 text-xs text-success cursor-pointer"
              onClick={() => onStatusChange(row.original.id, "ACTIVE")}
            >
              <ShieldCheck className="size-3.5" /> Reactivar socio
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className="gap-2 text-xs text-warning cursor-pointer"
              onClick={() => onStatusChange(row.original.id, "INACTIVE")}
            >
              <ShieldCheck className="size-3.5" /> Suspender socio
            </DropdownMenuItem>
          )}

          <DropdownMenuItem
            className="gap-2 text-xs text-danger cursor-pointer"
            onClick={() => onDelete(row.original.id)}
          >
            <Trash2 className="size-3.5" /> Eliminar socio
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
];
