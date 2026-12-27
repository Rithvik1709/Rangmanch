import { castVoices } from "./voices";
import { isLanguage, type Character, type RecallState, type Story, type StoryFact, type StoryLine, type StoryPage, type StoryPoint } from "./types";

interface PageFile extends Omit<StoryPage, "photo"> {
  photo: string | null;
}

export interface StoryFile extends Omit<Story, "pages"> {
  format: "rangmanch-story";
  version: 1;
  pages: PageFile[];
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the photo."));
    reader.readAsDataURL(blob);
  });
}

async function fromDataUrl(value: string | null): Promise<Blob | null> {
  if (!value || !value.startsWith("data:image/")) return null;
  return (await fetch(value)).blob();
}

export async function exportStory(story: Story): Promise<Blob> {
  const pages = await Promise.all(
    story.pages.map(async (p) => ({ ...p, photo: p.photo ? await toDataUrl(p.photo) : null })),
  );
  const file: StoryFile = { ...story, format: "rangmanch-story", version: 1, pages };
  return new Blob([JSON.stringify(file)], { type: "application/json" });
}

function list<T>(value: unknown, keep: (item: Record<string, unknown>) => boolean): T[] {
  return Array.isArray(value) ? (value.filter((item) => item && typeof item === "object" && keep(item)) as T[]) : [];
}

function numberOr<T>(value: unknown, fallback: T): number | T {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function recallOf(value: unknown): RecallState {
  const recall = value && typeof value === "object" ? (value as Partial<RecallState>) : {};
  return {
    attempts: Array.isArray(recall.attempts) ? recall.attempts : [],
    remembered: Array.isArray(recall.remembered) ? recall.remembered.filter((r) => typeof r === "string") : [],
    completedAt: typeof recall.completedAt === "number" ? recall.completedAt : null,
  };
}

export async function importStory(raw: unknown, id?: string): Promise<Story> {
  const file = raw as Partial<StoryFile>;
  if (!file || file.format !== "rangmanch-story" || !isLanguage(file.language) || !Array.isArray(file.pages) || !Array.isArray(file.lines)) {
    throw new Error("That isn't a Rangmanch story file.");
  }
  const language = file.language;
  const pageFiles = list<PageFile>(file.pages, (p) => typeof p.id === "string" && Array.isArray(p.blocks));
  const pages: StoryPage[] = await Promise.all(
    pageFiles.map(async (p) => ({ id: p.id, blocks: p.blocks, addedAt: numberOr(p.addedAt, Date.now()), photo: await fromDataUrl(p.photo) })),
  );
  const lines = list<StoryLine>(file.lines, (l) => typeof l.text === "string" && typeof l.speaker === "string");
  const characters = list<Character>(file.characters, (c) => typeof c.name === "string");
  const facts = list<StoryFact>(file.facts, (f) => typeof f.fact === "string" && typeof f.speaker === "string");
  const points = list<StoryPoint>(file.points, (p) => typeof p.id === "string" && typeof p.point === "string" && Array.isArray(p.keywords));
  const cast = file.cast && typeof file.cast === "object" ? (file.cast as Record<string, string>) : {};
  const heard = Math.min(Math.max(numberOr(file.heard, -1), -1), lines.length - 1);
  const now = Date.now();
  return {
    id: id ?? (typeof file.id === "string" ? file.id : `s${now.toString(36)}`),
    title: typeof file.title === "string" && file.title.trim() ? file.title : "Untitled story",
    language,
    createdAt: numberOr(file.createdAt, now),
    updatedAt: now,
    pages,
    lines,
    characters,
    facts,
    points,
    cast: castVoices(language, characters, cast),
    heard,
    finishedAt: numberOr(file.finishedAt, null),
    recall: recallOf(file.recall),
    ...(file.romans && typeof file.romans === "object" ? { romans: file.romans } : {}),
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
