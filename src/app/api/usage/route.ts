import { usageSummary } from "@/lib/budget";
import { callReady } from "@/lib/call";
import { mockedServices } from "@/lib/mock";
import { errorResponse } from "@/lib/sarvam";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await usageSummary(mockedServices(), callReady()));
  } catch (error) {
    return errorResponse(error);
  }
}
