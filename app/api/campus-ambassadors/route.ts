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
      return json({ applications: [], nextCursor: null });
    } catch (error) {
      return failure(error);
    }
  }
  return proxyGet(request, "campus-ambassadors");
}

export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    if (dataMode() === "preview")
      throw new ApiError(403, "Applications cannot be deleted in preview.");
    const { id, email } = await readJson(request);
    if (typeof id !== "string" || typeof email !== "string")
      throw new ApiError(400, "Select the application to delete.");
    const response = await workerRequest("/api/admin/campus-ambassadors", {
      method: "DELETE",
      body: JSON.stringify({ id, email }),
    });
    return json(await response.json());
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (dataMode() === "preview")
      throw new ApiError(403, "Code emails cannot be sent in preview.");
    const { id, emailDeliveryId } = await readJson(request);
    const response = await workerRequest("/api/admin/campus-ambassadors", {
      method: "POST",
      body: JSON.stringify({ id, emailDeliveryId }),
    });
    return json(await response.json());
  } catch (error) {
    return failure(error);
  }
}
