import "server-only";
import { charge, ensureBudget, ttsCost } from "./budget";
import { hashOf, readCache, writeCache } from "./cache";
import { isMocked } from "./mock";
import { sarvamJson } from "./sarvam";
import type { Language } from "./types";

export const TTS_MODEL = "bulbul:v4-flash";
export const MAX_TTS_CHARS = 2500;

export interface SpeechRequest {
  text: string;
  speaker: string;
  language: Language;
  pace: number;
}

export type SpeechResult = { audio: Buffer; cached: boolean } | { audio: null; cached: false };

export async function synthesize(req: SpeechRequest): Promise<SpeechResult> {
  const name = `${hashOf(TTS_MODEL, req.language, req.speaker, String(req.pace), req.text)}.mp3`;
  const hit = await readCache("tts", name);
  if (hit) return { audio: hit, cached: true };
  if (isMocked("tts")) return { audio: null, cached: false };

  await ensureBudget(ttsCost(req.text.length));
  const result = await sarvamJson<{ audios?: string[] }>("/text-to-speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: req.text,
      language_code: req.language,
      speaker: req.speaker,
      model: TTS_MODEL,
      pace: req.pace,
      speech_sample_rate: 24000,
      output_audio_codec: "mp3",
    }),
  });
  await charge("tts", ttsCost(req.text.length));
  const encoded = result.audios?.[0];
  if (!encoded) throw new Error("Text-to-speech returned no audio.");
  const audio = Buffer.from(encoded, "base64");
  await writeCache("tts", name, audio);
  return { audio, cached: false };
}
