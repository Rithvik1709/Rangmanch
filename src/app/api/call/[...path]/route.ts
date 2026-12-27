import { signedCallUrl } from "@/lib/call";
import { errorResponse } from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await params;
    const shape = path.length === 7 && path[0] === "orgs" && path[2] === "workspaces" && path[4] === "apps" && path[6] === "url";
    if (!shape) return Response.json({ error: "Not found." }, { status: 404 });
    const kind = new URL(request.url).searchParams.get("interaction_type") ?? "call";
    if (kind !== "call") return Response.json({ error: "Only voice calls are supported." }, { status: 400 });
    return Response.json(await signedCallUrl());
  } catch (error) {
    return errorResponse(error);
  }
}
