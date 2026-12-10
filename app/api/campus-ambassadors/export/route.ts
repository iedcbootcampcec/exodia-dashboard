import { proxyGet } from "@/app/lib/worker-proxy";
import { dataMode } from "@/app/lib/config";
import { json } from "@/app/lib/http";

export function GET(request: Request) {
  if (dataMode() === "preview")
    return json({ error: "Exports are disabled in preview." }, 403);
  return proxyGet(request, "campus-ambassadors/export");
}
