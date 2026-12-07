import { getMembersAction, getMembersStatsAction } from "@/lib/actions/members-actions";
import { getPlansAction } from "@/lib/actions/plans-actions";
import { MembersClient } from "./MembersClient";

export default async function MembersPage() {
  const [result, plansResult, statsResult] = await Promise.all([
    getMembersAction(),
    getPlansAction(),
    getMembersStatsAction(),
  ]);
  const members = result.success ? (result.data as any[]) : [];
  const plans = plansResult.success ? (plansResult.data as any[]) : [];
  const stats =
    statsResult.success && statsResult.data
      ? statsResult.data
      : {
          total: 0,
          active: 0,
          newThisMonth: 0,
        };

  return (
    <div className="w-full pb-10">
      <MembersClient data={members} plans={plans} serverStats={stats} />
    </div>
  );
}
