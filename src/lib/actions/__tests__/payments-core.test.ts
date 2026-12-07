import { describe, expect, it } from "vitest";
import {
  computeCashCloseTotals,
  computePartialPaymentState,
  formatInvoiceNumber,
  roundCurrency,
} from "@/lib/invoice-sequence";

describe("payments-core helpers", () => {
  it("rounds floating-point currency cleanly", () => {
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
    expect(roundCurrency(199.995)).toBe(200);
  });

  it("formats invoice numbers with 6-digit zero padding and normalized prefix", () => {
    expect(formatInvoiceNumber("gym", 2026, 1)).toBe("GYM-2026-000001");
    expect(formatInvoiceNumber(" b001 ", 2026, 145)).toBe("B001-2026-000145");
    expect(formatInvoiceNumber("", 2026, 42)).toBe("GYM-2026-000042");
  });

  it("computes COMPLETED state when amount paid covers plan price", () => {
    expect(computePartialPaymentState(150, 150)).toEqual({
      status: "COMPLETED",
      amountDue: 150,
      balanceRemaining: 0,
    });

    expect(computePartialPaymentState(200, 150)).toEqual({
      status: "COMPLETED",
      amountDue: 200,
      balanceRemaining: 0,
    });
  });

  it("computes PARTIAL state and exact remaining balance when underpaid", () => {
    expect(computePartialPaymentState(80, 150)).toEqual({
      status: "PARTIAL",
      amountDue: 150,
      balanceRemaining: 70,
    });

    expect(computePartialPaymentState(49.95, 120.5)).toEqual({
      status: "PARTIAL",
      amountDue: 120.5,
      balanceRemaining: 70.55,
    });
  });

  it("computes daily cash close expected cash and differences accurately", () => {
    expect(
      computeCashCloseTotals({
        openingCash: 200,
        cashTotal: 650.5,
        expensesTotal: 120.25,
        countedCash: 730.25,
      })
    ).toEqual({
      expectedCash: 730.25,
      difference: 0,
    });

    expect(
      computeCashCloseTotals({
        openingCash: 100,
        cashTotal: 500,
        expensesTotal: 50,
        countedCash: 540,
      })
    ).toEqual({
      expectedCash: 550,
      difference: -10,
    });

    expect(
      computeCashCloseTotals({
        openingCash: 100,
        cashTotal: 500,
        expensesTotal: 50,
        countedCash: 565.4,
      })
    ).toEqual({
      expectedCash: 550,
      difference: 15.4,
    });
  });
});
