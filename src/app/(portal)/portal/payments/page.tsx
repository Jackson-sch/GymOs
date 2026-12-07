import React from "react";
import { getPortalPaymentsDataAction } from "@/lib/actions/portal-actions";
import { PortalPaymentsClient } from "./PortalPaymentsClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PortalPaymentsPage() {
  const res = await getPortalPaymentsDataAction();

  if (!res.success || !res.data) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        No se pudo cargar tu información de pagos.
      </div>
    );
  }

  return (
    <PortalPaymentsClient
      data={res.data as any}
    />
  );
}
