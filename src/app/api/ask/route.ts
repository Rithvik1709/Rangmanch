import { answerQuestion } from "@/lib/ask";
import { errorResponse } from "@/lib/sarvam";
import { isLanguage } from "@/lib/types";
import { int, text, toCharacters, toFacts, toHistory, toLines } from "@/lib/validate";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const language = body?.language;
    const character = text(body?.character, 80);
    const question = text(body?.question, 1000);
    if (!isLanguage(language)) return Response.json({ error: "Unsupported language." }, { status: 400 });
    if (!character) return Response.json({ error: "Choose who to ask." }, { status: 400 });
    if (!question) return Response.json({ error: "Ask a question first." }, { status: 400 });
    const result = await answerQuestion({
      language,
      character,
      question,
      history: toHistory(body?.history),
      heard: int(body?.heard, -1),
      lines: toLines(body?.lines),
      facts: toFacts(body?.facts),
      characters: toCharacters(body?.characters),
    });
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
