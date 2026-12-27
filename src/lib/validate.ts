import {
  AGES,
  EMOTIONS,
  GENDERS,
  type Age,
  type Character,
  type ChatTurn,
  type Emotion,
  type Gender,
  type StoryFact,
} from "./types";

export function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function records(value: unknown, max = Infinity): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is Record<string, unknown> => !!v && typeof v === "object").slice(0, max);
}

export function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function int(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.trunc(value) : fallback;
}

export function toCharacters(value: unknown): Character[] {
  return records(value, 100)
    .map((c) => ({
      name: text(c.name, 80),
      gender: pick<Gender>(c.gender, GENDERS, "unknown"),
      age: pick<Age>(c.age, AGES, "adult"),
      description: text(c.description, 300),
    }))
    .filter((c) => c.name);
}

export function toLines(value: unknown, max = 4000): { speaker: string; text: string; emotion: Emotion }[] {
  return records(value, max)
    .map((l) => ({ speaker: text(l.speaker, 80), text: text(l.text, 2500), emotion: pick<Emotion>(l.emotion, EMOTIONS, "neutral") }))
    .filter((l) => l.speaker && l.text);
}

export function toFacts(value: unknown): StoryFact[] {
  return records(value, 2000)
    .map((f) => ({ speaker: text(f.speaker, 80), fact: text(f.fact, 400), line: int(f.line, Number.MAX_SAFE_INTEGER) }))
    .filter((f) => f.speaker && f.fact);
}

export function toHistory(value: unknown): ChatTurn[] {
  return records(value, 12)
    .map((t) => ({ role: t.role === "assistant" ? ("assistant" as const) : ("user" as const), content: text(t.content, 1000) }))
    .filter((t) => t.content);
}

export function toPoints(value: unknown): { id: string; point: string; keywords: string[]; line: number }[] {
  return records(value, 60)
    .map((p) => ({
      id: text(p.id, 32),
      point: text(p.point, 400),
      keywords: Array.isArray(p.keywords) ? p.keywords.map((k: unknown) => text(k, 60)).filter(Boolean).slice(0, 6) : [],
      line: int(p.line, -1),
    }))
    .filter((p) => /^[A-Za-z0-9_-]+$/.test(p.id) && p.point);
}
