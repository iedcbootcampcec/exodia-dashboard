import DashboardUi, { ui } from "@/app/components/DashboardUi";

export const metadata = { title: "Dashboard sign-in" };

export default function SignInPage() {
  return (
    <main style={{ width: "min(100% - 2rem, 36rem)", margin: "3rem auto" }}>
      <DashboardUi
        title="Organizer sign-in"
        description="Open the dashboard through Cloudflare Access and enter an approved email address. If you still can’t sign in, ask an organizer admin to check your access."
      />
      <a className={ui.button} href="https://dash.exodiacec.live/">
        Open organizer dashboard
      </a>
      <p>
        <a href="/cdn-cgi/access/logout">Sign out of Cloudflare Access</a> to
        use a different email or start a fresh session.
      </p>
    </main>
  );
}
