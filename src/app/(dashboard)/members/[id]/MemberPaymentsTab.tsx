"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Receipt } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { Section, EmptyState, StatusBadge } from "@/components/app";
import { formatCurrency } from "@/lib/formats";

export function MemberPaymentsTab({ member }: { member: any }) {
  const payments: any[] = [];

  if (member.memberships) {
    member.memberships.forEach((m: any) => {
      if (m.payments && Array.isArray(m.payments)) {
        m.payments.forEach((p: any) => {
          payments.push({
            ...p,
            planName: m.plan?.name || "Membresía",
          });
        });
      }
    });
  }

  payments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (payments.length === 0) {
    return (
      <EmptyState
        icon={Receipt}
        title="Sin Historial de Pagos"
        description="Este socio no registra transacciones de pagos o suscripciones activas en el sistema."
        action={
          <Button asChild size="sm">
            <Link href="/payments">Registrar Pago en Caja</Link>
          </Button>
        }
      />
    );
  }

  return (
    <Section
      title="Historial de Cobros & Recibos"
      description="Registro de transacciones financieras del socio"
      action={
        <Badge variant="neutral" className="font-mono tabular-nums">
          {payments.length} transacciones
        </Badge>
      }
      noPadding
    >
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-surface">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-muted-foreground font-medium text-xs py-3">
                Fecha
              </TableHead>
              <TableHead className="text-muted-foreground font-medium text-xs py-3">
                Concepto / Plan
              </TableHead>
              <TableHead className="text-muted-foreground font-medium text-xs py-3">
                Método
              </TableHead>
              <TableHead className="text-muted-foreground font-medium text-xs py-3">
                Monto
              </TableHead>
              <TableHead className="text-muted-foreground font-medium text-xs py-3 text-right">
                Estado
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.map((p: any) => (
              <TableRow key={p.id} className="border-border hover:bg-surface/80 transition-colors">
                <TableCell className="py-3.5 font-mono tabular-nums text-xs text-muted-foreground">
                  {format(new Date(p.createdAt), "dd MMM yyyy", { locale: es })}
                </TableCell>
                <TableCell className="py-3.5">
                  <p className="text-sm font-medium text-foreground">{p.planName}</p>
                  <p className="text-xs text-muted-foreground font-mono">
                    ID: {p.id.substring(0, 8)}
                  </p>
                </TableCell>
                <TableCell className="py-3.5">
                  <Badge variant="neutral" className="uppercase">
                    {p.paymentMethod || "EFECTIVO"}
                  </Badge>
                </TableCell>
                <TableCell className="py-3.5 font-mono tabular-nums font-semibold text-sm text-foreground">
                  {formatCurrency(Number(p.amount || 0))}
                </TableCell>
                <TableCell className="py-3.5 text-right">
                  <StatusBadge status="PAID" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Section>
  );
}
