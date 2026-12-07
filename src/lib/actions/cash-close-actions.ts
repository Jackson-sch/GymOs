"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTenant, tenantWhere } from "@/lib/security";
import { createAuditLog } from "@/lib/audit";
import { serialize } from "@/lib/utils";
import { computeCashCloseTotals, roundCurrency } from "@/lib/invoice-sequence";

const createCashCloseSchema = z.object({
  openingCash: z.coerce.number().min(0, "La caja inicial no puede ser negativa"),
  countedCash: z.coerce.number().min(0, "El efectivo contado no puede ser negativo"),
  notes: z.string().trim().max(500).optional(),
  branchId: z.string().optional(),
});

function resolveOrganizationId(
  tenant: { organizationId: string | null | undefined },
  payments: Array<{ organizationId: string | null }>
): string | null {
  return tenant.organizationId ?? payments.find((p) => p.organizationId)?.organizationId ?? null;
}

function summarizeUnclosedPayments(
  payments: Array<{ amount: unknown; method: string }>
) {
  let cashTotal = 0;
  let cardTotal = 0;
  let transferTotal = 0;
  let yapePlinTotal = 0;

  for (const payment of payments) {
    const amt = Number(payment.amount || 0);
    switch (payment.method) {
      case "CASH":
        cashTotal += amt;
        break;
      case "CARD":
      case "CULQI":
      case "MERCADOPAGO":
        cardTotal += amt;
        break;
      case "TRANSFER":
        transferTotal += amt;
        break;
      case "YAPE":
      case "PLIN":
        yapePlinTotal += amt;
        break;
      default:
        cashTotal += amt;
        break;
    }
  }

  return {
    cashTotal: roundCurrency(cashTotal),
    cardTotal: roundCurrency(cardTotal),
    transferTotal: roundCurrency(transferTotal),
    yapePlinTotal: roundCurrency(yapePlinTotal),
  };
}

export async function getCashClosePreviewAction(branchId?: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);
    const effectiveBranchId = branchId || tenant.branchId || undefined;

    const lastClose = await prisma.cashClose.findFirst({
      where: {
        ...orgFilter,
        ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
      },
      orderBy: { periodEnd: "desc" },
      select: { periodEnd: true, countedCash: true },
    });

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const periodStart = lastClose?.periodEnd ?? todayStart;

    const [openPayments, openProductSales, expenses] = await Promise.all([
      prisma.payment.findMany({
        where: {
          ...orgFilter,
          ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
          cashCloseId: null,
          status: { in: ["COMPLETED", "PARTIAL"] },
        },
        select: {
          id: true,
          amount: true,
          method: true,
          paidAt: true,
          createdAt: true,
          organizationId: true,
        },
      }),
      prisma.productSale.findMany({
        where: {
          ...orgFilter,
          ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
          cashCloseId: null,
        },
        select: {
          id: true,
          total: true,
          method: true,
          organizationId: true,
        },
      }),
      prisma.expense.findMany({
        where: {
          ...orgFilter,
          status: "COMPLETED",
          date: { gte: periodStart, lte: now },
        },
        select: { amount: true },
      }),
    ]);

    const totals = summarizeUnclosedPayments([
      ...openPayments,
      ...openProductSales.map((s) => ({ amount: s.total, method: s.method })),
    ]);
    const expensesTotal = roundCurrency(
      expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0)
    );
    const grandCollected = roundCurrency(
      totals.cashTotal + totals.cardTotal + totals.transferTotal + totals.yapePlinTotal
    );

    return {
      success: true,
      data: {
        periodStart: periodStart.toISOString(),
        periodEnd: now.toISOString(),
        paymentsCount: openPayments.length + openProductSales.length,
        suggestedOpeningCash: lastClose ? roundCurrency(Number(lastClose.countedCash)) : 0,
        ...totals,
        expensesTotal,
        grandCollected,
      },
    };
  } catch (error) {
    console.error("[getCashClosePreviewAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al previsualizar cierre de caja",
    };
  }
}

export async function createCashCloseAction(input: {
  openingCash: number;
  countedCash: number;
  notes?: string;
  branchId?: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const parsed = createCashCloseSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Datos inválidos para cierre de caja",
      };
    }

    const orgFilter = tenantWhere(tenant);
    const effectiveBranchId = parsed.data.branchId || tenant.branchId || null;

    const result = await prisma.$transaction(async (tx) => {
      const lastClose = await tx.cashClose.findFirst({
        where: {
          ...orgFilter,
          ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
        },
        orderBy: { periodEnd: "desc" },
        select: { periodEnd: true },
      });

      const periodEnd = new Date();
      const todayStart = new Date(
        periodEnd.getFullYear(),
        periodEnd.getMonth(),
        periodEnd.getDate()
      );
      const periodStart = lastClose?.periodEnd ?? todayStart;

      const [openPayments, openProductSales, expenses] = await Promise.all([
        tx.payment.findMany({
          where: {
            ...orgFilter,
            ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
            cashCloseId: null,
            status: { in: ["COMPLETED", "PARTIAL"] },
          },
          select: { id: true, amount: true, method: true, organizationId: true },
        }),
        tx.productSale.findMany({
          where: {
            ...orgFilter,
            ...(effectiveBranchId ? { branchId: effectiveBranchId } : {}),
            cashCloseId: null,
          },
          select: { id: true, total: true, method: true, organizationId: true },
        }),
        tx.expense.findMany({
          where: {
            ...orgFilter,
            status: "COMPLETED",
            date: { gte: periodStart, lte: periodEnd },
          },
          select: { amount: true },
        }),
      ]);

      const orgId =
        resolveOrganizationId(tenant, openPayments) ??
        openProductSales.find((s) => s.organizationId)?.organizationId ??
        null;
      if (!orgId) {
        throw new Error("No se encontró organización activa para registrar el cierre");
      }

      const totals = summarizeUnclosedPayments([
        ...openPayments,
        ...openProductSales.map((s) => ({ amount: s.total, method: s.method })),
      ]);
      const expensesTotal = roundCurrency(
        expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0)
      );
      const openingCash = roundCurrency(parsed.data.openingCash);
      const countedCash = roundCurrency(parsed.data.countedCash);
      const { expectedCash, difference } = computeCashCloseTotals({
        openingCash,
        cashTotal: totals.cashTotal,
        expensesTotal,
        countedCash,
      });

      const close = await tx.cashClose.create({
        data: {
          organizationId: orgId,
          branchId: effectiveBranchId,
          closedById: tenant.user.id,
          periodStart,
          periodEnd,
          cashTotal: totals.cashTotal,
          cardTotal: totals.cardTotal,
          transferTotal: totals.transferTotal,
          yapePlinTotal: totals.yapePlinTotal,
          expensesTotal,
          openingCash,
          countedCash,
          expectedCash,
          difference,
          notes: parsed.data.notes || null,
        },
      });

      if (openPayments.length > 0) {
        await tx.payment.updateMany({
          where: { id: { in: openPayments.map((p) => p.id) } },
          data: { cashCloseId: close.id },
        });
      }

      if (openProductSales.length > 0) {
        await tx.productSale.updateMany({
          where: { id: { in: openProductSales.map((s) => s.id) } },
          data: { cashCloseId: close.id },
        });
      }

      return {
        close,
        linkedPaymentsCount: openPayments.length + openProductSales.length,
      };
    });

    revalidatePath("/payments");

    await createAuditLog({
      action: "CASH_CLOSE_CREATE",
      entity: "CashClose",
      entityId: result.close.id,
      newData: {
        expectedCash: Number(result.close.expectedCash),
        countedCash: Number(result.close.countedCash),
        difference: Number(result.close.difference),
        linkedPaymentsCount: result.linkedPaymentsCount,
      },
    });

    return { success: true, data: serialize(result.close) };
  } catch (error) {
    console.error("[createCashCloseAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al registrar cierre de caja",
    };
  }
}

export async function getCashCloseHistoryAction(limit = 15) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const closes = await prisma.cashClose.findMany({
      where: { ...tenantWhere(tenant) },
      orderBy: { createdAt: "desc" },
      take: Math.min(Math.max(1, limit), 50),
      include: {
        closedBy: { select: { id: true, name: true, email: true } },
        _count: { select: { payments: true } },
      },
    });

    return { success: true, data: serialize(closes) };
  } catch (error) {
    console.error("[getCashCloseHistoryAction] Error:", error);
    return { success: false, error: "Error al cargar historial de cierres" };
  }
}
