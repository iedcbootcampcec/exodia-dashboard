import { validateTicket } from "@/app/lib/database";
import { isEventDay } from "@/app/lib/domain";
import { failure, json, readJson, sameOrigin, ApiError } from "@/app/lib/http";
import { dashboardIdentity } from "@/app/lib/dashboard-auth";
import { dataMode } from "@/app/lib/config";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (dataMode() === "preview") await dashboardIdentity();
    const body = await readJson(request);
    if (!isEventDay(body.day))
      throw new ApiError(400, "Choose Day 1 or Day 2.");
    if (typeof body.ticket !== "string" || body.ticket.length > 1000)
      throw new ApiError(400, "Enter a ticket or registration reference.");
    try {
      return json(await validateTicket(body.ticket, body.day));
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        400,
        error instanceof Error ? error.message : "Invalid ticket.",
      );
    }
  } catch (error) {
    return failure(error);
  }
}
