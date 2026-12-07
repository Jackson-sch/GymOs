import { describe, expect, it } from "vitest";
import { formatLogEntry } from "@/lib/logger";
import {
  computeCashCloseTotals,
  computePartialPaymentState,
  formatInvoiceNumber,
} from "@/lib/invoice-sequence";
import { computePosCartTotals, computeStockAfterMovement } from "@/lib/pos-utils";
import { computeIgvBreakdown, formatSunatDocumentNumber } from "@/lib/sunat-billing";
import { evaluateAccessRules } from "@/lib/access-control";
import {
  computeChurnAndLtv,
  computeMonthlyNormalizedMrr,
  computeProfitAndLoss,
} from "@/lib/analytics-math";

describe("GymOS v2 critical end-to-end flows", () => {
  it("formats structured JSON logs with tenant and module context", () => {
    const entry = formatLogEntry("info", "Cash close completed", {
      module: "payments.cash-close",
      action: "CASH_CLOSE_CREATE",
      organizationId: "org-123",
      userId: "user-456",
      meta: { difference: 0 },
    });

    expect(entry.level).toBe("info");
    expect(entry.module).toBe("payments.cash-close");
    expect(entry.organizationId).toBe("org-123");
    expect(entry.meta).toEqual({ difference: 0 });
    expect(Number.isNaN(Date.parse(entry.timestamp))).toBe(false);
  });

  it("reconciles membership partial payment + POS cash sale -> CashClose + SUNAT CPE -> access block on debt", () => {
    // 1. Member pays S/ 100 of S/ 180 plan
    const invoice = formatInvoiceNumber("GYM", 2026, 7);
    const partial = computePartialPaymentState(100, 180);
    expect(invoice).toBe("GYM-2026-000007");
    expect(partial).toEqual({
      status: "PARTIAL",
      amountDue: 180,
      balanceRemaining: 80,
    });

    // 2. Access control blocks check-in when unpaid debt enforcement is enabled
    const deniedByDebt = evaluateAccessRules({
      memberStatus: "ACTIVE",
      membership: {
        status: "ACTIVE",
        endDate: new Date("2027-01-01T00:00:00Z"),
        remainingSessions: 12,
        plan: {
          totalSessions: 12,
          allowedBranchIds: ["branch-1"],
          accessStartHour: 6,
          accessEndHour: 22,
        },
      },
      now: new Date(2026, 6, 1, 10, 0, 0),
      branchId: "branch-1",
      hasUnpaidDebt: partial.balanceRemaining > 0,
      blockOnDebt: true,
    });
    expect(deniedByDebt).toMatchObject({ allowed: false, code: "UNPAID_DEBT" });

    // 3. POS sells 2 shakes (S/ 15 each) in CASH and decrements stock from 20 -> 18
    const posCart = computePosCartTotals([{ unitPrice: 15, quantity: 2 }]);
    const remainingStock = computeStockAfterMovement(20, "SALE", 2);
    expect(posCart).toEqual({ itemCount: 2, total: 30 });
    expect(remainingStock).toBe(18);

    // 4. Daily cash close consolidates opening cash (50) + membership cash (100) + POS cash (30) - expenses (20)
    const cashClose = computeCashCloseTotals({
      openingCash: 50,
      cashTotal: 100 + posCart.total,
      expensesTotal: 20,
      countedCash: 160,
    });
    expect(cashClose).toEqual({ expectedCash: 160, difference: 0 });

    // 5. SUNAT Boleta breakdown for the S/ 100 payment
    const sunatDocNo = formatSunatDocumentNumber("B001", 12);
    const igvBreakdown = computeIgvBreakdown(100);
    expect(sunatDocNo).toBe("B001-00000012");
    expect(igvBreakdown.subtotal + igvBreakdown.igv).toBe(100);

    // 6. Monthly analytics (MRR, LTV, P&L) reflect collected cash + POS minus expenses
    const mrr = computeMonthlyNormalizedMrr([{ price: 180, durationDays: 30 }]);
    const ltv = computeChurnAndLtv({ churnedInPeriod: 0, activeAtStart: 1, arpu: mrr });
    const pnl = computeProfitAndLoss({
      membershipRevenue: 100,
      posRevenue: posCart.total,
      operatingExpenses: 20,
      payrollExpenses: 0,
    });
    expect(mrr).toBe(180);
    expect(ltv.retentionRatePct).toBe(100);
    expect(pnl).toEqual({
      grossRevenue: 130,
      totalExpenses: 20,
      netProfit: 110,
      marginPct: 84.6,
    });
  });
});
