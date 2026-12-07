"use client";

import React from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { User, MoreHorizontal, Edit2, Trash2, ShieldCheck, ShieldAlert } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import Image from "next/image";
import {
  enableTrainerPortalAccessAction,
  disableTrainerPortalAccessAction,
} from "@/lib/actions/trainers-actions";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StatusBadge } from "@/components/app";
import { formatCurrency } from "@/lib/formats";

interface ColumnsProps {
  onEdit: (trainer: any) => void;
  onDelete: (id: string) => void;
}

interface ActionCellProps {
  row: any;
  onEdit: (trainer: any) => void;
  onDelete: (id: string) => void;
}

const ActionCell = ({ row, onEdit, onDelete }: ActionCellProps) => {
  const [isDisableOpen, setIsDisableOpen] = React.useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);

  const handleDisable = async () => {
    setIsLoading(true);
    const res = await disableTrainerPortalAccessAction(row.original.id);
    setIsLoading(false);
    setIsDisableOpen(false);
    if (res.success) {
      toast.success(res.message);
    } else {
      toast.error(res.error);
    }
  };

  const handleDelete = () => {
    onDelete(row.original.id);
    setIsDeleteOpen(false);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-8" aria-label="Acciones">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="bg-popover border-border rounded-xl">
          <DropdownMenuItem
            onClick={() => onEdit(row.original)}
            className="gap-2 text-xs font-medium cursor-pointer"
          >
            <Edit2 className="size-3.5" />
            Editar
          </DropdownMenuItem>
          {row.original.hasPortalAccess ? (
            <DropdownMenuItem
              onClick={() => setIsDisableOpen(true)}
              className="gap-2 text-xs font-medium text-warning focus:text-warning cursor-pointer"
            >
              <ShieldAlert className="size-3.5" />
              Deshabilitar Portal
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              onClick={async () => {
                const res = await enableTrainerPortalAccessAction(row.original.id);
                if (res.success) {
                  if (res.tempPassword) {
                    toast.success(res.message, {
                      description: `Contraseña temporal: ${res.tempPassword}`,
                      duration: 15000,
                      action: {
                        label: "Copiar",
                        onClick: () => navigator.clipboard.writeText(res.tempPassword!),
                      },
                    });
                  } else {
                    toast.success(res.message);
                  }
                } else {
                  toast.error(res.error);
                }
              }}
              className="gap-2 text-xs font-medium text-success focus:text-success cursor-pointer"
            >
              <ShieldCheck className="size-3.5" />
              Habilitar Portal
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={() => setIsDeleteOpen(true)}
            className="gap-2 text-xs font-medium text-danger focus:text-danger cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        isOpen={isDisableOpen}
        onOpenChange={setIsDisableOpen}
        onConfirm={handleDisable}
        isLoading={isLoading}
        title="Deshabilitar Acceso"
        description={`¿Estás seguro de que deseas quitar el acceso al portal para ${row.original.fullName}? No podrá iniciar sesión hasta que sea habilitado nuevamente.`}
        confirmText="Deshabilitar"
        variant="warning"
      />

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleDelete}
        title="Eliminar Entrenador"
        description={`¿Estás seguro de que deseas eliminar a ${row.original.fullName}? Esta acción no se puede deshacer y se perderán sus datos técnicos.`}
        confirmText="Eliminar"
        variant="danger"
      />
    </>
  );
};

export const getColumns = ({ onEdit, onDelete }: ColumnsProps): ColumnDef<any>[] => [
  {
    accessorKey: "fullName",
    header: "Entrenador",
    cell: ({ row }) => (
      <Link
        href={`/trainers/${row.original.id}`}
        className="flex items-center gap-3 hover:underline"
      >
        <div className="size-9 rounded-lg bg-surface border border-border flex items-center justify-center overflow-hidden relative shrink-0">
          {row.original.photo ? (
            <Image
              src={row.original.photo}
              alt={row.original.fullName}
              fill
              className="object-cover"
              sizes="36px"
            />
          ) : (
            <User className="size-4 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0">
          <div className="font-medium text-foreground truncate">{row.original.fullName}</div>
          <div className="text-xs text-muted-foreground truncate">{row.original.email}</div>
        </div>
      </Link>
    ),
  },
  {
    accessorKey: "specialties",
    header: "Especialidades",
    cell: ({ row }) => (
      <div className="flex flex-wrap gap-1">
        {(row.original.specialties || []).slice(0, 3).map((spec: string) => (
          <Badge key={`spec-${row.original.id}-${spec}`} variant="neutral" className="text-xs">
            {spec}
          </Badge>
        ))}
      </div>
    ),
  },
  {
    accessorKey: "phone",
    header: "Teléfono",
    cell: ({ row }) => (
      <span className="text-muted-foreground text-xs font-mono tabular-nums">
        {row.original.phone || "-"}
      </span>
    ),
  },
  {
    accessorKey: "commissionPct",
    header: "Comisión",
    cell: ({ row }) => (
      <span className="text-muted-foreground text-xs font-mono tabular-nums">
        {row.original.commissionPct ? `${row.original.commissionPct}%` : "-"}
      </span>
    ),
  },
  {
    accessorKey: "baseSalary",
    header: "Salario",
    cell: ({ row }) => (
      <span className="text-foreground text-xs font-mono tabular-nums font-medium">
        {row.original.baseSalary ? formatCurrency(Number(row.original.baseSalary)) : "-"}
      </span>
    ),
  },
  {
    accessorKey: "isActive",
    header: "Estado",
    cell: ({ row }) => (
      <StatusBadge status={row.original.isActive ? "ACTIVE" : "INACTIVE"} />
    ),
  },
  {
    id: "actions",
    cell: ({ row }) => <ActionCell row={row} onEdit={onEdit} onDelete={onDelete} />,
  },
];
