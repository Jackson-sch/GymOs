import type { Prisma } from "@prisma/client";

/**
 * Redondea un monto monetario a 2 decimales evitando imprecisiones IEEE 754.
 */
export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Formatea un correlativo de comprobante con prefijo, año y 6 dígitos.
 */
export function formatInvoiceNumber(prefix: string, year: number, seq: number): string {
  const cleanPrefix = prefix.trim().toUpperCase() || "GYM";
  return `${cleanPrefix}-${year}-${String(seq).padStart(6, "0")}`;
}

/**
 * Genera el siguiente número de comprobante de forma atómica por organización y año.
 * Usa INSERT ... ON CONFLICT DO UPDATE RETURNING para ser seguro ante concurrencia.
 */
export async function nextInvoiceNumber(
  tx: Prisma.TransactionClient,
  organizationId: string | null | undefined,
  prefix = "GYM"
): Promise<string> {
  const year = new Date().getFullYear();

  if (!organizationId) {
    const suffix = String(Date.now()).slice(-6);
    return `${prefix.trim().toUpperCase() || "GYM"}-${year}-${suffix}`;
  }

  const rows = await tx.$queryRaw<Array<{ lastNumber: number }>>`
    INSERT INTO "invoice_sequences" ("id", "organizationId", "year", "lastNumber", "updatedAt")
    VALUES (gen_random_uuid()::text, ${organizationId}, ${year}, 1, NOW())
    ON CONFLICT ("organizationId", "year")
    DO UPDATE SET
      "lastNumber" = "invoice_sequences"."lastNumber" + 1,
      "updatedAt" = NOW()
    RETURNING "lastNumber"
  `;

  const seq = Number(rows[0]?.lastNumber ?? 1);
  return formatInvoiceNumber(prefix, year, seq);
}

/**
 * Determina el estado y saldo restante de un pago respecto al total adeudado.
 */
export function computePartialPaymentState(
  amountPaid: number,
  amountDue: number
): {
  status: "COMPLETED" | "PARTIAL";
  amountDue: number;
  balanceRemaining: number;
} {
  const safePaid = Math.max(0, roundCurrency(amountPaid));
  const safeDue = Math.max(safePaid, roundCurrency(amountDue));
  const balance = roundCurrency(Math.max(0, safeDue - safePaid));

  if (balance <= 0.009) {
    return {
      status: "COMPLETED",
      amountDue: safeDue,
      balanceRemaining: 0,
    };
  }

  return {
    status: "PARTIAL",
    amountDue: safeDue,
    balanceRemaining: balance,
  };
}

/**
 * Calcula el efectivo esperado en caja y el descuadre frente al conteo físico.
 */
export function computeCashCloseTotals(input: {
  openingCash: number;
  cashTotal: number;
  expensesTotal: number;
  countedCash: number;
}): {
  expectedCash: number;
  difference: number;
} {
  const expectedCash = roundCurrency(
    input.openingCash + input.cashTotal - input.expensesTotal
  );
  const difference = roundCurrency(input.countedCash - expectedCash);
  return { expectedCash, difference };
}
