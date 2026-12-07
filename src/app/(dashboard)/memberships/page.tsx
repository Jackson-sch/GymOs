import { getPlansAction, getMembershipsStatsAction } from "@/lib/actions/plans-actions";
import { MembershipsClient } from "./MembershipsClient";

export default async function MembershipsPage() {
  const [plansResult, statsResult] = await Promise.all([
    getPlansAction(),
    getMembershipsStatsAction(),
  ]);

  const plans = plansResult.success ? (plansResult.data as any[]) : [];
  const stats = (
    statsResult.success && statsResult.data
      ? statsResult.data
      : {
          bestSeller: "N/A",
          projectedIncome: 0,
          renewalRate: 0,
          conversionRate: 0,
        }
  ) as {
    bestSeller: string;
    projectedIncome: number;
    renewalRate: number;
    conversionRate: number;
  };

  return (
    <div className="space-y-6 pb-10">
      <MembershipsClient data={plans} stats={stats} />
    </div>
  );
}
