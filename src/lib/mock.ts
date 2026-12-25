import { findFixturePage, fixtureBlocks, fixtureScript } from "./fixtures";
import type { GatedContext } from "./gate";
import {
  NARRATOR,
  SERVICES,
  isLanguage,
  type Character,
  type Emotion,
  type Fact,
  type Language,
  type PageScript,
  type ParsedPage,
  type PointDraft,
  type PointResult,
  type ScriptLine,
  type Service,
} from "./types";

const MOCK_PARSE_DELAY_MS = 1500;
const QUOTE = /“[^”]+”|"[^"]+"/g;
const MAX_POINTS_PER_PAGE = 8;

export function mockedServices(): Service[] {
  const value = (process.env.SARVAM_MOCK ?? "").trim().toLowerCase();
  if (!value || value === "0" || value === "false" || value === "none") return [];
  if (value === "1" || value === "true" || value === "all") return [...SERVICES];
  const wanted = new Set(value.split(",").map((s) => s.trim()));
  return SERVICES.filter((s) => wanted.has(s));
}

export function isMocked(service: Service): boolean {
  return mockedServices().includes(service);
}

export function mockJobId(language: Language, pageIndex: number): string {
  return `mock_${language}_${Math.max(0, pageIndex)}_${Date.now()}`;
}

export function mockJobResult(jobId: string, now = Date.now()): ParsedPage | null {
  const [, lang, page, started] = jobId.split("_");
  if (now - Number(started) < MOCK_PARSE_DELAY_MS) return null;
  const language: Language = isLanguage(lang) ? lang : "hi-IN";
  const texts = fixtureBlocks(language, Number(page) || 0);
  const step = 0.84 / texts.length;
  return {
    width: 1000,
    height: 1400,
    blocks: texts.map((text, i) => ({
      id: `b${i + 1}`,
      text,
      tag: i === 0 && texts[0].length < 40 ? "section-title" : "paragraph",
      order: i + 1,
      bbox: [0.08, 0.08 + i * step, 0.92, 0.08 + (i + 1) * step - 0.01],
    })),
  };
}

function emotionOf(text: string): Emotion {
  const end = text.replace(/[”"’'\s]+$/, "").slice(-1);
  if (end === "?") return "surprised";
  if (end === "!") return "excited";
  return "neutral";
}

function keywordsOf(text: string): string[] {
  const words = text
    .split(/[\s,।॥.!?;:“”"'()\-–—]+/)
    .map((w) => w.trim())
    .filter((w) => [...w].length >= 3);
  return [...new Set(words)].sort((a, b) => b.length - a.length).slice(0, 3);
}

function firstSentence(text: string): string {
  return (text.split(/(?<=[।॥.!?])\s+/)[0] ?? text).trim();
}

export function mockScript(language: Language, blocks: { id: string; text: string }[]): PageScript {
  const fixture = findFixturePage(language, blocks.map((b) => b.text));
  if (fixture >= 0) return fixtureScript(language, fixture, blocks.map((b) => b.id));

  const names = language === "kn-IN" ? ["ಪಾತ್ರ ೧", "ಪಾತ್ರ ೨"] : ["पात्र १", "पात्र २"];
  const lines: ScriptLine[] = [];
  const facts: Fact[] = [];
  const points: PointDraft[] = [];
  const used = new Set<string>();
  let turn = -1;
  const narrate = (blockId: string, text: string) => {
    const trimmed = text.trim();
    if (trimmed) lines.push({ blockId, speaker: NARRATOR, text: trimmed, emotion: emotionOf(trimmed) });
  };

  for (const block of blocks) {
    let cursor = 0;
    let speaker: string | null = null;
    for (const match of block.text.matchAll(QUOTE)) {
      narrate(block.id, block.text.slice(cursor, match.index));
      if (!speaker) {
        turn = (turn + 1) % names.length;
        speaker = names[turn];
        used.add(speaker);
      }
      lines.push({ blockId: block.id, speaker, text: match[0], emotion: emotionOf(match[0]) });
      facts.push({ blockId: block.id, speaker, fact: `${speaker} said ${match[0]}` });
      cursor = match.index + match[0].length;
    }
    narrate(block.id, block.text.slice(cursor));
    if (block.text.length >= 40 && points.length < MAX_POINTS_PER_PAGE) {
      const point = firstSentence(block.text);
      points.push({ blockId: block.id, point, keywords: keywordsOf(point) });
    }
  }

  const characters: Character[] = names
    .filter((n) => used.has(n))
    .map((name, i) => ({
      name,
      gender: i === 0 ? "female" : "male",
      age: "adult",
      description: "Placeholder speaker from free test mode.",
    }));
  return { characters, lines, facts, points };
}

export function mockAnswer(language: Language, character: string, context: GatedContext): string {
  const last = context.lines.at(-1)?.text ?? "";
  const own = [...context.lines].reverse().find((l) => l.speaker === character)?.text ?? last;
  if (character === NARRATOR) {
    return language === "kn-IN" ? `ಇಲ್ಲಿಯವರೆಗೆ ಕಥೆ ಇಲ್ಲಿಗೆ ಬಂದಿದೆ: ${last}` : `अब तक कहानी यहाँ तक पहुँची है: ${last}`;
  }
  return language === "kn-IN"
    ? `ನಾನು ${character}. ಇಲ್ಲಿಯವರೆಗೆ ನಾನು ಹೇಳಿದ್ದು: ${own} ಮುಂದೆ ಏನಾಗುತ್ತದೆ ಅಂತ ನನಗೂ ಗೊತ್ತಿಲ್ಲ!`
    : `मैं ${character} हूँ। अभी तक मैंने यही कहा है: ${own} आगे क्या होगा, यह मुझे भी नहीं पता!`;
}

export function mockScore(transcript: string, points: { id: string; keywords: string[] }[]): PointResult[] {
  const said = transcript.toLowerCase();
  return points.map((p) => {
    const found = p.keywords.filter((k) => said.includes(k.toLowerCase())).length;
    const need = Math.max(1, Math.ceil(p.keywords.length / 2));
    return {
      id: p.id,
      probability: p.keywords.length ? found / p.keywords.length : 0,
      hit: found >= need,
    };
  });
}

export function mockHint(language: Language, point: { point: string; keywords: string[] }): string {
  const clue = [...point.keywords].sort((a, b) => b.length - a.length)[0] ?? "";
  if (language === "kn-IN") {
    return clue ? `ಒಂದು ವಿಷಯ ಮರೆತೆ! ${clue} ಬಗ್ಗೆ ಯೋಚಿಸು, ಆಗ ಏನಾಯಿತು?` : "ಒಂದು ವಿಷಯ ಮರೆತೆ! ಇನ್ನೊಮ್ಮೆ ಯೋಚಿಸು.";
  }
  return clue ? `एक बात भूल गए! ${clue} के बारे में सोचो, तब क्या हुआ था?` : "एक बात भूल गए! फिर से सोचो।";
}
