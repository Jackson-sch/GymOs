"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTenant, tenantWhere } from "@/lib/security";
import { createAuditLog } from "@/lib/audit";
import { serialize } from "@/lib/utils";
import {
  generateApiKeyMaterial,
  generateWebhookSecret,
  signWebhookPayload,
} from "@/lib/api-key-utils";

const createApiKeySchema = z.object({
  name: z.string().trim().min(2, "Ingresa un nombre descriptivo para la API Key"),
  environment: z.enum(["PRODUCTION", "SANDBOX"]).default("PRODUCTION"),
  scopes: z.array(z.string().trim().min(1)).default([]),
});

const createWebhookSchema = z.object({
  url: z.string().trim().url("Ingresa una URL válida (http:// o https://)"),
  events: z.array(z.string().trim().min(1)).min(1, "Selecciona al menos un evento"),
});

export async function listApiKeysAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const keys = await prisma.apiKey.findMany({
      where: {
        ...tenantWhere(tenant),
        revokedAt: null,
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        scopes: true,
        lastUsedAt: true,
        createdAt: true,
      },
    });

    return { success: true, data: serialize(keys) };
  } catch (error) {
    console.error("[listApiKeysAction] Error:", error);
    return { success: false, error: "Error al cargar API Keys" };
  }
}

export async function createApiKeyAction(input: {
  name: string;
  environment: "PRODUCTION" | "SANDBOX";
  scopes: string[];
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    if (!tenant.organizationId) {
      return {
        success: false,
        error: "Se requiere una organización activa para emitir API Keys",
      };
    }

    const parsed = createApiKeySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Datos inválidos",
      };
    }

    const { rawKey, keyHash, keyPrefix } = generateApiKeyMaterial(parsed.data.environment);

    const created = await prisma.apiKey.create({
      data: {
        organizationId: tenant.organizationId,
        name: parsed.data.name,
        keyHash,
        keyPrefix,
        scopes: parsed.data.scopes,
        createdById: tenant.user.id,
      },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        scopes: true,
        lastUsedAt: true,
        createdAt: true,
      },
    });

    await createAuditLog({
      action: "API_KEY_CREATE",
      entity: "ApiKey",
      entityId: created.id,
      newData: {
        name: created.name,
        keyPrefix: created.keyPrefix,
        scopes: created.scopes,
      },
    });

    revalidatePath("/settings");
    return { success: true, data: serialize(created), rawKey };
  } catch (error) {
    console.error("[createApiKeyAction] Error:", error);
    return { success: false, error: "Error al generar la API Key" };
  }
}

export async function revokeApiKeyAction(id: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existing = await prisma.apiKey.findFirst({
      where: { id, ...tenantWhere(tenant), revokedAt: null },
      select: { id: true, name: true, keyPrefix: true },
    });

    if (!existing) {
      return { success: false, error: "API Key no encontrada o ya revocada" };
    }

    await prisma.apiKey.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });

    await createAuditLog({
      action: "API_KEY_REVOKE",
      entity: "ApiKey",
      entityId: existing.id,
      newData: { name: existing.name, keyPrefix: existing.keyPrefix },
    });

    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    console.error("[revokeApiKeyAction] Error:", error);
    return { success: false, error: "Error al revocar la API Key" };
  }
}

export async function listWebhookEndpointsAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const endpoints = await prisma.webhookEndpoint.findMany({
      where: tenantWhere(tenant),
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        url: true,
        events: true,
        isActive: true,
        lastDeliveryAt: true,
        failureCount: true,
        createdAt: true,
      },
    });

    return { success: true, data: serialize(endpoints) };
  } catch (error) {
    console.error("[listWebhookEndpointsAction] Error:", error);
    return { success: false, error: "Error al cargar webhooks" };
  }
}

export async function createWebhookEndpointAction(input: {
  url: string;
  events: string[];
}) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    if (!tenant.organizationId) {
      return {
        success: false,
        error: "Se requiere una organización activa para registrar webhooks",
      };
    }

    const parsed = createWebhookSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Datos de webhook inválidos",
      };
    }

    const secret = generateWebhookSecret();
    const created = await prisma.webhookEndpoint.create({
      data: {
        organizationId: tenant.organizationId,
        url: parsed.data.url,
        secret,
        events: parsed.data.events,
        isActive: true,
      },
      select: {
        id: true,
        url: true,
        events: true,
        isActive: true,
        lastDeliveryAt: true,
        failureCount: true,
        createdAt: true,
      },
    });

    await createAuditLog({
      action: "WEBHOOK_CREATE",
      entity: "WebhookEndpoint",
      entityId: created.id,
      newData: { url: created.url, events: created.events },
    });

    revalidatePath("/settings");
    return { success: true, data: serialize(created) };
  } catch (error) {
    console.error("[createWebhookEndpointAction] Error:", error);
    return { success: false, error: "Error al registrar webhook" };
  }
}

export async function deleteWebhookEndpointAction(id: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existing = await prisma.webhookEndpoint.findFirst({
      where: { id, ...tenantWhere(tenant) },
      select: { id: true, url: true },
    });

    if (!existing) {
      return { success: false, error: "Webhook no encontrado" };
    }

    await prisma.webhookEndpoint.delete({ where: { id: existing.id } });

    await createAuditLog({
      action: "WEBHOOK_DELETE",
      entity: "WebhookEndpoint",
      entityId: existing.id,
      oldData: { url: existing.url },
    });

    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    console.error("[deleteWebhookEndpointAction] Error:", error);
    return { success: false, error: "Error al eliminar webhook" };
  }
}

export async function testWebhookEndpointAction(id: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const endpoint = await prisma.webhookEndpoint.findFirst({
      where: { id, ...tenantWhere(tenant) },
    });

    if (!endpoint) {
      return { success: false, error: "Webhook no encontrado" };
    }

    const payload = JSON.stringify({
      event: "gymos.webhook.test",
      timestamp: new Date().toISOString(),
      organizationId: endpoint.organizationId,
      data: { message: "Prueba de conectividad desde GymOS" },
    });
    const signature = signWebhookPayload(payload, endpoint.secret);

    try {
      const response = await fetch(endpoint.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-GymOS-Signature": signature,
        },
        body: payload,
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        await prisma.webhookEndpoint.update({
          where: { id: endpoint.id },
          data: { failureCount: { increment: 1 } },
        });
        return {
          success: false,
          error: `El endpoint respondió con HTTP ${response.status}`,
        };
      }

      const updated = await prisma.webhookEndpoint.update({
        where: { id: endpoint.id },
        data: { lastDeliveryAt: new Date(), failureCount: 0 },
        select: { lastDeliveryAt: true, failureCount: true },
      });

      return {
        success: true,
        status: response.status,
        lastDeliveryAt: updated.lastDeliveryAt?.toISOString() ?? null,
      };
    } catch (fetchErr) {
      await prisma.webhookEndpoint.update({
        where: { id: endpoint.id },
        data: { failureCount: { increment: 1 } },
      });
      return {
        success: false,
        error:
          fetchErr instanceof Error
            ? `Fallo de entrega: ${fetchErr.message}`
            : "No se pudo conectar con el endpoint",
      };
    }
  } catch (error) {
    console.error("[testWebhookEndpointAction] Error:", error);
    return { success: false, error: "Error al probar webhook" };
  }
}
