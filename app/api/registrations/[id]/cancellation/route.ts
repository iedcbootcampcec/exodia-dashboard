import { dataMode } from "@/app/lib/config";
import { workerRequest } from "@/app/lib/database";
import { ApiError, failure, json, readJson, sameOrigin } from "@/app/lib/http";

type Context = { params: Promise<{ id: string }> };

async function pathFor({ params }: Context) {
  const { id } = await params;
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))
    throw new ApiError(400, "Invalid registration ID.");
  return `/api/admin/registrations/${id}/cancellation`;
}

export async function GET(_request: Request, context: Context) {
  try {
    return json(await (await workerRequest(await pathFor(context))).json());
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    sameOrigin(request);
    if (dataMode() === "preview")
      throw new ApiError(403, "Refunds are disabled in preview.");
    const { action, reason } = await readJson(request);
    const response = await workerRequest(await pathFor(context), {
      method: "POST",
      body: JSON.stringify({ action, reason }),
    });
    return json(await response.json());
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    sameOrigin(request);
    if (dataMode() === "preview")
      throw new ApiError(403, "Registration removal is disabled in preview.");
    const response = await workerRequest(await pathFor(context), {
      method: "DELETE",
    });
    return json(await response.json());
  } catch (error) {
    return failure(error);
  }
}
