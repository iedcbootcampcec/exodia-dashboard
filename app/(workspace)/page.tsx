import Overview from "@/app/components/Overview";
import { requireDashboardPage } from "@/app/lib/dashboard-auth";
export default async function Page() {
  await requireDashboardPage(true);
  return <Overview />;
}
