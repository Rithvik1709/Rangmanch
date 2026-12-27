import type { Language, PageScript, Story, StoryFact, StoryLine, StoryPage, StoryPoint } from "./types";
import { castVoices } from "./voices";

const DAY_MS = 24 * 60 * 60 * 1000;

export function newStoryId(): string {
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function emptyStory(id: string, title: string, language: Language, now = Date.now()): Story {
  return {
    id,
    title,
    language,
    createdAt: now,
    updatedAt: now,
    pages: [],
    lines: [],
    characters: [],
    facts: [],
    points: [],
    cast: castVoices(language, []),
    heard: -1,
    finishedAt: null,
    recall: { attempts: [], remembered: [], completedAt: null },
  };
}

export function appendPage(story: Story, page: StoryPage, script: PageScript): Story {
  const pageIndex = story.pages.length;
  const base = story.lines.length;
  const lines: StoryLine[] = script.lines.map((l) => ({ ...l, page: pageIndex }));
  const lastLineOfBlock = new Map<string, number>();
  lines.forEach((l, i) => lastLineOfBlock.set(l.blockId, base + i));
  const end = base + Math.max(lines.length - 1, 0);

  const characters = [...story.characters];
  const names = new Set(characters.map((c) => c.name));
  for (const c of script.characters) {
    if (!names.has(c.name)) {
      characters.push(c);
      names.add(c.name);
    }
  }

  const facts: StoryFact[] = script.facts.map((f) => ({
    speaker: f.speaker,
    fact: f.fact,
    line: lastLineOfBlock.get(f.blockId) ?? end,
  }));

  const points: StoryPoint[] = script.points.map((p, i) => ({
    id: `pt${story.points.length + i + 1}`,
    point: p.point,
    keywords: p.keywords,
    line: lastLineOfBlock.get(p.blockId) ?? end,
  }));

  return {
    ...story,
    pages: [...story.pages, page],
    lines: [...story.lines, ...lines],
    characters,
    facts: [...story.facts, ...facts],
    points: [...story.points, ...points].sort((a, b) => a.line - b.line),
    cast: castVoices(story.language, characters, story.cast),
    finishedAt: lines.length ? null : story.finishedAt,
    recall: points.length ? { ...story.recall, completedAt: null } : story.recall,
  };
}

export function isFinished(story: Story): boolean {
  return story.lines.length > 0 && story.heard >= story.lines.length - 1;
}

export function markHeard(story: Story, index: number, now = Date.now()): Story {
  if (index <= story.heard || index >= story.lines.length) return story;
  const next = { ...story, heard: index };
  if (isFinished(next) && next.finishedAt === null) next.finishedAt = now;
  return next;
}

function dayOf(ms: number): string {
  return new Date(ms).toDateString();
}

export function recallDue(story: Story, now = Date.now()): boolean {
  if (!isFinished(story) || story.finishedAt === null || story.recall.completedAt !== null) return false;
  if (!story.points.length) return false;
  return dayOf(now) !== dayOf(story.finishedAt) && now > story.finishedAt;
}

export function skipToTomorrow(story: Story): Story {
  if (story.finishedAt === null) return story;
  return { ...story, finishedAt: story.finishedAt - DAY_MS };
}

export function missedPoints(story: Story): StoryPoint[] {
  const remembered = new Set(story.recall.remembered);
  return story.points.filter((p) => !remembered.has(p.id));
}

export function recordAttempt(story: Story, transcript: string, hits: string[], now = Date.now()): Story {
  const remembered = [...new Set([...story.recall.remembered, ...hits])];
  const done = story.points.every((p) => remembered.includes(p.id));
  return {
    ...story,
    recall: {
      attempts: [...story.recall.attempts, { at: now, transcript, hits }],
      remembered,
      completedAt: done ? now : story.recall.completedAt,
    },
  };
}

export function leadCharacter(story: Story): string | null {
  const counts = new Map<string, number>();
  for (const line of story.lines) {
    if (story.characters.some((c) => c.name === line.speaker)) {
      counts.set(line.speaker, (counts.get(line.speaker) ?? 0) + 1);
    }
  }
  let best: string | null = null;
  for (const [name, count] of counts) if (best === null || count > (counts.get(best) ?? 0)) best = name;
  return best;
}

export function withRoman(story: Story, romans: Record<string, string>): Story {
  const current = story.romans ?? {};
  const fresh = Object.entries(romans).filter(([text, roman]) => roman && current[text] !== roman);
  if (!fresh.length) return story;
  return { ...story, romans: { ...current, ...Object.fromEntries(fresh) } };
}
