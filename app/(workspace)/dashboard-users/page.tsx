import DashboardUi from "@/app/components/DashboardUi";
import ApprovedUsers from "@/app/components/ApprovedUsers";
import { requireDashboardPage } from "@/app/lib/dashboard-auth";
import { workerRequest } from "@/app/lib/database";

export const metadata = { title: "Approved users" };

export default async function DashboardUsersPage() {
  await requireDashboardPage(true);
  const initial = await (
    await workerRequest("/api/admin/dashboard-users")
  ).json();
  return (
    <>
      <DashboardUi
        title="Approved users"
        description="Add the email addresses that can sign in through Cloudflare Access."
      />
      <ApprovedUsers initialUsers={initial.users} />
    </>
  );
}
