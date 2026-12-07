import React from "react";
import { getPortalMemberAction } from "@/lib/actions/portal-actions";
import { getServerSession } from "@/lib/security";
import PortalProfileClient from "./PortalProfileClient";

export default async function PortalProfilePage() {
  const session = await getServerSession();

  const memberRes = await getPortalMemberAction();
  const member = memberRes.success ? memberRes.data : null;

  return (
    <PortalProfileClient
      member={member}
      user={session?.user}
    />
  );
}

