import React from "react";
import { getCampaignsDataAction } from "@/lib/actions/campaigns-actions";
import { CampaignsClient } from "./CampaignsClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CampaignsPage() {
  const res = await getCampaignsDataAction();

  return (
    <div className="pb-10">
      <CampaignsClient
        initialCampaigns={res.success && Array.isArray(res.data) ? (res.data as any[]) : []}
        segmentCounts={
          res.success && res.segmentCounts
            ? res.segmentCounts
            : {
                EXPIRING_7D: 0,
                EXPIRED: 0,
                INACTIVE_30D: 0,
                BIRTHDAYS_MONTH: 0,
                ALL_ACTIVE: 0,
              }
        }
        totalDelivered={res.success ? (res.totalDelivered ?? 0) : 0}
      />
    </div>
  );
}
