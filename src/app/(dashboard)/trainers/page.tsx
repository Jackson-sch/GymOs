import { getTrainers, getTrainersStatsAction } from "@/lib/actions/trainers-actions";
import { TrainersClient } from "./TrainersClient";
import { serialize } from "@/lib/utils";

export default async function TrainersPage() {
  const [trainers, statsResult] = await Promise.all([
    getTrainers(),
    getTrainersStatsAction(),
  ]);

  const stats = (
    statsResult.success && statsResult.data
      ? statsResult.data
      : {
          totalStaff: 0,
          classesToday: 0,
          specialtiesCount: 0,
        }
  ) as {
    totalStaff: number;
    classesToday: number;
    specialtiesCount: number;
  };

  return (
    <div className="space-y-6 pb-10">
      <TrainersClient data={serialize(trainers)} stats={stats} />
    </div>
  );
}
