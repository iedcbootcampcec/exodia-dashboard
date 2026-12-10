import { authorizeAmbassadorChange } from "@/app/lib/ambassador-authorization";
import { dataMode } from "@/app/lib/config";
import { workerRequest } from "@/app/lib/database";
import { ApiError, failure, json } from "@/app/lib/http";
import { proxyGet } from "@/app/lib/worker-proxy";

export function GET(request: Request) {
  if (dataMode() === "preview")
    return json({ ambassadorOnly: true, managementEnabled: false });
  return proxyGet(request, "launch-mode");
}

export async function PUT(request: Request) {
  try {
    const { ambassadorOnly, managementKey } =
      await authorizeAmbassadorChange(request);
    if (typeof ambassadorOnly !== "boolean")
      throw new ApiError(400, "Select a website mode.");
    const response = await workerRequest("/api/admin/launch-mode", {
      method: "PUT",
      body: JSON.stringify({ ambassadorOnly, managementKey }),
    });
    return json(await response.json());
  } catch (error) {
    return failure(error);
  }
}
