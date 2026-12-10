import ExportsView from "@/app/components/ExportsView";
import { requireDashboardPage } from "@/app/lib/dashboard-auth";
export const metadata = { title: "Exports" };
export default async function Page() {
  await requireDashboardPage(true);
  return <ExportsView />;
}
