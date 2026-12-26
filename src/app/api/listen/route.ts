import { errorResponse } from "@/lib/sarvam";
import { MAX_CLIP_SECONDS, transcribe } from "@/lib/stt";
import { isLanguage } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 5 * 1024 * 1024;

function filenameFor(type: string): string {
  if (type.includes("webm")) return "clip.webm";
  if (type.includes("ogg")) return "clip.ogg";
  if (type.includes("mp4") || type.includes("m4a") || type.includes("aac")) return "clip.m4a";
  if (type.includes("wav")) return "clip.wav";
  return "clip.webm";
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const language = form.get("language");
    const seconds = Number(form.get("seconds"));
    if (!(file instanceof Blob) || file.size === 0) {
      return Response.json({ error: "No audio was recorded." }, { status: 400 });
    }
    if (!/^(audio|video)\//.test(file.type)) {
      return Response.json({ error: "Unsupported audio format." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) return Response.json({ error: "That recording is too large." }, { status: 413 });
    if (!isLanguage(language)) return Response.json({ error: "Unsupported language." }, { status: 400 });
    if (Number.isFinite(seconds) && seconds > MAX_CLIP_SECONDS + 2) {
      return Response.json({ error: `Clips must be ${MAX_CLIP_SECONDS} seconds or shorter.` }, { status: 400 });
    }
    const transcript = await transcribe(file, filenameFor(file.type), language, Number.isFinite(seconds) ? seconds : MAX_CLIP_SECONDS);
    if (transcript === null) return Response.json({ mock: true });
    return Response.json({ transcript });
  } catch (error) {
    return errorResponse(error);
  }
}
