import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { workerRequest } from "@/app/lib/database";
import { ApiError } from "@/app/lib/http";

export const dashboardIdentity = cache(async () => {
  const response = await workerRequest("/api/admin/session");
  const { email, role } = await response.json();
  if (typeof email !== "string" || (role !== "admin" && role !== "staff"))
    throw new ApiError(502, "The dashboard identity could not be verified.");
  return { email, role } as { email: string; role: "admin" | "staff" };
});

export async function requireDashboardPage(adminOnly = false) {
  const actor = await dashboardIdentity().catch((cause: unknown) => {
    if (
      cause instanceof ApiError &&
      (cause.status === 401 || cause.status === 403)
    )
      redirect("/sign-in");
    throw cause;
  });
  if (adminOnly && actor.role !== "admin") redirect("/registrations");
  return actor;
}
