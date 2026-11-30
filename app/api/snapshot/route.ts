import { snapshot } from "@/app/lib/database";
import { failure, json, ApiError } from "@/app/lib/http";
import { isEventDay } from "@/app/lib/domain";
export async function GET(request: Request) {
  try {
    const day = Number(new URL(request.url).searchParams.get("day") ?? 1);
    if (!isEventDay(day)) throw new ApiError(400, "Choose Day 1 or Day 2.");
    return json(await snapshot(day));
  } catch (error) {
    return failure(error);
  }
}
