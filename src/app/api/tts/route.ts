import { errorResponse } from "@/lib/sarvam";
import { MAX_TTS_CHARS, synthesize } from "@/lib/tts";
import { isLanguage } from "@/lib/types";
import { isKnownVoice } from "@/lib/voices";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const language = body?.language;
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const speaker = typeof body?.speaker === "string" ? body.speaker : "";
    const pace = typeof body?.pace === "number" ? Math.min(2, Math.max(0.5, body.pace)) : 1;
    if (!isLanguage(language)) return Response.json({ error: "Unsupported language." }, { status: 400 });
    if (!text || text.length > MAX_TTS_CHARS) {
      return Response.json({ error: `Text must be 1 to ${MAX_TTS_CHARS} characters.` }, { status: 400 });
    }
    if (!isKnownVoice(language, speaker)) return Response.json({ error: "Unknown voice." }, { status: 400 });
    const { audio, cached } = await synthesize({ text, speaker, language, pace });
    if (!audio) return Response.json({ mock: true });
    return new Response(new Uint8Array(audio), {
      headers: {
        "content-type": "audio/mpeg",
        "cache-control": "private, max-age=31536000, immutable",
        "x-tts-cache": cached ? "hit" : "miss",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
