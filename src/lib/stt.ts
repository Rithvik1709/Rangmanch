import "server-only";
import { charge, ensureBudget, sttCost } from "./budget";
import { isMocked } from "./mock";
import { sarvamJson } from "./sarvam";
import type { Language } from "./types";

export const STT_MODEL = "saaras:v4";
export const MAX_CLIP_SECONDS = 30;

export async function transcribe(audio: Blob, filename: string, language: Language, seconds: number): Promise<string | null> {
  if (isMocked("stt")) return null;
  const billed = Math.min(Math.max(seconds, 1), MAX_CLIP_SECONDS);
  await ensureBudget(sttCost(billed));
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", STT_MODEL);
  form.append("mode", "codemix");
  form.append("language_code", language);
  const result = await sarvamJson<{ transcript?: string }>("/speech-to-text", { method: "POST", body: form });
  await charge("stt", sttCost(billed));
  return (result.transcript ?? "").trim();
}
