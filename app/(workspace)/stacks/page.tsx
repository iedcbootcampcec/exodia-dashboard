import StacksView from "@/app/components/StacksView";
import { requireDashboardPage } from "@/app/lib/dashboard-auth";
export const metadata = { title: "Learning stacks" };
export default async function Page() {
  await requireDashboardPage(true);
  return <StacksView />;
}
