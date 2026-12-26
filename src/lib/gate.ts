import { NARRATOR, type Character, type StoryFact } from "./types";

export interface GateSource {
  lines: { speaker: string; text: string }[];
  facts: StoryFact[];
  characters: Character[];
}

export interface GatedContext {
  heard: number;
  lines: { speaker: string; text: string }[];
  facts: StoryFact[];
  characters: Character[];
}

export function gate(source: GateSource, heard: number): GatedContext {
  const upTo = Math.min(Math.max(Math.trunc(heard), -1), source.lines.length - 1);
  const lines = source.lines.slice(0, upTo + 1);
  const spoken = new Set(lines.map((l) => l.speaker));
  return {
    heard: upTo,
    lines,
    facts: source.facts.filter((f) => f.line <= upTo),
    characters: source.characters.filter((c) => spoken.has(c.name)),
  };
}

export function askable(context: GatedContext): string[] {
  if (!context.lines.length) return [];
  return [NARRATOR, ...context.characters.map((c) => c.name)];
}

export function recentLines(lines: { speaker: string; text: string }[], maxChars: number): string {
  const picked: string[] = [];
  let total = 0;
  for (let i = lines.length - 1; i >= 0; i--) {
    const entry = `${lines[i].speaker}: ${lines[i].text}`;
    if (total + entry.length > maxChars && picked.length) break;
    picked.unshift(entry);
    total += entry.length + 1;
  }
  return picked.join("\n");
}
