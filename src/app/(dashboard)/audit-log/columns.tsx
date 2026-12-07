"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { User as UserIcon } from "lucide-react";
import { formatDate, formatTime } from "@/lib/formats";

export const columns: ColumnDef<any>[] = [
  {
    accessorKey: "createdAt",
    header: "FECHA",
    cell: ({ row }) => (
      <div className="flex flex-col font-mono tabular-nums">
        <span className="font-medium text-xs text-foreground">
          {formatDate(row.original.createdAt, "dd 'de' MMMM yyyy")}
        </span>
        <span className="text-xs text-muted-foreground">
          {formatTime(row.original.createdAt)}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "user.name",
    header: "ADMINISTRADOR",
    cell: ({ row }) => (
      <div className="flex items-center gap-2.5">
        <div className="size-8 rounded-full bg-surface border border-border flex items-center justify-center shrink-0">
          <UserIcon className="size-4 text-muted-foreground" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-medium text-xs text-foreground truncate">
            {row.original.user.name}
          </span>
          <span className="text-xs text-muted-foreground truncate">
            {row.original.user.email}
          </span>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "action",
    header: "ACCIÓN",
    cell: ({ row }) => <Badge variant="neutral">{row.original.action}</Badge>,
  },
  {
    accessorKey: "entity",
    header: "ENTIDAD",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <div className="size-2 rounded-full bg-primary shrink-0" />
        <span className="text-xs font-medium uppercase tracking-tight text-foreground">
          {row.original.entity}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "ipAddress",
    header: "ORIGEN",
    cell: ({ row }) => (
      <span className="text-xs font-mono text-muted-foreground">
        {row.original.ipAddress || "Internal"}
      </span>
    ),
  },
];
