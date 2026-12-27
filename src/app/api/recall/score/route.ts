import { scoreRetelling } from "@/lib/recall";
import { errorResponse } from "@/lib/sarvam";
import { isLanguage } from "@/lib/types";
import { text, toPoints } from "@/lib/validate";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const language = body?.language;
    const transcript = text(body?.transcript, 20000);
    const points = toPoints(body?.points);
    if (!isLanguage(language)) return Response.json({ error: "Unsupported language." }, { status: 400 });
    if (!points.length) return Response.json({ error: "There are no story points to check." }, { status: 400 });
    return Response.json({ results: await scoreRetelling(language, transcript, points) });
  } catch (error) {
    return errorResponse(error);
  }
}
