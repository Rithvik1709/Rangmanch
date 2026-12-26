import { errorResponse } from "@/lib/sarvam";
import { MAX_ROMAN_CHARS, MAX_ROMAN_LINES, romaniseLines } from "@/lib/transliterate";
import { isLanguage } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const language = body?.language;
    if (!isLanguage(language)) return Response.json({ error: "Unsupported language." }, { status: 400 });
    const texts = Array.isArray(body?.texts) ? body.texts : [];
    if (!texts.length || texts.length > MAX_ROMAN_LINES) {
      return Response.json({ error: `Send 1 to ${MAX_ROMAN_LINES} lines.` }, { status: 400 });
    }
    const clean = texts.map((t: unknown) => (typeof t === "string" ? t.trim() : ""));
    if (clean.some((t: string) => !t || t.length > MAX_ROMAN_CHARS)) {
      return Response.json({ error: `Each line must be 1 to ${MAX_ROMAN_CHARS} characters.` }, { status: 400 });
    }
    const results = await romaniseLines(language, clean);
    return Response.json({ romans: results.map((r) => r.roman), live: results.map((r) => r.live) });
  } catch (error) {
    return errorResponse(error);
  }
}
