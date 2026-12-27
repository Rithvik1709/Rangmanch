import { buildHint } from "@/lib/recall";
import { errorResponse } from "@/lib/sarvam";
import { isLanguage } from "@/lib/types";
import { text, toCharacters, toLines, toPoints } from "@/lib/validate";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const language = body?.language;
    const character = text(body?.character, 80);
    const [point] = toPoints([body?.point]);
    if (!isLanguage(language)) return Response.json({ error: "Unsupported language." }, { status: 400 });
    if (!character) return Response.json({ error: "Choose who gives the hint." }, { status: 400 });
    if (!point) return Response.json({ error: "Send the story point to hint at." }, { status: 400 });
    const result = await buildHint({
      language,
      character,
      characters: toCharacters(body?.characters),
      point,
      transcript: text(body?.transcript, 20000),
      lines: toLines(body?.lines),
    });
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
