import React from "react";
import { redirect } from "next/navigation";
import { DashboardContent } from "./DashboardContent";
import { getConfigMap } from "@/lib/config";
import { checkActiveAccess, getServerSession } from "@/lib/security";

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

  // Fetch branding config
  const branding = await getConfigMap(["GYM_NAME", "GYM_LOGO"]);

  return (
    <DashboardContent branding={branding} userRole={session.user.role}>
      {children}
    </DashboardContent>
  );
}
