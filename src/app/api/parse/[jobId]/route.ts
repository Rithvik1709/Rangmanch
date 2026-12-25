import { checkParse, isJobId } from "@/lib/parse";
import { errorResponse } from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(_request: Request, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    if (!isJobId(jobId)) return Response.json({ error: "Invalid job id." }, { status: 400 });
    return Response.json(await checkParse(jobId));
  } catch (error) {
    return errorResponse(error);
  }
}
