import { checkIn } from "@/app/lib/database";
import { isEventDay } from "@/app/lib/domain";
import { failure, json, readJson, sameOrigin, ApiError } from "@/app/lib/http";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body = await readJson(request);
    if (!isEventDay(body.day))
      throw new ApiError(400, "Choose Day 1 or Day 2.");
    if (typeof body.registrationId !== "string")
      throw new ApiError(400, "Choose a validated attendee.");
    return json(await checkIn(body.registrationId, body.day));
  } catch (error) {
    return failure(error);
  }
}
