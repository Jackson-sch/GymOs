"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { PaymentMethod, StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenant, tenantWhere } from "@/lib/security";
import { createAuditLog } from "@/lib/audit";
import { serialize } from "@/lib/utils";
import { nextInvoiceNumber, roundCurrency } from "@/lib/invoice-sequence";
import { computeStockAfterMovement } from "@/lib/pos-utils";

const VALID_METHODS = new Set<string>([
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

const createProductSchema = z.object({
  name: z.string().trim().min(2, "Nombre del producto requerido"),
  category: z.string().trim().min(1).default("SUPPLEMENTS"),
  sku: z.string().trim().optional(),
  price: z.coerce.number().positive("El precio debe ser mayor a 0"),
  cost: z.coerce.number().min(0).optional(),
  stock: z.coerce.number().int().min(0).default(0),
  minStock: z.coerce.number().int().min(0).default(5),
});

const adjustStockSchema = z.object({
  productId: z.string().min(1),
  type: z.enum(["IN", "OUT", "ADJUSTMENT"]),
  quantity: z.coerce.number().int().min(0),
  reason: z.string().trim().max(250).optional(),
});

const posSaleSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().positive("Cantidad debe ser mayor a 0"),
      })
    )
    .min(1, "Agrega al menos un producto al carrito"),
  method: z.string().min(1),
  memberId: z.string().optional(),
  reference: z.string().trim().optional(),
});

export async function getPosDataAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const orgFilter = tenantWhere(tenant);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [products, sales, members] = await Promise.all([
      prisma.product.findMany({
        where: { ...orgFilter, isActive: true },
        orderBy: { name: "asc" },
      }),
      prisma.productSale.findMany({
        where: orgFilter,
        orderBy: { soldAt: "desc" },
        take: 40,
        include: {
          member: { select: { id: true, fullName: true } },
          soldBy: { select: { id: true, name: true } },
          items: { include: { product: { select: { id: true, name: true } } } },
        },
      }),
      prisma.member.findMany({
        where: { ...orgFilter, status: "ACTIVE" },
        orderBy: { fullName: "asc" },
        select: { id: true, fullName: true, dni: true },
        take: 250,
      }),
    ]);

    const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
    const todaySales = sales.filter((s) => s.soldAt >= todayStart);
    const todayTotal = roundCurrency(
      todaySales.reduce((acc, s) => acc + Number(s.total || 0), 0)
    );

    return {
      success: true,
      data: {
        products: serialize(products),
        sales: serialize(sales),
        members: serialize(members),
        kpis: {
          productCount: products.length,
          lowStockCount,
          todaySalesCount: todaySales.length,
          todayTotal,
        },
      },
    };
  } catch (error) {
    console.error("[getPosDataAction] Error:", error);
    return { success: false, error: "Error al cargar punto de venta" };
  }
}

export async function createProductAction(input: {
  name: string;
  category: string;
  sku?: string;
  price: number | string;
  cost?: number | string;
  stock: number | string;
  minStock?: number | string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    if (!tenant.organizationId) {
      return { success: false, error: "Organización requerida para crear productos" };
    }

    const parsed = createProductSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Datos inválidos",
      };
    }

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          organizationId: tenant.organizationId!,
          branchId: tenant.branchId ?? null,
          name: parsed.data.name,
          category: parsed.data.category,
          sku: parsed.data.sku || null,
          price: roundCurrency(parsed.data.price),
          cost: parsed.data.cost != null ? roundCurrency(parsed.data.cost) : null,
          stock: parsed.data.stock,
          minStock: parsed.data.minStock,
        },
      });

      if (parsed.data.stock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: created.id,
            organizationId: tenant.organizationId!,
            type: "IN",
            quantity: parsed.data.stock,
            reason: "Stock inicial",
            createdById: tenant.user.id,
          },
        });
      }

      return created;
    });

    await createAuditLog({
      action: "PRODUCT_CREATE",
      entity: "Product",
      entityId: product.id,
      newData: { name: product.name, price: Number(product.price), stock: product.stock },
    });

    revalidatePath("/pos");
    return { success: true, data: serialize(product) };
  } catch (error) {
    console.error("[createProductAction] Error:", error);
    return { success: false, error: "Error al crear producto" };
  }
}

export async function adjustStockAction(input: {
  productId: string;
  type: "IN" | "OUT" | "ADJUSTMENT";
  quantity: number | string;
  reason?: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const parsed = adjustStockSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Datos de ajuste inválidos" };
    }

    const existing = await prisma.product.findFirst({
      where: { id: parsed.data.productId, ...tenantWhere(tenant) },
    });
    if (!existing) {
      return { success: false, error: "Producto no encontrado" };
    }

    const nextStock = computeStockAfterMovement(
      existing.stock,
      parsed.data.type,
      parsed.data.quantity
    );

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id: existing.id },
        data: { stock: nextStock },
      });

      await tx.stockMovement.create({
        data: {
          productId: existing.id,
          organizationId: existing.organizationId,
          type: parsed.data.type as StockMovementType,
          quantity: parsed.data.quantity,
          reason: parsed.data.reason || "Ajuste manual de stock",
          createdById: tenant.user.id,
        },
      });

      return prod;
    });

    await createAuditLog({
      action: "STOCK_ADJUST",
      entity: "Product",
      entityId: existing.id,
      oldData: { stock: existing.stock },
      newData: { stock: nextStock, type: parsed.data.type },
    });

    revalidatePath("/pos");
    return { success: true, data: serialize(updated) };
  } catch (error) {
    console.error("[adjustStockAction] Error:", error);
    return { success: false, error: "Error al ajustar inventario" };
  }
}

export async function createPosSaleAction(input: {
  items: Array<{ productId: string; quantity: number }>;
  method: string;
  memberId?: string;
  reference?: string;
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "RECEPTIONIST"]);
    const parsed = posSaleSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Venta inválida",
      };
    }

    const orgFilter = tenantWhere(tenant);
    const paymentMethod = toPaymentMethod(parsed.data.method);

    const sale = await prisma.$transaction(async (tx) => {
      const productIds = parsed.data.items.map((i) => i.productId);
      const dbProducts = await tx.product.findMany({
        where: { id: { in: productIds }, ...orgFilter, isActive: true },
      });
      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      let orgId = tenant.organizationId ?? dbProducts[0]?.organizationId ?? null;
      if (!orgId) {
        throw new Error("Organización requerida para procesar venta POS");
      }

      let saleTotal = 0;
      const lineItems: Array<{
        productId: string;
        quantity: number;
        unitPrice: number;
        subtotal: number;
        currentStock: number;
      }> = [];

      for (const reqItem of parsed.data.items) {
        const product = productMap.get(reqItem.productId);
        if (!product) {
          throw new Error("Uno de los productos ya no está disponible");
        }
        if (product.stock < reqItem.quantity) {
          throw new Error(
            `Stock insuficiente para "${product.name}" (disponible: ${product.stock})`
          );
        }
        const unitPrice = roundCurrency(Number(product.price));
        const subtotal = roundCurrency(unitPrice * reqItem.quantity);
        saleTotal = roundCurrency(saleTotal + subtotal);
        orgId = product.organizationId;

        lineItems.push({
          productId: product.id,
          quantity: reqItem.quantity,
          unitPrice,
          subtotal,
          currentStock: product.stock,
        });
      }

      const receiptNumber = await nextInvoiceNumber(tx, orgId, "POS");

      const createdSale = await tx.productSale.create({
        data: {
          organizationId: orgId,
          branchId: tenant.branchId ?? null,
          memberId:
            parsed.data.memberId && parsed.data.memberId !== "none"
              ? parsed.data.memberId
              : null,
          soldById: tenant.user.id,
          total: saleTotal,
          method: paymentMethod,
          reference: parsed.data.reference || null,
          receiptNumber,
          items: {
            create: lineItems.map((li) => ({
              productId: li.productId,
              quantity: li.quantity,
              unitPrice: li.unitPrice,
              subtotal: li.subtotal,
            })),
          },
        },
      });

      for (const li of lineItems) {
        await tx.product.update({
          where: { id: li.productId },
          data: { stock: { decrement: li.quantity } },
        });

        await tx.stockMovement.create({
          data: {
            productId: li.productId,
            organizationId: orgId,
            type: "SALE",
            quantity: li.quantity,
            reason: `Venta POS ${receiptNumber}`,
            createdById: tenant.user.id,
          },
        });
      }

      return createdSale;
    });

    await createAuditLog({
      action: "POS_SALE_CREATE",
      entity: "ProductSale",
      entityId: sale.id,
      newData: {
        receiptNumber: sale.receiptNumber,
        total: Number(sale.total),
        method: sale.method,
      },
    });

    revalidatePath("/pos");
    revalidatePath("/payments");
    return { success: true, data: serialize(sale) };
  } catch (error) {
    console.error("[createPosSaleAction] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al registrar venta POS",
    };
  }
}
