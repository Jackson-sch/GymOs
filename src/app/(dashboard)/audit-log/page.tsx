import { getAuditLogsAction, getAuditStatsAction } from "@/lib/actions/audit-actions";
import { AuditLogClient } from "./AuditLogClient";

export const metadata = {
  title: "Auditoría de Sistema | GymOS",
  description: "Registro de acciones y cambios en el sistema.",
};

export default async function AuditLogPage(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const searchParams = await props.searchParams;
  const actionParam = typeof searchParams.action === "string" ? searchParams.action : undefined;
  const entityParam = typeof searchParams.entity === "string" ? searchParams.entity : undefined;

  const [result, statsResult] = await Promise.all([
    getAuditLogsAction({
      limit: 100,
      action: actionParam,
      entity: entityParam,
    }),
    getAuditStatsAction(),
  ]);

  const logs = result.success ? result.data : [];
  const stats =
    statsResult.success && statsResult.data
      ? statsResult.data
      : {
          totalToday: 0,
          activeAdmins: 0,
          topEntity: "N/A",
        };

  return (
    <div className="space-y-6 pb-10">
      <AuditLogClient data={logs as any[]} stats={stats} />
    </div>
  );
}
