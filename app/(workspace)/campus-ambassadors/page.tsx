import DashboardUi from "@/app/components/DashboardUi";
import { requireDashboardPage } from "@/app/lib/dashboard-auth";
import CampusAmbassadorsView from "@/app/components/CampusAmbassadorsView";

export const metadata = { title: "Campus ambassadors" };
export default async function CampusAmbassadorsPage() {
  await requireDashboardPage(true);
  return (
    <>
      <DashboardUi
        eyebrow="THE PEOPLE BRINGING EXODIA TO CAMPUS."
        title="Campus ambassadors"
        description="Review applications, find your campus representatives, and reach out to them."
      />
      <CampusAmbassadorsView />
    </>
  );
}
