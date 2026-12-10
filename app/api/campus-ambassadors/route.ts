import { authorizeAmbassadorChange } from "@/app/lib/ambassador-authorization";
import { dataMode } from "@/app/lib/config";
import { workerRequest } from "@/app/lib/database";
import { ApiError, failure, json } from "@/app/lib/http";
import { proxyGet } from "@/app/lib/worker-proxy";

export function GET(request: Request) {
  if (dataMode() === "preview")
    return json({ applications: [], nextCursor: null });
  return proxyGet(request, "campus-ambassadors");
}

export async function DELETE(request: Request) {
  try {
    const { id, email, managementKey } =
      await authorizeAmbassadorChange(request);
    if (typeof id !== "string" || typeof email !== "string")
      throw new ApiError(400, "Select the application to delete.");
    const response = await workerRequest("/api/admin/campus-ambassadors", {
      method: "DELETE",
      body: JSON.stringify({ id, email, managementKey }),
    });
    return json(await response.json());
  } catch (error) {
    return failure(error);
  }
}
