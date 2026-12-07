import { describe, expect, it } from "vitest";
import {
  computeChurnAndLtv,
  computeMonthlyNormalizedMrr,
  computeOccupancyPct,
  computeProfitAndLoss,
} from "@/lib/analytics-math";

describe("analytics-math helpers", () => {
  it("normalizes annual, quarterly, and monthly memberships into 30-day MRR", () => {
    const mrr = computeMonthlyNormalizedMrr([
      { price: 120, durationDays: 30 },
      { price: 1200, durationDays: 360 },
      { price: 270, durationDays: 90 },
    ]);

    expect(mrr).toBe(310);
  });

  it("computes churn, retention, and LTV accurately", () => {
    expect(
      computeChurnAndLtv({
        churnedInPeriod: 5,
        activeAtStart: 100,
        arpu: 100,
      })
    ).toEqual({
      churnRatePct: 5,
      retentionRatePct: 95,
      estimatedLtv: 2000,
    });

    expect(
      computeChurnAndLtv({
        churnedInPeriod: 0,
        activeAtStart: 50,
        arpu: 120,
      })
    ).toEqual({
      churnRatePct: 0,
      retentionRatePct: 100,
      estimatedLtv: 1440,
    });
  });

  it("computes P&L net profit and margin percentage", () => {
    expect(
      computeProfitAndLoss({
        membershipRevenue: 8000,
        posRevenue: 2000,
        operatingExpenses: 2500,
        payrollExpenses: 3500,
      })
    ).toEqual({
      grossRevenue: 10000,
      totalExpenses: 6000,
      netProfit: 4000,
      marginPct: 40,
    });
  });

  it("computes class occupancy percentage safely", () => {
    expect(computeOccupancyPct(45, 60)).toBe(75);
    expect(computeOccupancyPct(0, 0)).toBe(0);
  });
});
