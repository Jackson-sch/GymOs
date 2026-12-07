"use client";

import { ColumnDef } from "@tanstack/react-table";
import {
  Banknote,
  Building2,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  Receipt,
  RotateCcw,
  Smartphone,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/app/StatusBadge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatCurrency, formatDate } from "@/lib/formats";

type MethodVariant = "info" | "warning" | "success" | "secondary";

const getMethodBadge = (
  method: string
): {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  variant: MethodVariant;
} => {
  const m = (method || "").toUpperCase();
  if (
    m === "YAPE" ||
    m === "PLIN" ||
    m.includes("YAPE") ||
    m.includes("PLIN") ||
    m.includes("DIGITAL")
  ) {
    return {
      label: m === "YAPE" || m === "PLIN" ? m : "Yape / Plin",
      icon: Smartphone,
      variant: "secondary",
    };
  }
  if (
    m === "CARD" ||
    m.includes("CARD") ||
    m.includes("TARJETA") ||
    m.includes("POS") ||
    m === "CULQI" ||
    m === "MERCADOPAGO"
  ) {
    return {
      label: m === "CULQI" || m === "MERCADOPAGO" ? m : "Tarjeta POS",
      icon: CreditCard,
      variant: "info",
    };
  }
  if (m === "TRANSFER" || m.includes("TRANSFER") || m.includes("BANK")) {
    return {
      label: "Transferencia",
      icon: Building2,
      variant: "warning",
    };
  }
  return {
    label: "Efectivo",
    icon: Banknote,
    variant: "success",
  };
};

export interface PaymentColumnHandlers {
  onSettleDebt?: (payment: any) => void;
  onRefund?: (payment: any) => void;
  onEmitSunat?: (payment: any) => void;
}

export const getColumns = (
  defaultReceiptFormat = "A4",
  handlers?: PaymentColumnHandlers
): ColumnDef<any>[] => [
  {
    accessorKey: "member.fullName",
    header: "Socio",
    id: "member_fullName",
    cell: ({ row }) => {
      const memberName = row.original.member?.fullName || "Cliente General";
      const initials = memberName.substring(0, 2).toUpperCase();
      const planName = row.original.membership?.plan?.name || "Cobro general";

      return (
        <div className="flex items-center gap-3 min-w-44">
          <div className="size-9 rounded-lg bg-surface-2 border border-border flex items-center justify-center text-primary font-semibold text-xs shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p
              title={memberName}
              className="text-sm font-medium text-foreground truncate max-w-48"
            >
              {memberName}
            </p>
            <p className="text-xs text-muted-foreground truncate max-w-48">
              {planName}
            </p>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "invoiceNumber",
    header: "Comprobante",
    cell: ({ row }) => {
      const sunatDoc = row.original.electronicDocs?.[0];
      return (
        <div className="space-y-0.5">
          <span className="font-mono text-xs font-medium text-foreground tabular-nums whitespace-nowrap block">
            {row.original.invoiceNumber || `F001-${row.original.id.substring(0, 4)}`}
          </span>
          {sunatDoc && (
            <Badge variant="info" className="font-mono text-xs">
              CPE {sunatDoc.fullNumber}
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "amount",
    header: "Monto",
    cell: ({ row }) => {
      const balance = Number(row.original.balanceRemaining || 0);
      return (
        <div className="space-y-0.5">
          <span className="text-sm font-mono font-semibold text-foreground whitespace-nowrap tabular-nums block">
            {formatCurrency(row.original.amount)}
          </span>
          {balance > 0 && (
            <span className="text-xs font-mono text-warning whitespace-nowrap tabular-nums block">
              Saldo: {formatCurrency(balance)}
            </span>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Estado",
    cell: ({ row }) => (
      <StatusBadge status={row.original.status || "COMPLETED"} />
    ),
  },
  {
    accessorKey: "method",
    header: "Método",
    cell: ({ row }) => {
      const badgeInfo = getMethodBadge(row.original.method);
      const Icon = badgeInfo.icon;
      return (
        <Badge variant={badgeInfo.variant} className="whitespace-nowrap">
          <Icon className="size-3 shrink-0" />
          {badgeInfo.label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: "Fecha",
    cell: ({ row }) => (
      <span className="text-xs font-mono text-muted-foreground tabular-nums whitespace-nowrap">
        {formatDate(row.original.createdAt, "d MMM, HH:mm")}
      </span>
    ),
  },
  {
    id: "actions",
    header: () => <div className="text-right">Recibo</div>,
    cell: ({ row }) => (
      <div className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-lg text-xs font-medium gap-1.5"
            >
              <Download className="size-3.5 text-muted-foreground" />
              Recibo
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-56 p-1.5 rounded-lg border border-border bg-popover space-y-0.5"
          >
            <DropdownMenuItem
              onClick={() =>
                window.open(`/api/payments/${row.original.id}/receipt?format=a4`, "_blank")
              }
              className="flex items-center justify-between gap-2 rounded-md cursor-pointer p-2 text-xs font-medium"
            >
              <div className="flex items-center gap-2">
                <FileText className="size-3.5 text-muted-foreground" />
                <span>Recibo A4 (PDF)</span>
              </div>
              {defaultReceiptFormat === "A4" && (
                <Badge variant="neutral">Default</Badge>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                window.open(`/api/payments/${row.original.id}/receipt?format=ticket`, "_blank")
              }
              className="flex items-center justify-between gap-2 rounded-md cursor-pointer p-2 text-xs font-medium"
            >
              <div className="flex items-center gap-2">
                <Receipt className="size-3.5 text-muted-foreground" />
                <span>Ticket térmico (80mm)</span>
              </div>
              {defaultReceiptFormat === "TICKET" && (
                <Badge variant="neutral">Default</Badge>
              )}
            </DropdownMenuItem>
            {((row.original.status === "PARTIAL" &&
              Number(row.original.balanceRemaining || 0) > 0 &&
              handlers?.onSettleDebt) ||
              (row.original.status !== "REFUNDED" &&
                (handlers?.onRefund || handlers?.onEmitSunat))) && (
              <DropdownMenuSeparator />
            )}
            {row.original.status !== "REFUNDED" && handlers?.onEmitSunat && (
              <DropdownMenuItem
                onClick={() => handlers.onEmitSunat?.(row.original)}
                className="flex items-center gap-2 rounded-md cursor-pointer p-2 text-xs font-medium text-primary"
              >
                <FileCheck2 className="size-3.5 shrink-0" />
                <span>Emitir Boleta/Factura (SUNAT)</span>
              </DropdownMenuItem>
            )}
            {row.original.status === "PARTIAL" &&
              Number(row.original.balanceRemaining || 0) > 0 &&
              handlers?.onSettleDebt && (
                <DropdownMenuItem
                  onClick={() => handlers.onSettleDebt?.(row.original)}
                  className="flex items-center gap-2 rounded-md cursor-pointer p-2 text-xs font-medium text-warning"
                >
                  <Wallet className="size-3.5 shrink-0" />
                  <span>Saldar deuda</span>
                </DropdownMenuItem>
              )}
            {row.original.status !== "REFUNDED" && handlers?.onRefund && (
              <DropdownMenuItem
                onClick={() => handlers.onRefund?.(row.original)}
                className="flex items-center gap-2 rounded-md cursor-pointer p-2 text-xs font-medium text-destructive"
              >
                <RotateCcw className="size-3.5 shrink-0" />
                <span>Reembolsar</span>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ),
  },
];
