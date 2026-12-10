import PaymentsView from "@/app/components/PaymentsView";
import { requireDashboardPage } from "@/app/lib/dashboard-auth";
export const metadata = { title: "Payments" };
export default async function Page() {
  await requireDashboardPage(true);
  return <PaymentsView />;
}
