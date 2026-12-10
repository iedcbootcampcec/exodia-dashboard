import { dataMode } from "@/app/lib/config";
import { workerRequest } from "@/app/lib/database";
import { ApiError, failure, json, readJson, sameOrigin } from "@/app/lib/http";
import { proxyGet } from "@/app/lib/worker-proxy";

export function GET(request: Request) {
  return proxyGet(request, "dashboard-users");
}

async function mutate(request: Request) {
  try {
    sameOrigin(request);
    if (dataMode() === "preview")
      throw new ApiError(403, "User changes are disabled in preview.");
    const { email, role } = await readJson(request);
    const response = await workerRequest("/api/admin/dashboard-users", {
      method: request.method,
      body: JSON.stringify({ email, role }),
    });
    return json(await response.json());
  } catch (error) {
    return failure(error);
  }
}

export { mutate as POST, mutate as PATCH, mutate as DELETE };
