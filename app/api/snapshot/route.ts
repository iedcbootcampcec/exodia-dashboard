import { snapshot } from "@/app/lib/database";
import { failure, json, ApiError } from "@/app/lib/http";
import { isEventDay } from "@/app/lib/domain";
import { dashboardIdentity } from "@/app/lib/dashboard-auth";
import { dataMode } from "@/app/lib/config";
export async function GET(request: Request) {
  try {
    if (dataMode() === "preview") await dashboardIdentity();
    const day = Number(new URL(request.url).searchParams.get("day") ?? 1);
    if (!isEventDay(day)) throw new ApiError(400, "Choose Day 1 or Day 2.");
    return json(await snapshot(day));
  } catch (error) {
    return failure(error);
  }
}
