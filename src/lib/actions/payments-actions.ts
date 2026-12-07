"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireTenant, tenantWhere } from "@/lib/security";
import { serialize } from "@/lib/utils";
import { createAuditLog } from "@/lib/audit";
import { sendEmailWithLog } from "@/lib/email";
import { PaymentReceiptEmail } from "@/components/emails/PaymentReceiptEmail";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { getConfig } from "@/lib/config";
import {
  computePartialPaymentState,
  nextInvoiceNumber,
  roundCurrency,
} from "@/lib/invoice-sequence";
import type { PaymentMethod } from "@prisma/client";
import React from "react";
import { z } from "zod";

const VALID_PAYMENT_METHODS: ReadonlySet<string> = new Set([
  "CASH",
  "CARD",
  "TRANSFER",
  "YAPE",
  "PLIN",
  "CULQI",
  "MERCADOPAGO",
]);

function normalizePrismaPaymentMethod(rawMethod: string): PaymentMethod {
  const upper = rawMethod.trim().toUpperCase();
  if (VALID_PAYMENT_METHODS.has(upper)) {
    return upper as PaymentMethod;
  }
  return "CASH";
}

const createPaymentSchema = z.object({
  memberId: z.string().min(1, "Socio requerido"),
  amount: z.coerce.number().positive("El monto debe ser mayor a 0"),
  method: z.string().min(1, "Método de pago requerido"),
  invoiceNumber: z.string().optional(),
  planId: z.string().optional(),
  referralTrainerId: z.string().nullable().optional(),
  reference: z.string().nullable().optional(),
  force: z.boolean().optional(),
});

const debtPaymentSchema = z.object({
  parentPaymentId: z.string().min(1, "Pago padre requerido"),
  amount: z.coerce.number().positive("El abono debe ser mayor a 0"),
  method: z.string().min(1, "Método de pago requerido"),
  reference: z.string().nullable().optional(),
});

const refundPaymentSchema = z.object({
  paymentId: z.string().min(1, "Pago requerido"),
  reason: z.string().trim().min(3, "Ingresa un motivo de al menos 3 caracteres"),
});

export async function getRecentPaymentsAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const payments = await prisma.payment.findMany({
      where: {
        ...tenantWhere(tenant),
        createdAt: { lte: new Date() },
      },
      orderBy: { createdAt: "desc" },
      include: {
        member: true,
        membership: { include: { plan: true } },
        electronicDocs: {
          orderBy: { issuedAt: "desc" },
          take: 1,
        },
      },
    });

    return { success: true, data: serialize(payments) };
  } catch (error) {
    console.error("[getRecentPaymentsAction] Error:", error);
    return { success: false, error: "Error al cargar pagos" };
  }
}

export interface PaymentInput {
  memberId: string;
  amount: string | number;
  method: PaymentMethod | string;
  invoiceNumber?: string;
  planId?: string;
  referralTrainerId?: string | null;
  reference?: string | null;
  force?: boolean;
}

export async function checkMemberPaymentStatusAction(memberId: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);
    const member = await prisma.member.findFirst({ where: { id: memberId, ...orgFilter }, select: { id: true } });
    if (!member) {
      return { success: false, data: { recentPaymentToday: null, activeMembership: null } };
    }
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [recentPaymentToday, activeMembership] = await Promise.all([
      prisma.payment.findFirst({
        where: {
          memberId,
          ...orgFilter,
          status: "COMPLETED",
          createdAt: { gte: todayStart },
        },
        orderBy: { createdAt: "desc" },
        include: { membership: { include: { plan: true } } },
      }),
      prisma.membership.findFirst({
        where: {
          memberId,
          status: "ACTIVE",
          endDate: { gt: now },
        },
        orderBy: { endDate: "desc" },
        include: { plan: true },
      }),
    ]);

    return {
      success: true,
      data: {
        recentPaymentToday: recentPaymentToday
          ? {
              id: recentPaymentToday.id,
              invoiceNumber: recentPaymentToday.invoiceNumber,
              amount: Number(recentPaymentToday.amount),
              method: recentPaymentToday.method,
              createdAt: recentPaymentToday.createdAt.toISOString(),
              planName: recentPaymentToday.membership?.plan?.name || "Cobro General",
            }
          : null,
        activeMembership: activeMembership
          ? {
              id: activeMembership.id,
              planName: activeMembership.plan?.name || "Plan Activo",
              endDate: activeMembership.endDate.toISOString(),
            }
          : null,
      },
    };
  } catch (error) {
    console.error("[checkMemberPaymentStatusAction] Error:", error);
    return { success: false, data: { recentPaymentToday: null, activeMembership: null } };
  }
}

export async function createPaymentAction(data: PaymentInput) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const parsedInput = createPaymentSchema.safeParse(data);
    if (!parsedInput.success) {
      return {
        success: false,
        error: parsedInput.error.issues[0]?.message || "Datos de pago inválidos",
      };
    }

    const input = parsedInput.data;
    const orgFilter = tenantWhere(tenant);
    const member = await prisma.member.findFirst({
      where: { id: input.memberId, ...orgFilter },
      select: { id: true, organizationId: true, branchId: true },
    });
    if (!member) {
      return { success: false, error: "Socio no encontrado en tu organización" };
    }
    const orgId = member.organizationId ?? tenant.organizationId ?? null;
    const parsedAmount = roundCurrency(input.amount);
    const normalizedMethod = normalizePrismaPaymentMethod(input.method);

    if (!input.force) {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      const duplicateToday = await prisma.payment.findFirst({
        where: {
          memberId: input.memberId,
          ...orgFilter,
          status: { in: ["COMPLETED", "PARTIAL"] },
          createdAt: { gte: todayStart },
          amount: parsedAmount,
        },
        orderBy: { createdAt: "desc" },
      });

      if (duplicateToday) {
        return {
          success: false,
          code: "DUPLICATE_PAYMENT" as const,
          error: `Ya existe un cobro idéntico registrado hoy (${duplicateToday.invoiceNumber || "Comprobante"} · S/ ${Number(duplicateToday.amount).toFixed(2)}). Marca la confirmación si deseas registrar un pago adicional.`,
        };
      }

      if (input.planId) {
        const activeMembership = await prisma.membership.findFirst({
          where: {
            memberId: input.memberId,
            status: "ACTIVE",
            endDate: { gt: now },
          },
          orderBy: { endDate: "desc" },
          include: { plan: true },
        });

        if (activeMembership) {
          return {
            success: false,
            code: "ACTIVE_MEMBERSHIP" as const,
            error: `El socio ya tiene la membresía "${activeMembership.plan?.name || "Activa"}" vigente hasta el ${format(activeMembership.endDate, "dd/MM/yyyy", { locale: es })}. Marca la confirmación si deseas reemplazarla o cobrar de nuevo.`,
          };
        }
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      let membershipId: string | null = null;
      let paymentState = {
        status: "COMPLETED" as "COMPLETED" | "PARTIAL",
        amountDue: parsedAmount,
        balanceRemaining: 0,
      };

      const invoiceNumber =
        input.invoiceNumber?.trim() || (await nextInvoiceNumber(tx, orgId));

      if (input.planId) {
        const plan = await tx.plan.findFirst({ where: { id: input.planId, ...orgFilter } });
        if (!plan) throw new Error("Plan no encontrado");

        paymentState = computePartialPaymentState(parsedAmount, Number(plan.price));

        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(startDate.getDate() + plan.durationDays);

        await tx.membership.updateMany({
          where: { memberId: input.memberId, status: "ACTIVE" },
          data: { status: "EXPIRED" },
        });

        const membership = await tx.membership.create({
          data: {
            memberId: input.memberId,
            planId: input.planId,
            startDate,
            endDate,
            status: "ACTIVE",
            price: plan.price,
            remainingSessions: plan.totalSessions ?? null,
            referralTrainerId:
              input.referralTrainerId === "none" ? null : (input.referralTrainerId ?? null),
          },
        });
        membershipId = membership.id;

        await tx.member.update({
          where: { id: input.memberId },
          data: { status: "ACTIVE" },
        });
      }

      const payment = await tx.payment.create({
        data: {
          memberId: input.memberId,
          membershipId,
          amount: parsedAmount,
          amountDue: paymentState.amountDue,
          balanceRemaining: paymentState.balanceRemaining,
          method: normalizedMethod,
          status: paymentState.status,
          reference: input.reference ?? null,
          invoiceNumber,
          paidAt: new Date(),
          createdById: tenant.user.id,
          organizationId: orgId,
          branchId: member.branchId ?? tenant.branchId ?? null,
        },
      });

      return payment;
    });

    revalidatePath("/payments");
    revalidatePath("/members");
    revalidatePath("/memberships");

    await createAuditLog({
      action: "PAYMENT_RECEIVE",
      entity: "Payment",
      entityId: result.id,
      newData: {
        memberId: input.memberId,
        amount: parsedAmount,
        method: normalizedMethod,
        status: result.status,
        balanceRemaining: Number(result.balanceRemaining),
      },
    });

    // 3. Enviar Recibo por Email
    try {
      const fullPayment = await prisma.payment.findUnique({
        where: { id: result.id },
        include: { 
          member: true,
          membership: { include: { plan: true } }
        }
      });

      if (fullPayment && fullPayment.member.email) {
        const [gymName, gymLogo] = await Promise.all([
          getConfig("GYM_NAME"),
          getConfig("GYM_LOGO"),
        ]);

        await sendEmailWithLog({
          to: fullPayment.member.email,
          subject: `Recibo de Pago: ${fullPayment.invoiceNumber}`,
          react: React.createElement(PaymentReceiptEmail, {
            memberName: fullPayment.member.fullName,
            planName: fullPayment.membership?.plan.name || "Servicio General",
            amount: `S/ ${fullPayment.amount.toFixed(2)}`,
            method: fullPayment.method,
            paidAt: format(fullPayment.paidAt || new Date(), "PPP p", { locale: es }),
            invoiceNumber: fullPayment.invoiceNumber || undefined,
            gymName: gymName || undefined,
            gymLogo: gymLogo || undefined,
          }),
          text: `Hola ${fullPayment.member.fullName}, recibimos tu pago de S/ ${fullPayment.amount.toFixed(2)} por ${fullPayment.membership?.plan.name || "el servicio"}.`
        }, fullPayment.memberId, "SUCCESS");
      }
    } catch (emailError) {
      console.error("Error sending payment receipt email:", emailError);
    }
    
    return { success: true, data: serialize(result) };
  } catch (error) {
    console.error("Error creating payment:", error);
    return { success: false, error: error instanceof Error ? error.message : "Error al registrar el pago" };
  }
}

export async function recordDebtPaymentAction(input: {
  parentPaymentId: string;
  amount: number | string;
  method: string;
  reference?: string | null;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const parsed = debtPaymentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Datos de abono inválidos",
      };
    }

    const orgFilter = tenantWhere(tenant);
    const normalizedMethod = normalizePrismaPaymentMethod(parsed.data.method);

    const txResult = await prisma.$transaction(async (tx) => {
      const parent = await tx.payment.findFirst({
        where: { id: parsed.data.parentPaymentId, ...orgFilter },
      });

      if (!parent) {
        throw new Error("Pago original no encontrado en tu organización");
      }
      if (parent.status !== "PARTIAL" || Number(parent.balanceRemaining) <= 0) {
        throw new Error("Este comprobante no tiene saldo pendiente por cobrar");
      }

      const currentBalance = roundCurrency(Number(parent.balanceRemaining));
      if (parsed.data.amount > currentBalance + 0.01) {
        throw new Error(
          `El abono (S/ ${parsed.data.amount.toFixed(2)}) excede el saldo pendiente (S/ ${currentBalance.toFixed(2)})`
        );
      }

      const payAmount = Math.min(roundCurrency(parsed.data.amount), currentBalance);
      const nextBalance = roundCurrency(Math.max(0, currentBalance - payAmount));
      const orgId = parent.organizationId ?? tenant.organizationId ?? null;
      const invoiceNumber = await nextInvoiceNumber(tx, orgId);

      const child = await tx.payment.create({
        data: {
          memberId: parent.memberId,
          membershipId: parent.membershipId,
          parentPaymentId: parent.id,
          amount: payAmount,
          amountDue: payAmount,
          balanceRemaining: 0,
          method: normalizedMethod,
          status: "COMPLETED",
          reference: parsed.data.reference ?? null,
          invoiceNumber,
          notes: `Abono a cuenta (${parent.invoiceNumber || parent.id})`,
          paidAt: new Date(),
          createdById: tenant.user.id,
          organizationId: parent.organizationId,
          branchId: parent.branchId ?? tenant.branchId ?? null,
        },
      });

      const updatedParent = await tx.payment.update({
        where: { id: parent.id },
        data: {
          balanceRemaining: nextBalance,
          status: nextBalance <= 0.009 ? "COMPLETED" : "PARTIAL",
        },
      });

      return { child, updatedParent, nextBalance, payAmount };
    });

    revalidatePath("/payments");
    revalidatePath("/members");
    revalidatePath("/memberships");

    await createAuditLog({
      action: "PAYMENT_DEBT_SETTLE",
      entity: "Payment",
      entityId: txResult.child.id,
      newData: {
        parentPaymentId: txResult.updatedParent.id,
        amount: txResult.payAmount,
        remainingBalance: txResult.nextBalance,
        method: normalizedMethod,
      },
    });

    return {
      success: true,
      data: serialize(txResult.child),
      remainingBalance: txResult.nextBalance,
    };
  } catch (error) {
    console.error("[recordDebtPaymentAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al registrar el abono",
    };
  }
}

export async function refundPaymentAction(input: {
  paymentId: string;
  reason: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const parsed = refundPaymentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Motivo de reembolso requerido",
      };
    }

    const orgFilter = tenantWhere(tenant);

    const updated = await prisma.$transaction(async (tx) => {
      const target = await tx.payment.findFirst({
        where: { id: parsed.data.paymentId, ...orgFilter },
      });

      if (!target) {
        throw new Error("Comprobante no encontrado en tu organización");
      }
      if (target.status === "REFUNDED") {
        throw new Error("Este pago ya fue reembolsado anteriormente");
      }

      const refundNote = `Reembolso: ${parsed.data.reason}`;
      const nextNotes = target.notes ? `${target.notes} | ${refundNote}` : refundNote;

      return await tx.payment.update({
        where: { id: target.id },
        data: {
          status: "REFUNDED",
          balanceRemaining: 0,
          notes: nextNotes,
        },
      });
    });

    revalidatePath("/payments");
    revalidatePath("/members");

    await createAuditLog({
      action: "PAYMENT_REFUND",
      entity: "Payment",
      entityId: updated.id,
      newData: {
        reason: parsed.data.reason,
        amount: Number(updated.amount),
      },
    });

    return { success: true, data: serialize(updated) };
  } catch (error) {
    console.error("[refundPaymentAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al reembolsar el pago",
    };
  }
}

export async function getFinancialStatsAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const stats = await prisma.payment.groupBy({
      by: ["method"],
      _sum: { amount: true },
      where: { status: { in: ["COMPLETED", "PARTIAL"] }, ...tenantWhere(tenant) },
    });

    return {
      success: true,
      data: stats.map((s) => ({ key: s.method, value: Number(s._sum.amount || 0) })),
    };
  } catch (error) {
    return { success: false, error: "Error en estadísticas" };
  }
}
