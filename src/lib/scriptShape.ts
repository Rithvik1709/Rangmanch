import { EMOTIONS, NARRATOR, type Character, type Fact, type PageScript, type PointDraft, type ScriptLine } from "./types";
import { pick, records, text, toCharacters } from "./validate";

export interface ScriptBlock {
  id: string;
  text: string;
}

const MAX_LINE_CHARS = 2000;

function speakerName(value: unknown): string {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name || name.toLowerCase() === NARRATOR.toLowerCase()) return NARRATOR;
  return name.slice(0, 80);
}

export function splitLong(value: string): string[] {
  if (value.length <= MAX_LINE_CHARS) return [value];
  const sentences = value.split(/(?<=[।॥.!?])\s+/);
  const parts: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    for (let i = 0; i < sentence.length; i += MAX_LINE_CHARS) {
      const piece = sentence.slice(i, i + MAX_LINE_CHARS);
      if (current && current.length + piece.length + 1 > MAX_LINE_CHARS) {
        parts.push(current);
        current = piece;
      } else {
        current = current ? `${current} ${piece}` : piece;
      }
    }
  }
  if (current) parts.push(current);
  return parts;
}

export function normalise(raw: unknown, blocks: ScriptBlock[]): PageScript {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const order = new Map(blocks.map((b, i) => [b.id, i]));

  const characters = new Map<string, Character>();
  for (const c of toCharacters(data.characters)) {
    const name = speakerName(c.name);
    if (name !== NARRATOR && !characters.has(name)) characters.set(name, { ...c, name });
  }

  const lines: ScriptLine[] = [];
  for (const l of records(data.lines)) {
    const blockId = typeof l.blockId === "string" ? l.blockId : "";
    const value = typeof l.text === "string" ? l.text.trim() : "";
    if (!order.has(blockId) || !value) continue;
    const speaker = speakerName(l.speaker);
    if (speaker !== NARRATOR && !characters.has(speaker)) {
      characters.set(speaker, { name: speaker, gender: "unknown", age: "adult", description: "" });
    }
    const emotion = pick(l.emotion, EMOTIONS, "neutral");
    for (const part of splitLong(value)) lines.push({ blockId, speaker, text: part, emotion });
  }

  const covered = new Set(lines.map((l) => l.blockId));
  for (const block of blocks) {
    if (covered.has(block.id)) continue;
    for (const part of splitLong(block.text)) {
      lines.push({ blockId: block.id, speaker: NARRATOR, text: part, emotion: "neutral" });
    }
  }
  const indexed = lines.map((line, i) => ({ line, i }));
  indexed.sort((a, b) => order.get(a.line.blockId)! - order.get(b.line.blockId)! || a.i - b.i);

  const fallbackBlock = blocks.at(-1)?.id ?? "";
  const blockOr = (value: unknown) => (typeof value === "string" && order.has(value) ? value : fallbackBlock);

  const facts: Fact[] = records(data.facts, 200)
    .map((f) => ({ speaker: speakerName(f.speaker), fact: text(f.fact, 300), blockId: blockOr(f.blockId) }))
    .filter((f) => f.fact && (f.speaker === NARRATOR || characters.has(f.speaker)));

  const points: PointDraft[] = records(data.storyPoints, 8)
    .map((p) => ({
      point: text(p.point, 300),
      keywords: Array.isArray(p.keywords)
        ? p.keywords.filter((k): k is string => typeof k === "string" && k.trim().length > 0).map((k) => k.trim()).slice(0, 4)
        : [],
      blockId: blockOr(p.blockId),
    }))
    .filter((p) => p.point);

  const spoken = new Set(lines.map((l) => l.speaker));
  return {
    characters: [...characters.values()].filter((c) => spoken.has(c.name)),
    lines: indexed.map((x) => x.line),
    facts,
    points,
  };
}
