import { describe, expect, it } from "vitest";
import { computePosCartTotals, computeStockAfterMovement } from "@/lib/pos-utils";

describe("pos-utils helpers", () => {
  it("computes POS cart item count and currency-rounded total", () => {
    expect(
      computePosCartTotals([
        { unitPrice: 8.5, quantity: 2 },
        { unitPrice: 120.33, quantity: 1 },
        { unitPrice: 4.15, quantity: 3 },
      ])
    ).toEqual({
      itemCount: 6,
      total: 149.78,
    });

    expect(computePosCartTotals([])).toEqual({ itemCount: 0, total: 0 });
  });

  it("computes stock after IN, OUT, SALE, and ADJUSTMENT movements safely", () => {
    expect(computeStockAfterMovement(10, "IN", 5)).toBe(15);
    expect(computeStockAfterMovement(10, "SALE", 4)).toBe(6);
    expect(computeStockAfterMovement(3, "OUT", 8)).toBe(0);
    expect(computeStockAfterMovement(10, "ADJUSTMENT", 22)).toBe(22);
    expect(computeStockAfterMovement(10, "ADJUSTMENT", -5)).toBe(0);
  });
});
