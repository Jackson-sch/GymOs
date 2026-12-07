import { roundCurrency } from "./invoice-sequence";

/**
 * Normaliza ingresos de membresías activas a MRR equivalente a 30 días.
 */
export function computeMonthlyNormalizedMrr(
  activeMemberships: Array<{ price: number; durationDays: number }>
): number {
  let sum = 0;
  for (const m of activeMemberships) {
    const price = Math.max(0, Number(m.price) || 0);
    const days = Math.max(1, Math.trunc(m.durationDays) || 30);
    sum += (price * 30) / days;
  }
  return roundCurrency(sum);
}

/**
 * Calcula tasa de churn mensual (%), retención (%) y LTV estimado por socio.
 */
export function computeChurnAndLtv(input: {
  churnedInPeriod: number;
  activeAtStart: number;
  arpu: number;
}): { churnRatePct: number; retentionRatePct: number; estimatedLtv: number } {
  const churned = Math.max(0, input.churnedInPeriod);
  const base = Math.max(0, input.activeAtStart);
  const arpu = Math.max(0, Number(input.arpu) || 0);

  if (base === 0) {
    return {
      churnRatePct: 0,
      retentionRatePct: 100,
      estimatedLtv: roundCurrency(arpu * 12),
    };
  }

  const rawChurnRatio = Math.min(1, churned / base);
  const churnRatePct = Math.round(rawChurnRatio * 1000) / 10;
  const retentionRatePct = Math.round((100 - churnRatePct) * 10) / 10;
  const effectiveMonthlyChurn = rawChurnRatio > 0 ? rawChurnRatio : 1 / 12;
  const estimatedLtv = roundCurrency(Math.min(arpu / effectiveMonthlyChurn, arpu * 24));

  return { churnRatePct, retentionRatePct, estimatedLtv };
}

/**
 * Calcula estado de resultados (P&L) consolidando membresías, POS, egresos y nómina.
 */
export function computeProfitAndLoss(input: {
  membershipRevenue: number;
  posRevenue: number;
  operatingExpenses: number;
  payrollExpenses: number;
}): {
  grossRevenue: number;
  totalExpenses: number;
  netProfit: number;
  marginPct: number;
} {
  const grossRevenue = roundCurrency(
    Math.max(0, input.membershipRevenue) + Math.max(0, input.posRevenue)
  );
  const totalExpenses = roundCurrency(
    Math.max(0, input.operatingExpenses) + Math.max(0, input.payrollExpenses)
  );
  const netProfit = roundCurrency(grossRevenue - totalExpenses);
  const marginPct =
    grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 1000) / 10 : 0;

  return { grossRevenue, totalExpenses, netProfit, marginPct };
}

/**
 * Calcula el porcentaje de ocupación de clases respecto a la capacidad total ofrecida.
 */
export function computeOccupancyPct(bookedCount: number, totalCapacity: number): number {
  if (totalCapacity <= 0) return 0;
  return Math.round((Math.max(0, bookedCount) / totalCapacity) * 1000) / 10;
}
