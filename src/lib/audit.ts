import { prisma, Prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/security";
import { headers } from "next/headers";

/**
 * Registra una acción en el log de auditoría del sistema
 */
export async function createAuditLog(params: {
  action: string;
  entity: string;
  entityId?: string;
  oldData?: Record<string, unknown> | Prisma.InputJsonValue | null;
  newData?: Record<string, unknown> | Prisma.InputJsonValue | null;
}) {
  try {
    const session = await getServerSession();

    if (!session?.user) {
      console.warn("Intento de crear AuditLog sin sesión activa");
      return null;
    }

    const headerList = await headers();
    const ipAddress = headerList.get("x-forwarded-for") || "unknown";

    const log = await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        organizationId: session.user.organizationId ?? null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        oldData: (params.oldData ?? undefined) as Prisma.InputJsonValue | undefined,
        newData: (params.newData ?? undefined) as Prisma.InputJsonValue | undefined,
        ipAddress: ipAddress,
      },
    });

    return log;
  } catch (error) {
    console.error("Error al crear AuditLog:", error);
    return null;
  }
}
