import RegistrationDetail from "@/app/components/RegistrationDetail";
import { requireDashboardPage } from "@/app/lib/dashboard-auth";
export const metadata = { title: "Registration details" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireDashboardPage(true);
  const { id } = await params;
  return <RegistrationDetail id={id} />;
}
