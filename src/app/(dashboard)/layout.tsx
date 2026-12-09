import React from "react";
import { redirect } from "next/navigation";
import { DashboardContent } from "./DashboardContent";
import { getConfigMap } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { checkActiveAccess, getServerSession, tenantWhere } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login");
  }

  const access = await checkActiveAccess(session);
  if (!access.ok) {
    redirect("/suspended");
  }

  const { user } = session;
  const canFetchBranches = user.role !== "SUPER_ADMIN" && Boolean(user.organizationId);
  const canFetchNotifications = [
    "ADMIN",
    "SUPER_ADMIN",
    "RECEPTIONIST",
    "TRAINER",
  ].includes(user.role);

  const [branding, initialBranches, rawNotifications] = await Promise.all([
    getConfigMap(["GYM_NAME", "GYM_LOGO"]),
    canFetchBranches
      ? prisma.branch.findMany({
          where: { organizationId: user.organizationId! },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            isActive: true,
          },
        })
      : Promise.resolve([]),
    canFetchNotifications
      ? prisma.appNotification.findMany({
          where: tenantWhere({
            role: user.role,
            organizationId: user.organizationId,
          }),
          orderBy: { createdAt: "desc" },
          take: 20,
          select: {
            id: true,
            title: true,
            message: true,
            type: true,
            read: true,
            createdAt: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const initialNotifications = rawNotifications.map((n) => ({
    ...n,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <DashboardContent
      branding={branding}
      userRole={user.role}
      initialUser={user}
      initialBranches={initialBranches}
      initialNotifications={initialNotifications}
    >
      {children}
    </DashboardContent>
  );
}
