import "server-only";
import { PRICES_INR, charge, ensureBudget } from "./budget";
import { hashOf, readCache, readJson, removeCache, writeCache, writeJson } from "./cache";
import { isMocked, mockJobId, mockJobResult } from "./mock";
import { sarvamJson } from "./sarvam";
import type { BBox, Language, PageBlock, ParsedPage, ParseStatusResponse } from "./types";

interface RawBlock {
  block_id: string;
  text?: string | null;
  layout_tag?: string | null;
  reading_order?: number | null;
  bbox_norm?: number[] | null;
}

interface RawPage {
  page_num: number;
  image_width?: number;
  image_height?: number;
  blocks?: RawBlock[];
}

interface RawDocument {
  status?: string;
  error?: unknown;
  pages?: RawPage[];
}

interface RawResults {
  status?: string;
  usage?: { pages_processed?: number };
  documents?: RawDocument[];
}

const SKIPPED_TAGS = new Set([
  "page-number",
  "folio",
  "header",
  "footer",
  "footnote",
  "image",
  "image-caption",
  "photograph",
  "chart",
  "diagram",
  "advertisement",
  "signature",
  "table",
  "table-caption",
  "formula",
]);

const DONE = new Set(["completed", "partially_completed"]);
const FAILED = new Set(["failed", "rejected"]);

export function isJobId(value: string): boolean {
  return /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

const CACHED = "cached_";
const MOCK = "mock_";

export async function startParse(file: Blob, filename: string, language: Language, pageIndex = 0): Promise<string> {
  const key = `${language}-${hashOf(new Uint8Array(await file.arrayBuffer()))}`;
  if (await readJson<ParsedPage>("parse", `${key}.json`)) return `${CACHED}${key}`;
  if (isMocked("parse")) return mockJobId(language, pageIndex);
  await ensureBudget(PRICES_INR.parsePage);
  const form = new FormData();
  form.append("file", file, filename);
  form.append("language", language);
  form.append("output_format", "json");
  form.append("content_type", "printed");
  form.append("model", "sarvam-vision-v1");
  const job = await sarvamJson<{ job_id: string }>("/doc-ai/v1/job/parse", {
    method: "POST",
    body: form,
  });
  if (isJobId(job.job_id)) await writeCache("parse-jobs", job.job_id, key);
  return job.job_id;
}

export async function checkParse(jobId: string): Promise<ParseStatusResponse> {
  if (jobId.startsWith(CACHED)) {
    const page = await readJson<ParsedPage>("parse", `${jobId.slice(CACHED.length)}.json`);
    return page ? { status: "done", page } : { status: "failed", error: "The saved reading of this page is missing." };
  }
  if (jobId.startsWith(MOCK)) {
    const page = mockJobResult(jobId);
    return page ? { status: "done", page } : { status: "pending", upstream: "test mode" };
  }
  const status = await sarvamJson<Record<string, unknown>>(`/doc-ai/v1/job/${jobId}/status`);
  const state = String(status.status ?? status.job_state ?? "").toLowerCase();
  if (FAILED.has(state)) {
    return { status: "failed", error: `Parse job ${state}: ${JSON.stringify(status).slice(0, 400)}` };
  }
  if (!DONE.has(state)) return { status: "pending", upstream: state || "unknown" };
  const results = await sarvamJson<RawResults>(`/doc-ai/v1/job/${jobId}/results`);
  const page = toParsedPage(results);
  const key = (await readCache("parse-jobs", jobId))?.toString("utf8");
  if (key) {
    await removeCache("parse-jobs", jobId);
    await charge("parse", PRICES_INR.parsePage * Math.max(1, results.usage?.pages_processed ?? 1));
    if (page) await writeJson("parse", `${key}.json`, page);
  }
  if (!page) return { status: "failed", error: "Parse finished but returned no readable text." };
  return { status: "done", page };
}

function normaliseTag(tag: string | null | undefined): string {
  return (tag ?? "paragraph").trim().toLowerCase().replace(/[\s_]+/g, "-");
}

function cleanText(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/^#+\s*/gm, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

function toBBox(value: number[] | null | undefined): BBox | null {
  if (!value || value.length !== 4 || value.some((n) => typeof n !== "number" || Number.isNaN(n))) {
    return null;
  }
  const [x1, y1, x2, y2] = value.map((n) => Math.min(1, Math.max(0, n)));
  return [x1, y1, x2, y2];
}

function toParsedPage(results: RawResults): ParsedPage | null {
  const doc = results.documents?.find((d) => d.pages?.length);
  const raw = doc?.pages?.slice().sort((a, b) => a.page_num - b.page_num)[0];
  if (!raw) return null;
  const blocks: PageBlock[] = (raw.blocks ?? [])
    .map((b, i) => ({
      id: b.block_id || `b${i + 1}`,
      text: cleanText(b.text ?? ""),
      tag: normaliseTag(b.layout_tag),
      order: b.reading_order ?? i + 1,
      bbox: toBBox(b.bbox_norm),
    }))
    .filter((b) => b.text.length > 0 && !SKIPPED_TAGS.has(b.tag))
    .sort((a, b) => a.order - b.order);
  if (!blocks.length) return null;
  return { width: raw.image_width ?? 0, height: raw.image_height ?? 0, blocks };
}
