export const LANGUAGES = {
  "hi-IN": "Hindi",
  "kn-IN": "Kannada",
} as const;

export type Language = keyof typeof LANGUAGES;

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && value in LANGUAGES;
}

export type BBox = [number, number, number, number];

export interface PageBlock {
  id: string;
  text: string;
  tag: string;
  order: number;
  bbox: BBox | null;
}

export interface ParsedPage {
  width: number;
  height: number;
  blocks: PageBlock[];
}

export type ParseStatusResponse =
  | { status: "pending"; upstream: string }
  | { status: "done"; page: ParsedPage }
  | { status: "failed"; error: string };

export const GENDERS = ["male", "female", "unknown"] as const;
export type Gender = (typeof GENDERS)[number];

export const AGES = ["child", "adult", "elder"] as const;
export type Age = (typeof AGES)[number];

export const EMOTIONS = ["neutral", "happy", "sad", "angry", "excited", "fearful", "surprised", "tender"] as const;
export type Emotion = (typeof EMOTIONS)[number];

export const NARRATOR = "Narrator";

export interface Character {
  name: string;
  gender: Gender;
  age: Age;
  description: string;
}

export interface ScriptLine {
  blockId: string;
  speaker: string;
  text: string;
  emotion: Emotion;
}

export interface Fact {
  speaker: string;
  fact: string;
  blockId: string;
}

export interface PointDraft {
  point: string;
  keywords: string[];
  blockId: string;
}

export interface PageScript {
  characters: Character[];
  lines: ScriptLine[];
  facts: Fact[];
  points: PointDraft[];
}

export interface StoryLine extends ScriptLine {
  page: number;
}

export interface StoryFact {
  speaker: string;
  fact: string;
  line: number;
}

export interface StoryPoint {
  id: string;
  point: string;
  keywords: string[];
  line: number;
}

export interface StoryPage {
  id: string;
  blocks: PageBlock[];
  photo: Blob | null;
  addedAt: number;
}

export interface RecallAttempt {
  at: number;
  transcript: string;
  hits: string[];
}

export interface RecallState {
  attempts: RecallAttempt[];
  remembered: string[];
  completedAt: number | null;
}

export interface Story {
  id: string;
  title: string;
  language: Language;
  createdAt: number;
  updatedAt: number;
  pages: StoryPage[];
  lines: StoryLine[];
  characters: Character[];
  facts: StoryFact[];
  points: StoryPoint[];
  cast: Record<string, string>;
  heard: number;
  finishedAt: number | null;
  recall: RecallState;
  romans?: Record<string, string>;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface PointResult {
  id: string;
  probability: number;
  hit: boolean;
}

export const SERVICES = ["parse", "script", "tts", "stt", "chat", "score", "translit", "call"] as const;
export type Service = (typeof SERVICES)[number];

export interface UsageSummary {
  mocked: Service[];
  spentInr: number;
  budgetInr: number;
  calls: Record<Service, number>;
  callReady: boolean;
}
