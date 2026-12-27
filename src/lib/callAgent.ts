import { speakerLabel } from "./palette";
import { LANGUAGES, NARRATOR, type Story } from "./types";

export const CALL_LIMIT_SECONDS = 3 * 60;
export const CALL_PLACEHOLDER_ID = "rangmanch";
export const CALL_STORY_CHARS = 6000;

export interface CallTurn {
  role: "user" | "bot";
  content: string;
}

export function callVariables(story: Story, character: string): Record<string, string> {
  const who = story.characters.find((c) => c.name === character);
  let text = "";
  for (const line of story.lines) {
    const entry = `${speakerLabel(line.speaker)}: ${line.text}\n`;
    if (text.length + entry.length > CALL_STORY_CHARS) break;
    text += entry;
  }
  return {
    character: character === NARRATOR ? speakerLabel(NARRATOR) : character,
    about_character: character === NARRATOR ? "The storyteller who narrated the whole play." : (who?.description ?? ""),
    story_title: story.title,
    story_language: LANGUAGES[story.language],
    story: text.trim(),
    moments: story.points.map((p, i) => `${i + 1}. ${p.point}`).join("\n"),
  };
}

export function listenerTranscript(turns: CallTurn[]): string {
  return turns
    .filter((t) => t.role === "user")
    .map((t) => t.content.trim())
    .filter(Boolean)
    .join(" ");
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
