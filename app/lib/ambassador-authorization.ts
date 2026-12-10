import "server-only";
import { dataMode } from "@/app/lib/config";
import { ApiError, readJson, sameOrigin } from "@/app/lib/http";

const keyPattern = /^[a-f0-9]{64}$/i;

export async function authorizeAmbassadorChange(
  request: Request,
): Promise<Record<string, unknown> & { managementKey: string }> {
  sameOrigin(request);
  if (dataMode() !== "live")
    throw new ApiError(503, "Ambassador management is not configured.");

  const body = await readJson(request);
  const { managementKey } = body;
  if (typeof managementKey !== "string" || !keyPattern.test(managementKey)) {
    throw new ApiError(403, "The organizer management key is incorrect.");
  }
  return { ...body, managementKey };
}
