import "server-only";
import { charge, ensureBudget, translitCost } from "./budget";
import { hashOf, readCache, writeCache } from "./cache";
import { isMocked } from "./mock";
import { romanise, splitForLimit } from "./romanise";
import { sarvamJson } from "./sarvam";
import type { Language } from "./types";

export const MAX_ROMAN_CHARS = 2500;
export const MAX_ROMAN_LINES = 12;
const REQUEST_LIMIT = 900;
const CACHE_VERSION = "translit-v1";

export interface Romanised {
  roman: string;
  live: boolean;
}

export async function romaniseLine(language: Language, text: string): Promise<Romanised> {
  const name = `${hashOf(CACHE_VERSION, language, text)}.txt`;
  const hit = await readCache("translit", name);
  if (hit) return { roman: hit.toString("utf8"), live: true };
  if (isMocked("translit")) return { roman: romanise(text, language), live: false };

  await ensureBudget(translitCost(text.length));
  const parts: string[] = [];
  for (const chunk of splitForLimit(text, REQUEST_LIMIT)) {
    const result = await sarvamJson<{ transliterated_text?: string }>("/transliterate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: chunk, source_language_code: language, target_language_code: "en-IN" }),
    });
    await charge("translit", translitCost(chunk.length));
    parts.push((result.transliterated_text ?? "").trim());
  }
  const roman = parts.filter(Boolean).join(" ");
  if (!roman) throw new Error("Transliteration returned no text.");
  await writeCache("translit", name, roman);
  return { roman, live: true };
}

export async function romaniseLines(language: Language, texts: string[]): Promise<Romanised[]> {
  const results: Romanised[] = [];
  for (const text of texts) results.push(await romaniseLine(language, text));
  return results;
}
