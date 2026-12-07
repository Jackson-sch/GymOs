import {
  getEquipmentAction,
  getEquipmentKPIs,
  getMaintenanceAlerts,
} from "@/lib/actions/inventory-actions";
import { InventoryClient } from "./InventoryClient";

export default async function InventoryPage() {
  const [result, kpis, alertsResult] = await Promise.all([
    getEquipmentAction(),
    getEquipmentKPIs(),
    getMaintenanceAlerts(),
  ]);

  const equipment = result.success ? (result.data as any[]) : [];
  const alerts = alertsResult.success ? (alertsResult.data as any[]) : [];

  return (
    <div className="space-y-6 pb-16">
      <InventoryClient data={equipment} kpis={kpis} alerts={alerts} />
    </div>
  );
}
