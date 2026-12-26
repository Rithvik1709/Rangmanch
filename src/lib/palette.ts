import { NARRATOR, type Character } from "./types";

export const NARRATOR_COLOR = "#8a6414";

export const PUPPET_COLORS = ["#b3342b", "#2f5d8a", "#c98a1a", "#4f7a3a", "#8a2f6b", "#c4552a", "#2f7a72", "#6b3a1f"];

export function colorMap(characters: Character[]): (speaker: string) => string {
  const index = new Map(characters.map((c, i) => [c.name, i]));
  return (speaker) =>
    speaker === NARRATOR ? NARRATOR_COLOR : PUPPET_COLORS[(index.get(speaker) ?? 0) % PUPPET_COLORS.length];
}

export function speakerLabel(speaker: string): string {
  return speaker === NARRATOR ? "Sutradhar" : speaker;
}
