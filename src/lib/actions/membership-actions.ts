"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { serialize } from "@/lib/utils";
import { sendEmailWithLog } from "@/lib/email";
import { WelcomeEmail } from "@/components/emails/WelcomeEmail";
import { addDays, differenceInCalendarDays, format } from "date-fns";
import { es } from "date-fns/locale";
import { getConfig } from "@/lib/config";
import React from "react";
import { requireTenant, tenantWhere } from "@/lib/security";
import { createAuditLog } from "@/lib/audit";
import { nextInvoiceNumber } from "@/lib/invoice-sequence";
import type { PaymentMethod } from "@prisma/client";

const VALID_METHODS: ReadonlySet<string> = new Set([
  "CASH",
  "CARD",
  "TRANSFER",
  "YAPE",
  "PLIN",
  "CULQI",
  "MERCADOPAGO",
]);

function toPaymentMethod(raw: string): PaymentMethod {
  const upper = raw.trim().toUpperCase();
  return (VALID_METHODS.has(upper) ? upper : "CASH") as PaymentMethod;
}

export async function renewMembershipAction(data: {
  memberId: string;
  planId: string;
  paymentMethod?: string;
  startMode?: "AUTO" | "TODAY";
  discount?: number;
  amountPaid?: number;
  notes?: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);

    const membership = await prisma.$transaction(async (tx) => {
      const member = await tx.member.findFirst({
        where: { id: data.memberId, ...orgFilter },
        select: { id: true, organizationId: true, branchId: true },
      });
      if (!member) {
        throw new Error("Socio no encontrado en tu organización");
      }

      // 1. Get the plan to calculate dates
      const plan = await tx.plan.findFirst({
        where: { id: data.planId, ...orgFilter },
      });

      if (!plan) {
        throw new Error("Plan no encontrado");
      }

      const orgId = member.organizationId ?? tenant.organizationId ?? null;

      // 2. Check for active membership to handle early renewals gracefully
      const activeMembership = await tx.membership.findFirst({
        where: {
          memberId: data.memberId,
          status: "ACTIVE",
        },
        orderBy: { endDate: "desc" },
      });

      const now = new Date();
      const startMode = data.startMode ?? "AUTO";
      let startDate = new Date(now);

      if (startMode === "AUTO" && activeMembership && activeMembership.endDate > now) {
        // Start exactly when the current active membership ends
        startDate = new Date(activeMembership.endDate);
      }

      const endDate = new Date(startDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
      const rawPrice = Number(plan.price);
      const discount = Math.max(0, Number(data.discount || 0));
      const netPrice = Math.max(0, Number((rawPrice - discount).toFixed(2)));

      // Expire any active memberships for this member before creating the new one
      await tx.membership.updateMany({
        where: {
          memberId: data.memberId,
          status: "ACTIVE",
        },
        data: {
          status: "EXPIRED",
        },
      });

      // 3. Create the new membership
      const newMembership = await tx.membership.create({
        data: {
          memberId: data.memberId,
          planId: data.planId,
          startDate,
          endDate,
          status: "ACTIVE",
          price: netPrice,
          remainingSessions: plan.totalSessions ?? null,
          notes: data.notes || null,
        },
        include: {
          plan: true,
          member: true,
        },
      });

      // 4. Register payment if method is provided
      if (data.paymentMethod) {
        const invoiceNumber = await nextInvoiceNumber(tx, orgId);
        const paid =
          data.amountPaid !== undefined
            ? Math.min(netPrice, Math.max(0, Number(data.amountPaid)))
            : netPrice;
        const balanceRemaining = Math.max(0, Number((netPrice - paid).toFixed(2)));
        const paymentStatus = balanceRemaining > 0 ? "PARTIAL" : "COMPLETED";

        await tx.payment.create({
          data: {
            memberId: data.memberId,
            membershipId: newMembership.id,
            amount: paid,
            amountDue: netPrice,
            balanceRemaining,
            method: toPaymentMethod(data.paymentMethod),
            status: paymentStatus,
            invoiceNumber,
            paidAt: new Date(),
            createdById: tenant.user.id,
            organizationId: orgId,
            branchId: member.branchId ?? tenant.branchId ?? null,
          },
        });
      }

      // 5. Ensure the member status is ACTIVE
      await tx.member.update({
        where: { id: data.memberId },
        data: { status: "ACTIVE" },
      });

      return newMembership;
    });

    await createAuditLog({
      action: "RENEW_MEMBERSHIP",
      entity: "Membership",
      entityId: membership.id,
      newData: {
        memberId: data.memberId,
        planId: data.planId,
        paymentMethod: data.paymentMethod,
        startDate: membership.startDate,
        endDate: membership.endDate,
      },
    });

    // 6. Send Welcome/Renewal Email
    try {
      const [gymName, gymLogo] = await Promise.all([
        getConfig("GYM_NAME"),
        getConfig("GYM_LOGO"),
      ]);

      if (membership.member.email) {
        await sendEmailWithLog({
          to: membership.member.email,
          subject: `¡Membresía Activa: ${membership.plan.name}!`,
          react: React.createElement(WelcomeEmail, {
            memberName: membership.member.fullName,
            planName: membership.plan.name,
            startDate: format(membership.startDate, "PPP", { locale: es }),
            endDate: format(membership.endDate, "PPP", { locale: es }),
            qrCodeUrl: membership.member.qrCode || undefined,
            gymName: gymName || undefined,
            gymLogo: gymLogo || undefined,
          }),
          text: `Hola ${membership.member.fullName}, tu membresía ${membership.plan.name} está activa desde el ${format(membership.startDate, "PPP", { locale: es })} hasta el ${format(membership.endDate, "PPP", { locale: es })}.`
        }, data.memberId, "SUCCESS");
      }
    } catch (emailError) {
      console.error("Error sending welcome email:", emailError);
    }

    revalidatePath("/members");
    revalidatePath("/memberships");
    revalidatePath("/payments");

    return { success: true, data: serialize(membership) };
  } catch (error: unknown) {
    console.error("Error renewing membership:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al renovar la membresía",
    };
  }
}

export async function freezeMembershipAction(membershipId: string, reason?: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);

    const updated = await prisma.$transaction(async (tx) => {
      const membership = await tx.membership.findFirst({
        where: { id: membershipId, member: orgFilter },
        include: { plan: true },
      });

      if (!membership) {
        throw new Error("Membresía no encontrada en tu organización");
      }
      if (membership.status !== "ACTIVE") {
        throw new Error("Solo se pueden congelar membresías activas");
      }
      if (membership.plan.maxFreezeDays <= 0) {
        throw new Error("Este plan no permite congelamiento");
      }
      if (membership.frozenDays >= membership.plan.maxFreezeDays) {
        throw new Error(
          `El socio ya agotó sus ${membership.plan.maxFreezeDays} días de congelamiento`
        );
      }

      const now = new Date();
      const result = await tx.membership.update({
        where: { id: membership.id },
        data: { status: "FROZEN", frozenAt: now },
      });

      await tx.membershipFreeze.create({
        data: {
          membershipId: membership.id,
          startDate: now,
          reason: reason?.trim() || null,
          createdById: tenant.user.id,
        },
      });

      return result;
    });

    await createAuditLog({
      action: "MEMBERSHIP_FREEZE",
      entity: "Membership",
      entityId: updated.id,
      newData: { reason: reason?.trim() || null, frozenAt: updated.frozenAt },
    });

    revalidatePath("/members");
    revalidatePath(`/members/${updated.memberId}`);
    revalidatePath("/memberships");

    return { success: true, data: serialize(updated) };
  } catch (error) {
    console.error("[freezeMembershipAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al congelar la membresía",
    };
  }
}

export async function unfreezeMembershipAction(membershipId: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);

    const txResult = await prisma.$transaction(async (tx) => {
      const membership = await tx.membership.findFirst({
        where: { id: membershipId, member: orgFilter },
        include: { plan: true },
      });

      if (!membership) {
        throw new Error("Membresía no encontrada en tu organización");
      }
      if (membership.status !== "FROZEN") {
        throw new Error("La membresía no se encuentra congelada");
      }

      const now = new Date();
      const openFreeze = await tx.membershipFreeze.findFirst({
        where: { membershipId: membership.id, endDate: null },
        orderBy: { startDate: "desc" },
      });

      const freezeStart = openFreeze?.startDate ?? membership.frozenAt ?? now;
      const elapsedDays = Math.max(1, differenceInCalendarDays(now, freezeStart));
      const remainingAllowed = Math.max(
        0,
        membership.plan.maxFreezeDays - membership.frozenDays
      );
      const daysGranted = Math.min(elapsedDays, remainingAllowed);

      const newEndDate = addDays(membership.endDate, daysGranted);
      const updated = await tx.membership.update({
        where: { id: membership.id },
        data: {
          status: "ACTIVE",
          frozenAt: null,
          frozenDays: membership.frozenDays + daysGranted,
          endDate: newEndDate,
        },
      });

      if (openFreeze) {
        await tx.membershipFreeze.update({
          where: { id: openFreeze.id },
          data: { endDate: now, daysUsed: daysGranted },
        });
      }

      return { updated, daysGranted };
    });

    await createAuditLog({
      action: "MEMBERSHIP_UNFREEZE",
      entity: "Membership",
      entityId: txResult.updated.id,
      newData: {
        daysGranted: txResult.daysGranted,
        newEndDate: txResult.updated.endDate,
      },
    });

    revalidatePath("/members");
    revalidatePath(`/members/${txResult.updated.memberId}`);
    revalidatePath("/memberships");

    return {
      success: true,
      data: serialize(txResult.updated),
      daysGranted: txResult.daysGranted,
    };
  } catch (error) {
    console.error("[unfreezeMembershipAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al reactivar la membresía",
    };
  }
}


