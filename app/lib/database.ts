import "server-only";
import { headers } from "next/headers";
import { dataMode } from "@/app/lib/config";
import { assertRegistration, assertSnapshot } from "@/app/lib/contracts";
import type { Registration, Snapshot } from "@/app/lib/domain";
import { forEventDay, type EventDay } from "@/app/lib/domain";
import { ApiError } from "@/app/lib/http";
import { createPreview } from "@/app/content/preview-data";

const globals = globalThis as typeof globalThis & { exodiaPreview?: Snapshot };
function preview() {
  return (globals.exodiaPreview ??= createPreview());
}

// Calls the main website's Worker and existing D1 binding, never the account API.
export async function workerRequest(path: string, init: RequestInit = {}) {
  const base = new URL(
    process.env.EXODIA_ADMIN_API_BASE_URL || "https://api.exodiacec.live",
  );
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
  if (
    (base.protocol !== "https:" && !(base.protocol === "http:" && local)) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    base.pathname !== "/"
  )
    throw new ApiError(503, "Configure a valid Exodia Worker API origin.");
  const token = process.env.EXODIA_ADMIN_API_TOKEN ?? "";
  if (!/^[a-f0-9]{64}$/.test(token))
    throw new ApiError(
      503,
      "The dashboard's Worker service token is not configured.",
    );
  if (!path.startsWith("/api/admin/") || path.includes(".."))
    throw new ApiError(400, "Invalid Worker operation.");
  const identity = (await headers()).get("Cf-Access-Jwt-Assertion");
  if (!identity || identity.length > 8192)
    throw new ApiError(401, "Sign in through Cloudflare Access to continue.");
  let response: Response;
  try {
    response = await fetch(base.origin + path, {
      ...init,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        "X-Exodia-Access": identity,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    throw new ApiError(
      502,
      "The Exodia Worker could not be reached. Please try again.",
    );
  }
  if (!response.ok) {
    let payload: { error?: string } = {};
    try {
      payload = await response.json();
    } catch {
      /* Show a bounded generic failure. */
    }
    if (
      response.status === 403 &&
      payload.error === "The organizer management key is incorrect."
    )
      throw new ApiError(403, payload.error);
    if (
      response.status === 401 &&
      payload.error === "Invalid dashboard service token."
    )
      throw new ApiError(
        502,
        "The Worker service token does not match the dashboard configuration.",
      );
    if (response.status === 404 && path === "/api/admin/snapshot")
      throw new ApiError(
        503,
        "Deploy the dashboard API routes to the main Exodia Worker first.",
      );
    throw new ApiError(
      response.status,
      typeof payload.error === "string"
        ? payload.error
        : "The Exodia Worker could not complete this request.",
    );
  }
  return response;
}
async function workerJson(
  path: string,
  init: RequestInit = {},
): Promise<unknown> {
  const response = await workerRequest(path, init);
  try {
    return await response.json();
  } catch {
    throw new ApiError(
      502,
      "The Exodia Worker returned an unreadable response.",
    );
  }
}
export async function snapshot(day: EventDay = 1): Promise<Snapshot> {
  if (dataMode() === "preview")
    return {
      ...preview(),
      eventDay: day,
      registrations: preview().registrations.map((row) =>
        forEventDay(row, day),
      ),
      updatedAt: Math.floor(Date.now() / 1000),
    };
  const result = await workerJson(
    `/api/admin/snapshot${day === 1 ? "" : "?day=" + day}`,
  );
  try {
    assertSnapshot(result);
    if (result.eventDay !== day) throw new Error();
  } catch {
    throw new ApiError(
      502,
      "The Exodia Worker returned an invalid dashboard snapshot.",
    );
  }
  return result;
}
export async function validateTicket(
  input: string,
  day: EventDay,
): Promise<Registration> {
  if (dataMode() !== "preview") {
    const result = await workerJson("/api/admin/tickets/validate", {
      method: "POST",
      body: JSON.stringify({ ticket: input, day }),
    });
    try {
      assertRegistration(result);
      if (result.eventDay !== day) throw new Error();
    } catch {
      throw new ApiError(
        502,
        "The Exodia Worker returned invalid attendee details.",
      );
    }
    return result;
  }
  const row = preview().registrations.find(
    (r) => r.reference === input.trim().toUpperCase(),
  );
  if (!row)
    throw new ApiError(
      404,
      "Preview mode accepts sample EX4 references from Registrations.",
    );
  if (row.status !== "confirmed")
    throw new ApiError(409, "This registration is not confirmed.");
  return forEventDay(row, day);
}
export async function checkIn(
  id: string,
  day: EventDay,
): Promise<Registration> {
  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)
  )
    throw new ApiError(400, "Invalid registration ID.");
  if (dataMode() !== "preview") {
    const result = await workerJson("/api/admin/check-in", {
      method: "POST",
      body: JSON.stringify({ registrationId: id, day }),
    });
    try {
      assertRegistration(result);
      if (
        result.id !== id ||
        result.eventDay !== day ||
        result.checkedInAt === null
      )
        throw new Error();
    } catch {
      throw new ApiError(
        502,
        "Arrival may have been recorded. Validate the ticket again before retrying.",
      );
    }
    return result;
  }
  const row = preview().registrations.find((r) => r.id === id);
  if (!row || row.status !== "confirmed")
    throw new ApiError(409, "This registration is not eligible for admission.");
  if (row.checkIns[day] !== null)
    throw new ApiError(
      409,
      `Already checked in for Day ${day}. Validate again to see the original arrival.`,
    );
  row.checkIns[day] = Math.floor(Date.now() / 1000);
  row.checkedInAt = row.checkIns[1];
  return forEventDay(row, day);
}
