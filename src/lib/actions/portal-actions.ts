"use server";

import { prisma } from "@/lib/prisma";
import { serialize } from "@/lib/utils";
import { differenceInDays, startOfMonth } from "date-fns";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/security";
import { capitalizeProperName } from "@/lib/formats";

export async function getPortalDashboardData() {
  const session = await verifySession();

  const member = await prisma.member.findUnique({
    where: { userId: session.user.id },
    include: {
      memberships: {
        where: { status: "ACTIVE" },
        include: { plan: true },
        take: 1
      },
      classBookings: {
        where: { 
          class: { startTime: { gte: new Date() } },
          status: "CONFIRMED"
        },
        include: { class: true },
        orderBy: { class: { startTime: "asc" } },
        take: 1
      },
      bodyMetrics: {
        orderBy: { measuredAt: "desc" },
        take: 10
      }
    }
  });

  if (!member) return { success: false, error: "No se encontró registro de socio" };

  const activeMembership = member.memberships[0];
  const daysLeft = activeMembership ? differenceInDays(activeMembership.endDate, new Date()) : 0;
  const monthStart = startOfMonth(new Date());

  const [plans, monthlyAttendances] = await Promise.all([
    prisma.plan.findMany({
      where: {
        isActive: true,
        ...(member.organizationId ? { organizationId: member.organizationId } : {}),
      },
      orderBy: { price: "asc" },
    }),
    prisma.attendance.count({
      where: {
        memberId: member.id,
        checkIn: { gte: monthStart },
      },
    }),
  ]);

  return {
    success: true,
    data: serialize({
      member,
      membership: activeMembership,
      daysLeft,
      monthlyAttendances,
      nextClass: member.classBookings[0],
      plans,
      weightHistory: member.bodyMetrics.reverse().map(m => ({
        key: m.measuredAt.toLocaleDateString(),
        value: m.weight
      }))
    })
  };
}

export async function getPortalMemberAction() {
  const session = await verifySession();

  const member = await prisma.member.findUnique({
    where: { userId: session.user.id },
    include: {
      memberships: {
        include: {
          plan: true
        }
      }
    }
  });

  return { success: true, data: serialize(member) };
}

export async function getPortalProgressAction() {
  const session = await verifySession();

  const member = await prisma.member.findUnique({
    where: { userId: session.user.id },
    include: {
      bodyMetrics: {
        orderBy: { measuredAt: "desc" },
        take: 20
      },
      attendances: {
        orderBy: { checkIn: "desc" },
        take: 30
      }
    }
  });

  if (!member) return { success: false, error: "Socio no encontrado" };

  const workoutLogs = await prisma.workoutLog.findMany({
    where: { routine: { memberId: member.id } },
    include: { _count: { select: { exercises: true } } },
    orderBy: { date: "desc" },
    take: 15
  });

  return {
    success: true,
    data: serialize({
      bodyMetrics: member.bodyMetrics,
      attendances: member.attendances,
      workoutLogs
    })
  };
}


export async function updatePortalMemberProfileAction(data: {
  fullName?: string;
  phone?: string;
  birthDate?: string | null;
  gender?: any;
  address?: string | null;
  emergencyContact?: string | null;
  emergencyPhone?: string | null;
  photo?: string | null;
  photoPosition?: number;
}) {
  const session = await verifySession();

  const member = await prisma.member.findUnique({
    where: { userId: session.user.id },
    select: { id: true }
  });

  if (!member) return { success: false, error: "Socio no encontrado" };

  const normalizedFullName =
    data.fullName !== undefined ? capitalizeProperName(data.fullName) : undefined;
  const normalizedEmergencyContact =
    data.emergencyContact !== undefined
      ? data.emergencyContact
        ? capitalizeProperName(data.emergencyContact)
        : null
      : undefined;

  const updateData: any = {};
  if (normalizedFullName !== undefined) updateData.fullName = normalizedFullName;
  if (data.phone !== undefined) updateData.phone = data.phone;
  if (data.birthDate !== undefined) updateData.birthDate = data.birthDate ? new Date(data.birthDate) : null;
  if (data.gender !== undefined) updateData.gender = data.gender;
  if (data.address !== undefined) updateData.address = data.address;
  if (normalizedEmergencyContact !== undefined) updateData.emergencyContact = normalizedEmergencyContact;
  if (data.emergencyPhone !== undefined) updateData.emergencyPhone = data.emergencyPhone;
  if (data.photo !== undefined) updateData.photo = data.photo;
  if (data.photoPosition !== undefined) updateData.photoPosition = data.photoPosition;

  // Actualizar Socio
  const updatedMember = await prisma.member.update({
    where: { id: member.id },
    data: updateData,
    include: {
      memberships: {
        include: {
          plan: true
        }
      }
    }
  });

  // Mantener sincronizado el perfil del usuario en public.user
  const userUpdates: any = {};
  if (normalizedFullName !== undefined) userUpdates.name = normalizedFullName;
  if (data.photo !== undefined) userUpdates.image = data.photo;

  if (Object.keys(userUpdates).length > 0) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: userUpdates
    });
  }

  revalidatePath("/portal/profile");
  return { success: true, message: "Perfil actualizado con éxito", data: serialize(updatedMember) };
}

export async function getPortalPaymentsDataAction() {
  const session = await verifySession();

  const member = await prisma.member.findUnique({
    where: { userId: session.user.id },
    include: {
      organization: { select: { id: true, name: true, slug: true } },
      memberships: {
        orderBy: { createdAt: "desc" },
        take: 3,
        include: { plan: true },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 30,
        include: {
          membership: { include: { plan: true } },
          electronicDocs: { orderBy: { issuedAt: "desc" }, take: 1 },
        },
      },
      notifications: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!member) {
    return { success: false, error: "No se encontró registro de socio" };
  }

  const plans = await prisma.plan.findMany({
    where: {
      isActive: true,
      ...(member.organizationId ? { organizationId: member.organizationId } : {}),
    },
    orderBy: { price: "asc" },
  });

  return {
    success: true,
    data: serialize({
      member: {
        id: member.id,
        fullName: member.fullName,
        email: member.email,
      },
      organizationSlug: member.organization?.slug ?? null,
      organizationName: member.organization?.name ?? "Gimnasio",
      activeMembership: member.memberships.find((m) => m.status === "ACTIVE") ?? member.memberships[0] ?? null,
      payments: member.payments,
      notifications: member.notifications,
      plans,
    }),
  };
}

