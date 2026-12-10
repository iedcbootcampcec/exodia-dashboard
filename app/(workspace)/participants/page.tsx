import DashboardUi, { ui } from "@/app/components/DashboardUi";
import { requireDashboardPage } from "@/app/lib/dashboard-auth";
import RegistrationTable from "@/app/components/RegistrationTable";
export const metadata = { title: "Participants" };
export default async function Page() {
  await requireDashboardPage(true);
  return (
    <>
      <DashboardUi
        eyebrow="THE PEOPLE BEHIND THE POSSIBILITIES."
        title="Participants"
        description="Confirmed participants, their learning stacks, food preferences, and arrivals."
      />
      <section className={ui.panel}>
        <RegistrationTable view="participants" />
      </section>
    </>
  );
}
