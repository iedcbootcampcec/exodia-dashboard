import { dataMode } from "@/app/lib/config";
import { dashboardIdentity } from "@/app/lib/dashboard-auth";
import { workerRequest } from "@/app/lib/database";
import { ApiError, failure, json, readJson, sameOrigin } from "@/app/lib/http";
import { proxyGet } from "@/app/lib/worker-proxy";

export async function GET(request: Request) {
  if (dataMode() === "preview") {
    try {
      if ((await dashboardIdentity()).role !== "admin")
        throw new ApiError(403, "Admin access required.");
      return json({ ambassadorOnly: true, managementEnabled: false });
    } catch (error) {
      return failure(error);
    }
  }
  return proxyGet(request, "launch-mode");
}

export async function PUT(request: Request) {
  try {
    sameOrigin(request);
    if (dataMode() === "preview")
      throw new ApiError(403, "Website mode cannot change in preview.");
    const { ambassadorOnly } = await readJson(request);
    if (typeof ambassadorOnly !== "boolean")
      throw new ApiError(400, "Select a website mode.");
    const response = await workerRequest("/api/admin/launch-mode", {
      method: "PUT",
      body: JSON.stringify({ ambassadorOnly }),
    });
    return json(await response.json());
  } catch (error) {
    return failure(error);
  }
}
