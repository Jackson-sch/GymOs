import { getCommandCenterData } from "@/lib/actions/dashboard";
import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const initialData = await getCommandCenterData("ALL");
  return <DashboardClient initialData={initialData} />;
}
