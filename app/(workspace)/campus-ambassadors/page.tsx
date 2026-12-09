import DashboardUi from "@/app/components/DashboardUi";
import CampusAmbassadorsView from "@/app/components/CampusAmbassadorsView";

export const metadata = { title: "Campus ambassadors" };
export default function CampusAmbassadorsPage() {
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
