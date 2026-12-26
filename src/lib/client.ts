import type {
  ChatTurn,
  Language,
  PageScript,
  ParsedPage,
  ParseStatusResponse,
  PointResult,
  Story,
  StoryPoint,
  UsageSummary,
} from "./types";

export type Clip = { kind: "audio"; url: string } | { kind: "browser" };

const POLL_MS = 2000;
const PARSE_TIMEOUT_MS = 4 * 60 * 1000;

async function readError(res: Response): Promise<string> {
  const body = await res.json().catch(() => null);
  return body?.error ?? `Request failed (${res.status})`;
}

async function asJson<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await readError(res));
  return (await res.json()) as T;
}

function postJson(url: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function downscaleImage(file: Blob, maxSide = 1800): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("This browser can't read that photo. Try a JPEG or PNG.");
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not prepare the photo."))), "image/jpeg", 0.88),
  );
}

export async function parsePage(
  image: Blob,
  language: Language,
  pageIndex: number,
  onStatus: (status: string) => void,
  signal: AbortSignal,
): Promise<ParsedPage> {
  const form = new FormData();
  form.append("file", image, "page.jpg");
  form.append("language", language);
  form.append("page", String(pageIndex));
  const { jobId } = await asJson<{ jobId: string }>(await fetch("/api/parse", { method: "POST", body: form, signal }));
  const started = Date.now();
  while (Date.now() - started < PARSE_TIMEOUT_MS) {
    await sleep(POLL_MS);
    signal.throwIfAborted();
    const result = await asJson<ParseStatusResponse>(await fetch(`/api/parse/${jobId}`, { signal }));
    if (result.status === "done") return result.page;
    if (result.status === "failed") throw new Error(result.error);
    onStatus(result.upstream);
  }
  throw new Error("Reading the page took too long. Try again.");
}

export async function makeScript(
  language: Language,
  blocks: { id: string; text: string }[],
  knownCharacters: string[],
  signal: AbortSignal,
): Promise<PageScript> {
  return asJson<PageScript>(await postJson("/api/script", { language, blocks, knownCharacters }, signal));
}

export async function speak(text: string, speaker: string, language: Language, pace: number): Promise<Clip> {
  const res = await postJson("/api/tts", { text, speaker, language, pace });
  if (!res.ok) throw new Error(await readError(res));
  if (res.headers.get("content-type")?.includes("application/json")) return { kind: "browser" };
  return { kind: "audio", url: URL.createObjectURL(await res.blob()) };
}

export async function transcribeClip(clip: Blob, seconds: number, language: Language): Promise<string | null> {
  const form = new FormData();
  form.append("file", clip, "clip");
  form.append("language", language);
  form.append("seconds", String(Math.round(seconds)));
  const result = await asJson<{ transcript?: string; mock?: boolean }>(await fetch("/api/listen", { method: "POST", body: form }));
  return result.mock ? null : (result.transcript ?? "");
}

function storyContext(story: Story) {
  return {
    lines: story.lines.map((l) => ({ speaker: l.speaker, text: l.text })),
    facts: story.facts,
    characters: story.characters,
  };
}

export async function askCharacter(
  story: Story,
  character: string,
  question: string,
  history: ChatTurn[],
): Promise<{ answer: string; heard: number }> {
  return asJson(
    await postJson("/api/ask", {
      language: story.language,
      character,
      question,
      history,
      heard: story.heard,
      ...storyContext(story),
    }),
  );
}

export async function scoreRecall(story: Story, transcript: string, points: StoryPoint[]): Promise<PointResult[]> {
  const { results } = await asJson<{ results: PointResult[] }>(
    await postJson("/api/recall/score", {
      language: story.language,
      transcript,
      points: points.map((p) => ({ id: p.id, point: p.point, keywords: p.keywords })),
    }),
  );
  return results;
}

export interface HintReply {
  hint: string;
  checkedBy: "prism" | "keywords";
  rewrites: number;
}

export async function recallHint(story: Story, character: string, point: StoryPoint, transcript: string): Promise<HintReply> {
  return asJson<HintReply>(
    await postJson("/api/recall/hint", {
      language: story.language,
      character,
      point: { id: point.id, point: point.point, keywords: point.keywords, line: point.line },
      transcript,
      ...storyContext(story),
    }),
  );
}

export async function romanise(language: Language, texts: string[]): Promise<{ romans: string[]; live: boolean[] }> {
  return asJson(await postJson("/api/transliterate", { language, texts }));
}

export async function fetchUsage(): Promise<UsageSummary> {
  return asJson<UsageSummary>(await fetch("/api/usage", { cache: "no-store" }));
}

export function textToPage(text: string): ParsedPage {
  const blocks = text
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t, i) => ({ id: `b${i + 1}`, text: t, tag: "paragraph", order: i + 1, bbox: null }));
  return { width: 0, height: 0, blocks };
}
