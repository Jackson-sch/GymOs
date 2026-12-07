"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DataTable } from "@/components/shared/DataTable";
import { PageHeader, Section } from "@/components/app";
import { formatCurrency } from "@/lib/formats";
import { refundPaymentAction } from "@/lib/actions/payments-actions";
import { getColumns } from "./columns";
import { PaymentStatsGrid } from "./components/PaymentStatsGrid";
import { RevenueTrendChart } from "./components/RevenueTrendChart";
import { PaymentChannelBreakdown } from "./components/PaymentChannelBreakdown";
import { PaymentActionBar } from "./components/PaymentActionBar";
import { PaymentFilterBar } from "./components/PaymentFilterBar";
import { SettleDebtModal } from "./components/SettleDebtModal";
import { CashCloseModal } from "./components/CashCloseModal";
import { SunatDocumentModal } from "./components/SunatDocumentModal";
import {
  computeFinancialMetrics,
  filterPayments,
  summarizeByChannel,
  exportPaymentsCsv,
  type PeriodPreset,
} from "./utils/payment-helpers";

export function PaymentsClient({
  payments: initialPayments,
  members,
  plans,
  trainers,
  defaultReceiptFormat = "A4",
}: {
  payments: any[];
  chartData?: any[];
  members: any[];
  plans: any[];
  trainers: any[];
  defaultReceiptFormat?: string;
}) {
  const router = useRouter();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [cashCloseOpen, setCashCloseOpen] = useState(false);
  const [settlePayment, setSettlePayment] = useState<any | null>(null);
  const [sunatPayment, setSunatPayment] = useState<any | null>(null);
  const [refundTarget, setRefundTarget] = useState<any | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [refunding, setRefunding] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedMethod, setSelectedMethod] = useState<string>("ALL");
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("MONTH");
  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);

  const handlePaymentSuccess = useCallback(() => {
    setIsCreateOpen(false);
    router.refresh();
  }, [router]);

  const handleConfirmRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setRefunding(true);
    try {
      const res = await refundPaymentAction({
        paymentId: refundTarget.id,
        reason: refundReason,
      });
      if (res.success) {
        toast.success("Pago marcado como reembolsado");
        setRefundTarget(null);
        setRefundReason("");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo reembolsar el pago");
      }
    } catch {
      toast.error("Error inesperado al reembolsar");
    } finally {
      setRefunding(false);
    }
  };

  const columns = useMemo(
    () =>
      getColumns(defaultReceiptFormat, {
        onSettleDebt: (p) => setSettlePayment(p),
        onEmitSunat: (p) => setSunatPayment(p),
        onRefund: (p) => {
          setRefundReason("");
          setRefundTarget(p);
        },
      }),
    [defaultReceiptFormat]
  );

  const financialMetrics = useMemo(
    () => computeFinancialMetrics(initialPayments),
    [initialPayments]
  );

  const filteredPayments = useMemo(
    () =>
      filterPayments(initialPayments, {
        search,
        selectedMethod,
        periodPreset,
        dateFrom,
        dateTo,
      }),
    [initialPayments, search, selectedMethod, periodPreset, dateFrom, dateTo]
  );

  const filteredSummary = useMemo(
    () => summarizeByChannel(filteredPayments),
    [filteredPayments]
  );

  const hasActiveFilters = Boolean(
    search.trim() ||
      selectedMethod !== "ALL" ||
      dateFrom ||
      dateTo ||
      periodPreset !== "MONTH"
  );

  const resetFilters = () => {
    setSearch("");
    setSelectedMethod("ALL");
    setPeriodPreset("MONTH");
    setDateFrom(null);
    setDateTo(null);
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Tesorería y Cobros"
        title="Pagos e ingresos"
        description="Control de caja, recaudación por método y emisión de comprobantes"
      />

      <PaymentActionBar
        periodPreset={periodPreset}
        hasDateRange={Boolean(dateFrom || dateTo)}
        onSelectPeriod={(preset) => {
          setPeriodPreset(preset);
          setDateFrom(null);
          setDateTo(null);
        }}
        filteredCount={filteredPayments.length}
        grandTotal={filteredSummary.grandTotal}
        onExportCsv={() => exportPaymentsCsv(filteredPayments)}
        onOpenCashClose={() => setCashCloseOpen(true)}
        isCreateOpen={isCreateOpen}
        setIsCreateOpen={setIsCreateOpen}
        members={members}
        plans={plans}
        trainers={trainers}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <PaymentStatsGrid metrics={financialMetrics} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <Section
          title="Evolución de recaudación"
          description="Tendencia de ingresos según los filtros activos"
          icon={TrendingUp}
          action={
            <Badge variant="info" className="font-mono tabular-nums">
              Total: {formatCurrency(filteredSummary.grandTotal)}
            </Badge>
          }
          className="lg:col-span-8 flex flex-col justify-between"
        >
          <RevenueTrendChart payments={filteredPayments} />
        </Section>

        <PaymentChannelBreakdown
          totals={filteredSummary.totals}
          grandTotal={filteredSummary.grandTotal}
        />
      </div>

      <div className="space-y-4">
        <PaymentFilterBar
          search={search}
          onSearchChange={setSearch}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateRangeChange={({ from, to }) => {
            setDateFrom(from);
            setDateTo(to);
          }}
          selectedMethod={selectedMethod}
          onMethodChange={setSelectedMethod}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
        />

        <DataTable
          columns={columns}
          data={filteredPayments}
          showSearchInput={false}
        />
      </div>

      <SettleDebtModal
        payment={settlePayment}
        open={Boolean(settlePayment)}
        onOpenChange={(open) => {
          if (!open) setSettlePayment(null);
        }}
        onSuccess={() => router.refresh()}
      />

      <CashCloseModal
        open={cashCloseOpen}
        onOpenChange={setCashCloseOpen}
        onSuccess={() => router.refresh()}
      />

      <SunatDocumentModal
        payment={sunatPayment}
        open={Boolean(sunatPayment)}
        onOpenChange={(open) => {
          if (!open) setSunatPayment(null);
        }}
        onSuccess={() => router.refresh()}
      />

      <Dialog
        open={Boolean(refundTarget)}
        onOpenChange={(open) => {
          if (!open) setRefundTarget(null);
        }}
      >
        <DialogContent className="bg-card border border-border rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <RotateCcw className="size-4 text-destructive" />
              Reembolsar comprobante
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              El comprobante{" "}
              <span className="font-mono font-medium text-foreground">
                {refundTarget?.invoiceNumber || "S/N"}
              </span>{" "}
              por {formatCurrency(refundTarget?.amount || 0)} pasará a estado Reembolsado.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmRefund} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="refund-reason" className="text-xs font-medium text-muted-foreground">
                Motivo del reembolso
              </Label>
              <Textarea
                id="refund-reason"
                rows={3}
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Ej. Doble cobro en POS o solicitud del socio..."
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRefundTarget(null)}
                disabled={refunding}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={refunding || refundReason.trim().length < 3}
                className="gap-2"
              >
                {refunding && <Loader2 className="size-4 animate-spin" />}
                Confirmar reembolso
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
