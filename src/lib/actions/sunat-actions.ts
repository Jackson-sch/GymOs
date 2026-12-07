"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTenant, tenantWhere } from "@/lib/security";
import { createAuditLog } from "@/lib/audit";
import { getConfigMap } from "@/lib/config";
import { serialize } from "@/lib/utils";
import {
  computeIgvBreakdown,
  formatSunatDocumentNumber,
  validateSunatCustomerDoc,
} from "@/lib/sunat-billing";

const issueDocSchema = z.object({
  paymentId: z.string().optional(),
  productSaleId: z.string().optional(),
  docType: z.enum(["BOLETA", "FACTURA"]),
  customerDocType: z.string().trim().min(1),
  customerDocNumber: z.string().trim().min(8),
  customerName: z.string().trim().min(2, "Razón social o nombre requerido"),
});

export async function issueElectronicDocumentAction(input: {
  paymentId?: string;
  productSaleId?: string;
  docType: "BOLETA" | "FACTURA";
  customerDocType: string;
  customerDocNumber: string;
  customerName: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const parsed = issueDocSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Datos de comprobante inválidos",
      };
    }

    const docCheck = validateSunatCustomerDoc(
      parsed.data.docType,
      parsed.data.customerDocNumber
    );
    if (!docCheck.valid) {
      return { success: false, error: docCheck.error || "Documento inválido" };
    }

    if (!parsed.data.paymentId && !parsed.data.productSaleId) {
      return { success: false, error: "Debes vincular un pago o una venta POS" };
    }

    const orgFilter = tenantWhere(tenant);
    let orgId = tenant.organizationId ?? null;
    let sourceTotal = 0;

    if (parsed.data.paymentId) {
      const payment = await prisma.payment.findFirst({
        where: { id: parsed.data.paymentId, ...orgFilter },
        select: { id: true, amount: true, organizationId: true, status: true },
      });
      if (!payment) {
        return { success: false, error: "Pago no encontrado en tu organización" };
      }
      if (payment.status === "REFUNDED") {
        return { success: false, error: "No se puede emitir CPE de un pago reembolsado" };
      }
      orgId = payment.organizationId ?? orgId;
      sourceTotal = Number(payment.amount);
    } else if (parsed.data.productSaleId) {
      const sale = await prisma.productSale.findFirst({
        where: { id: parsed.data.productSaleId, ...orgFilter },
        select: { id: true, total: true, organizationId: true },
      });
      if (!sale) {
        return { success: false, error: "Venta POS no encontrada en tu organización" };
      }
      orgId = sale.organizationId ?? orgId;
      sourceTotal = Number(sale.total);
    }

    if (!orgId) {
      return { success: false, error: "Organización requerida para emitir CPE" };
    }

    const configs = await getConfigMap([
      "SUNAT_BOLETA_SERIES",
      "SUNAT_FACTURA_SERIES",
      "SUNAT_OSE_URL",
      "SUNAT_OSE_TOKEN",
    ]);

    const series =
      parsed.data.docType === "FACTURA"
        ? (configs["SUNAT_FACTURA_SERIES"] || "F001").trim().toUpperCase()
        : (configs["SUNAT_BOLETA_SERIES"] || "B001").trim().toUpperCase();

    const breakdown = computeIgvBreakdown(sourceTotal);

    const createdDoc = await prisma.$transaction(async (tx) => {
      const lastDoc = await tx.electronicDocument.findFirst({
        where: { organizationId: orgId!, series },
        orderBy: { correlative: "desc" },
        select: { correlative: true },
      });

      const nextCorrelative = (lastDoc?.correlative ?? 0) + 1;
      const fullNumber = formatSunatDocumentNumber(series, nextCorrelative);

      return await tx.electronicDocument.create({
        data: {
          organizationId: orgId!,
          paymentId: parsed.data.paymentId ?? null,
          productSaleId: parsed.data.productSaleId ?? null,
          docType: parsed.data.docType,
          series,
          correlative: nextCorrelative,
          fullNumber,
          customerDocType: parsed.data.customerDocType,
          customerDocNumber: parsed.data.customerDocNumber.trim(),
          customerName: parsed.data.customerName.trim(),
          subtotal: breakdown.subtotal,
          igv: breakdown.igv,
          total: breakdown.total,
          status: "PENDING",
        },
      });
    });

    const oseUrl = configs["SUNAT_OSE_URL"]?.trim();
    const oseToken = configs["SUNAT_OSE_TOKEN"]?.trim();

    let finalDoc = createdDoc;
    if (oseUrl && oseToken) {
      try {
        const oseRes = await fetch(oseUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${oseToken}`,
          },
          body: JSON.stringify({
            docType: createdDoc.docType,
            series: createdDoc.series,
            correlative: createdDoc.correlative,
            fullNumber: createdDoc.fullNumber,
            customerDocType: createdDoc.customerDocType,
            customerDocNumber: createdDoc.customerDocNumber,
            customerName: createdDoc.customerName,
            subtotal: Number(createdDoc.subtotal),
            igv: Number(createdDoc.igv),
            total: Number(createdDoc.total),
          }),
          signal: AbortSignal.timeout(8000),
        });

        const oseJson = await oseRes.json().catch(() => ({}));
        finalDoc = await prisma.electronicDocument.update({
          where: { id: createdDoc.id },
          data: {
            oseProvider: "OSE_HTTP",
            status: oseRes.ok ? "ACCEPTED" : "REJECTED",
            externalId: oseJson?.id ? String(oseJson.id) : null,
            cdrCode: oseJson?.cdrCode ? String(oseJson.cdrCode) : oseRes.ok ? "0" : String(oseRes.status),
            cdrDescription:
              oseJson?.message ||
              (oseRes.ok ? "Aceptado por OSE/PSE" : `Error OSE HTTP ${oseRes.status}`),
            pdfUrl: oseJson?.pdfUrl || null,
            xmlUrl: oseJson?.xmlUrl || null,
          },
        });
      } catch (err) {
        finalDoc = await prisma.electronicDocument.update({
          where: { id: createdDoc.id },
          data: {
            oseProvider: "OSE_HTTP",
            status: "REJECTED",
            cdrDescription:
              err instanceof Error ? `Error conexión OSE: ${err.message}` : "Timeout OSE",
          },
        });
      }
    } else {
      finalDoc = await prisma.electronicDocument.update({
        where: { id: createdDoc.id },
        data: {
          oseProvider: "SANDBOX_SIMULATED",
          status: "ACCEPTED",
          cdrCode: "0",
          cdrDescription:
            "Aceptado en modo pruebas (configura SUNAT_OSE_URL en Settings para envío real)",
        },
      });
    }

    await createAuditLog({
      action: "SUNAT_DOC_ISSUE",
      entity: "ElectronicDocument",
      entityId: finalDoc.id,
      newData: {
        fullNumber: finalDoc.fullNumber,
        docType: finalDoc.docType,
        total: Number(finalDoc.total),
        status: finalDoc.status,
      },
    });

    revalidatePath("/payments");
    revalidatePath("/pos");
    return { success: true, data: serialize(finalDoc) };
  } catch (error) {
    console.error("[issueElectronicDocumentAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al emitir comprobante SUNAT",
    };
  }
}

export async function listElectronicDocumentsAction(limit = 30) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const docs = await prisma.electronicDocument.findMany({
      where: tenantWhere(tenant),
      orderBy: { issuedAt: "desc" },
      take: Math.min(100, Math.max(1, limit)),
    });
    return { success: true, data: serialize(docs) };
  } catch (error) {
    console.error("[listElectronicDocumentsAction] Error:", error);
    return { success: false, error: "Error al listar comprobantes electrónicos" };
  }
}

export async function voidElectronicDocumentAction(id: string, reason: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const cleanReason = reason.trim();
    if (cleanReason.length < 3) {
      return { success: false, error: "Ingresa un motivo de anulación válido" };
    }

    const existing = await prisma.electronicDocument.findFirst({
      where: { id, ...tenantWhere(tenant) },
    });
    if (!existing) {
      return { success: false, error: "Comprobante electrónico no encontrado" };
    }
    if (existing.status === "VOIDED") {
      return { success: false, error: "El comprobante ya fue anulado" };
    }

    const updated = await prisma.electronicDocument.update({
      where: { id: existing.id },
      data: {
        status: "VOIDED",
        cdrDescription: `Anulado: ${cleanReason}`,
      },
    });

    await createAuditLog({
      action: "SUNAT_DOC_VOID",
      entity: "ElectronicDocument",
      entityId: existing.id,
      newData: { fullNumber: existing.fullNumber, reason: cleanReason },
    });

    revalidatePath("/payments");
    return { success: true, data: serialize(updated) };
  } catch (error) {
    console.error("[voidElectronicDocumentAction] Error:", error);
    return { success: false, error: "Error al anular comprobante" };
  }
}
