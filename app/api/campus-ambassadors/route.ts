import { dataMode } from "@/app/lib/config";
import { json } from "@/app/lib/http";
import { proxyGet } from "@/app/lib/worker-proxy";

export function GET(request: Request) {
  if (dataMode() === "preview")
    return json({ applications: [], nextCursor: null });
  return proxyGet(request, "campus-ambassadors");
}
