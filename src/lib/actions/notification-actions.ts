"use server";

import { prisma } from "@/lib/prisma";
import { serialize } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { getServerSession, requireTenant, tenantWhere } from "@/lib/security";
import { sendPushToUser } from "@/lib/push";

export async function getNotifications() {
  const session = await getServerSession();

  if (!session?.user) return { success: false, error: "No autorizado" };

  // Find the member associated with this user
  const member = await prisma.member.findUnique({
    where: { userId: session.user.id }
  });

  if (!member) {
    // Si es Administrador o Staff, retornar las notificaciones de su organización
    const userRole = session.user.role || "MEMBER";
    if (["ADMIN", "SUPER_ADMIN", "RECEPTIONIST", "TRAINER"].includes(userRole)) {
      const adminNotifications = await prisma.appNotification.findMany({
        where: tenantWhere({ role: userRole, organizationId: session.user.organizationId }),
        orderBy: { createdAt: "desc" },
        take: 20
      });
      return { success: true, data: serialize(adminNotifications) };
    }
    return { success: true, data: [] };
  }

  const notifications = await prisma.appNotification.findMany({
    where: { memberId: member.id },
    orderBy: { createdAt: "desc" },
    take: 20
  });

  return { success: true, data: serialize(notifications) };
}

export async function markNotificationAsRead(id: string) {
  try {
    const tenant = await requireTenant();
    const whereClause =
      tenant.role === "MEMBER"
        ? { id, member: { userId: tenant.user.id } }
        : { id, ...tenantWhere(tenant) };
    const existing = await prisma.appNotification.findFirst({ where: whereClause });
    if (!existing) return { success: false, error: "Notificación no encontrada" };

    await prisma.appNotification.update({
      where: { id },
      data: { read: true }
    });
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Error al actualizar" };
  }
}

/**
 * Utility function to create a notification (Internal use)
 */
export async function createNotification(memberId: string, title: string, message: string, type: "INFO" | "SUCCESS" | "WARNING" | "ERROR" = "INFO") {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN", "TRAINER"]);
    const member = await prisma.member.findFirst({
      where: { id: memberId, ...tenantWhere(tenant) },
      select: { id: true, userId: true, organizationId: true },
    });
    if (!member) return { success: false, error: "Socio no encontrado" };

    const notification = await prisma.appNotification.create({
      data: {
        memberId,
        title,
        message,
        type,
        organizationId: member.organizationId ?? tenant.organizationId ?? null,
      }
    });

    if (member.userId) {
      sendPushToUser(member.userId, {
        title,
        body: message,
        url: "/portal",
        tag: `gymos-member-${member.id}`,
      }).catch(() => {});
    }

    return { success: true, data: serialize(notification) };
  } catch (error) {
    console.error("Error creating notification:", error);
    return { success: false, error: "Error al crear notificación" };
  }
}

/**
 * Obtener todas las notificaciones para el panel administrativo (Fase 6)
 */
export async function getAllAppNotificationsAction(filterType?: string, searchMember?: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);

    const whereClause: any = { ...tenantWhere(tenant) };
    if (filterType && filterType !== "ALL") {
      whereClause.type = filterType;
    }
    if (searchMember) {
      whereClause.member = {
        fullName: { contains: searchMember, mode: "insensitive" }
      };
    }

    const notifications = await prisma.appNotification.findMany({
      where: whereClause,
      include: {
        member: {
          select: {
            fullName: true,
            email: true,
            phone: true
          }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    return { success: true, data: serialize(notifications) };
  } catch (error: any) {
    console.error("Error fetching admin notifications:", error);
    return { success: false, error: error.message || "Error al obtener notificaciones" };
  }
}

/**
 * Eliminar una notificación desde el panel administrativo
 */
export async function deleteNotificationAction(id: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existing = await prisma.appNotification.findFirst({
      where: { id, ...tenantWhere(tenant) },
    });
    if (!existing) return { success: false, error: "Notificación no encontrada" };

    await prisma.appNotification.delete({ where: { id } });
    revalidatePath("/settings/notifications");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: "Error al eliminar la notificación" };
  }
}
