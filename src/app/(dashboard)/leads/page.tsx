import React from "react";
import { getLeadsAction } from "@/lib/actions/leads-actions";
import { LeadsClient } from "./LeadsClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function LeadsPage() {
  const res = await getLeadsAction();
  const leads = res.success && Array.isArray(res.data) ? (res.data as any[]) : [];
  const stats = res.success && res.stats
    ? res.stats
    : { total: 0, activePipeline: 0, trialCount: 0, convertedCount: 0, conversionRate: 0 };

  return (
    <div className="pb-10">
      <LeadsClient initialLeads={leads} stats={stats} />
    </div>
  );
}
