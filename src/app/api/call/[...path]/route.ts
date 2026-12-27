import { signedCallUrl } from "@/lib/call";
import { errorResponse } from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fromThisApp(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const host = request.headers.get("host");
  const from = request.headers.get("origin") ?? request.headers.get("referer");
  if (!host || !from) return false;
  try {
    return new URL(from).host === host;
  } catch {
    return false;
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    if (!fromThisApp(request)) return Response.json({ error: "Calls can only be started from the app." }, { status: 403 });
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
