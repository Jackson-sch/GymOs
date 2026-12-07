import { roundCurrency } from "./invoice-sequence";

export function computePosCartTotals(
  items: Array<{ unitPrice: number; quantity: number }>
): { itemCount: number; total: number } {
  let itemCount = 0;
  let rawTotal = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.trunc(item.quantity));
    const price = Math.max(0, Number(item.unitPrice) || 0);
    itemCount += qty;
    rawTotal += price * qty;
  }

  return {
    itemCount,
    total: roundCurrency(rawTotal),
  };
}

export function computeStockAfterMovement(
  currentStock: number,
  type: "IN" | "OUT" | "SALE" | "ADJUSTMENT",
  quantity: number
): number {
  const safeCurrent = Math.max(0, Math.trunc(currentStock));
  const qty = Math.trunc(quantity);

  if (type === "IN") {
    return safeCurrent + Math.max(0, qty);
  }
  if (type === "OUT" || type === "SALE") {
    return Math.max(0, safeCurrent - Math.max(0, qty));
  }
  // ADJUSTMENT establece el nuevo conteo absoluto (o delta si viene negativo? Mejor absoluto >= 0)
  return Math.max(0, qty);
}
