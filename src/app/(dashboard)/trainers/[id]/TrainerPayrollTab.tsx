"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  TrendingUp,
  Calendar,
  DollarSign,
  CheckCircle2,
  History,
  AlertCircle,
  Clock,
  Zap,
  FileDown,
  Loader2,
} from "lucide-react";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "sonner";
import {
  getTrainerPayrollData,
  settlePayrollAction,
  getTrainerPayrollHistory,
} from "@/lib/actions/payroll-actions";
import { PayrollReceiptPDF } from "./components/_PayrollReceiptPDFDocument";
import { DateRangePicker } from "@/components/shared/DateRangePicker";
import { Section, StatusBadge, EmptyState } from "@/components/app";
import { formatCurrency } from "@/lib/formats";

export function TrainerPayrollTab({ trainer }: { trainer: any }) {
  const [startDate, setStartDate] = useState(() => format(startOfMonth(new Date()), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(() => format(endOfMonth(new Date()), "yyyy-MM-dd"));
  const [payrollData, setPayrollData] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!payrollData || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const { pdf } = await import("@react-pdf/renderer");
      const blob = await pdf(
        <PayrollReceiptPDF
          trainer={trainer}
          payrollData={payrollData}
          periodStart={new Date(startDate)}
          periodEnd={new Date(endDate)}
        />,
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `RECIBO-${trainer.fullName.replace(/\s+/g, "_")}-${format(new Date(), "yyyyMMdd")}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error al generar PDF de nómina:", err);
      toast.error("No se pudo generar el recibo de nómina");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const fetchPayrollData = React.useCallback(async () => {
    setIsLoading(true);
    const res = await getTrainerPayrollData(trainer.id, new Date(startDate), new Date(endDate));
    if (res.success) {
      setPayrollData(res.data);
    } else {
      toast.error(res.error);
    }
    setIsLoading(false);
  }, [trainer.id, startDate, endDate]);

  const fetchHistory = React.useCallback(async () => {
    const res = await getTrainerPayrollHistory(trainer.id);
    if (res.success) {
      setHistory(res.data || []);
    }
  }, [trainer.id]);

  useEffect(() => {
    fetchPayrollData();
    fetchHistory();
  }, [trainer.id, startDate, endDate, fetchPayrollData, fetchHistory]);

  const handleSettle = async () => {
    if (!payrollData) return;

    setIsSettling(true);
    const res = await settlePayrollAction({
      trainerId: trainer.id,
      amount: payrollData.totalAmount,
      periodStart: new Date(startDate),
      periodEnd: new Date(endDate),
      createExpense: true,
    });

    if (res.success) {
      toast.success("Pago registrado con éxito");
      fetchHistory();
    } else {
      toast.error(res.error);
    }
    setIsSettling(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Liquidación de Sueldos</h2>
          <p className="text-xs text-muted-foreground">
            Resumen por clases dictadas, comisiones de venta y salario base
          </p>
        </div>
        <DateRangePicker
          from={startDate}
          to={endDate}
          onSelectRange={({ from, to }) => {
            setStartDate(from || "");
            setEndDate(to || "");
          }}
          placeholder="Seleccionar periodo"
          showPresets={true}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Section
            title="Cálculo del Periodo"
            action={<TrendingUp className="size-4 text-primary" />}
          >
            {isLoading ? (
              <div className="h-48 flex items-center justify-center animate-pulse text-muted-foreground text-xs font-medium">
                Calculando montos...
              </div>
            ) : payrollData ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                  <div className="p-4 rounded-xl bg-surface border border-border space-y-1">
                    <div className="text-xs font-medium text-muted-foreground">Clases Dictadas</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                      {payrollData.classesCount}
                    </div>
                    <div className="text-xs text-primary font-mono tabular-nums font-medium">
                      × {formatCurrency(Number(payrollData.perClassRate || 0))} c/u
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-surface border border-border space-y-1">
                    <div className="text-xs font-medium text-muted-foreground">Pago x Clases</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                      {formatCurrency(Number(payrollData.perClassTotal || 0))}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-surface border border-border space-y-1">
                    <div className="text-xs font-medium text-muted-foreground">Ventas/Comis.</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                      {formatCurrency(Number(payrollData.commissionsTotal || 0))}
                    </div>
                    <div className="text-xs text-primary font-mono tabular-nums font-medium">
                      {payrollData.salesCount} ventas ({payrollData.commissionPct}%)
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-surface border border-border space-y-1">
                    <div className="text-xs font-medium text-muted-foreground">Salario Base</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                      {formatCurrency(Number(payrollData.baseAmount || 0))}
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-primary/5 border border-primary/25 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center md:text-left">
                    <div className="text-xs font-semibold text-primary uppercase tracking-wider">
                      Total a Liquidar
                    </div>
                    <div className="text-3xl font-semibold font-mono tabular-nums tracking-tight text-foreground">
                      {formatCurrency(Number(payrollData.totalAmount || 0))}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleDownloadPdf}
                      disabled={isGeneratingPdf}
                      className="h-10 px-4 w-full sm:w-auto"
                    >
                      {isGeneratingPdf ? (
                        <Loader2 className="size-4 mr-2 animate-spin" />
                      ) : (
                        <FileDown className="size-4 mr-2 text-primary" />
                      )}
                      {isGeneratingPdf ? "Generando..." : "Descargar PDF"}
                    </Button>
                    <Button
                      onClick={handleSettle}
                      disabled={isSettling || payrollData.totalAmount <= 0}
                      className="h-10 px-5 w-full sm:w-auto"
                    >
                      {isSettling ? (
                        <Zap className="size-4 animate-spin mr-2" />
                      ) : (
                        <CheckCircle2 className="size-4 mr-2" />
                      )}
                      {isSettling ? "Procesando..." : "Registrar Pago"}
                    </Button>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  {/* Detalle de Clases */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-muted-foreground">
                      Clases Dictadas ({payrollData.classesCount})
                    </div>
                    {payrollData.classes.length === 0 ? (
                      <div className="text-center py-8 bg-surface rounded-xl border border-dashed border-border text-xs text-muted-foreground">
                        Sin clases en este periodo
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                        {payrollData.classes.map((c: any) => (
                          <div
                            key={c.id}
                            className="flex justify-between items-center p-3 rounded-xl bg-surface border border-border text-sm hover:border-primary/40 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="size-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-xs font-mono font-semibold shrink-0">
                                {format(new Date(c.startTime), "dd")}
                              </div>
                              <div className="min-w-0">
                                <div className="font-medium text-xs text-foreground truncate">
                                  {c.name}
                                </div>
                                <div className="text-xs text-muted-foreground font-mono tabular-nums">
                                  {format(new Date(c.startTime), "HH:mm")}
                                </div>
                              </div>
                            </div>
                            <div className="text-xs font-mono tabular-nums font-semibold text-foreground shrink-0">
                              {formatCurrency(Number(payrollData.perClassRate || 0))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Detalle de Ventas */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-muted-foreground">
                      Ventas Realizadas ({payrollData.salesCount})
                    </div>
                    {payrollData.referrals.length === 0 ? (
                      <div className="text-center py-8 bg-surface rounded-xl border border-dashed border-border text-xs text-muted-foreground">
                        Sin ventas en este periodo
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                        {payrollData.referrals.map((r: any) => {
                          const commission =
                            Number(r.price) * (payrollData.commissionPct / 100);
                          return (
                            <div
                              key={r.id}
                              className="flex justify-between items-center p-3 rounded-xl bg-surface border border-border text-sm hover:border-primary/40 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="size-8 rounded-lg bg-info-subtle border border-info/20 flex items-center justify-center text-info text-xs font-mono font-semibold shrink-0">
                                  {format(new Date(r.createdAt), "dd")}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-medium text-xs text-foreground truncate">
                                    {r.member.fullName}
                                  </div>
                                  <div className="text-xs text-muted-foreground truncate">
                                    {r.plan.name}
                                  </div>
                                </div>
                              </div>
                              <div className="text-xs font-mono tabular-nums font-semibold text-success shrink-0">
                                {formatCurrency(commission)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </Section>
        </div>

        <div className="space-y-6">
          <Section
            title="Configuración"
            action={<AlertCircle className="size-4 text-primary" />}
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Salario Base</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    disabled
                    value={trainer.baseSalary ? Number(trainer.baseSalary) : 0}
                    className="pl-9 bg-surface border-border h-10 font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Comisión por Venta
                </Label>
                <div className="relative">
                  <TrendingUp className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    disabled
                    value={`${trainer.commissionPct ? Number(trainer.commissionPct) : 0}%`}
                    className="pl-9 bg-surface border-border h-10 font-mono tabular-nums"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                El salario base se suma íntegro al total. Edita el perfil del entrenador para
                modificar estos valores.
              </p>
            </div>
          </Section>

          <Section
            title="Historial de Pagos"
            action={<History className="size-4 text-primary" />}
          >
            {history.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="Sin historial de pagos"
                description="Los recibos liquidados aparecerán aquí."
              />
            ) : (
              <div className="space-y-3">
                {history.map((p: any) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-xl bg-surface border border-border space-y-2.5 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="space-y-0.5">
                        <div className="text-base font-semibold font-mono tabular-nums text-foreground">
                          {formatCurrency(Number(p.amount))}
                        </div>
                        <div className="text-xs text-muted-foreground font-mono tabular-nums">
                          {format(new Date(p.periodStart), "dd/MM")} -{" "}
                          {format(new Date(p.periodEnd), "dd/MM")}
                        </div>
                      </div>
                      <StatusBadge status="PAID" />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground border-t border-border pt-2">
                      <Calendar className="size-3.5" />
                      {format(new Date(p.createdAt), "dd MMM yyyy", { locale: es })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
