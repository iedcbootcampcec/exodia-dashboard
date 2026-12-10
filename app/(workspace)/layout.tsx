import DashboardProvider from "@/app/components/DashboardProvider";
import DashboardShell from "@/app/components/DashboardShell";
import { dataMode, mainSite } from "@/app/lib/config";
import { requireDashboardPage } from "@/app/lib/dashboard-auth";
export const dynamic = "force-dynamic";
export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const identity = await requireDashboardPage();
  return (
    <DashboardProvider
      preview={dataMode() === "preview"}
      mainSite={mainSite}
      identity={identity}
    >
      <DashboardShell>{children}</DashboardShell>
    </DashboardProvider>
  );
}
