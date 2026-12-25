import { buildScript, type ScriptBlock } from "@/lib/script";
import { errorResponse } from "@/lib/sarvam";
import { isLanguage } from "@/lib/types";
import { records, text } from "@/lib/validate";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_BLOCKS = 80;
const MAX_CHARS = 12000;

function toBlocks(value: unknown): ScriptBlock[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_BLOCKS) return null;
  const blocks = records(value)
    .map((b) => ({ id: text(b.id, 64), text: text(b.text, MAX_CHARS) }))
    .filter((b) => b.id && b.text);
  return blocks.length ? blocks : null;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const language = body?.language;
    const blocks = toBlocks(body?.blocks);
    const known = Array.isArray(body?.knownCharacters)
      ? body.knownCharacters.map((n: unknown) => text(n, 80)).filter(Boolean).slice(0, 50)
      : [];
    if (!isLanguage(language)) return Response.json({ error: "Unsupported language." }, { status: 400 });
    if (!blocks) return Response.json({ error: "Send between 1 and 80 text blocks." }, { status: 400 });
    if (blocks.reduce((n, b) => n + b.text.length, 0) > MAX_CHARS) {
      return Response.json({ error: "That page has too much text for one script." }, { status: 413 });
    }
    return Response.json(await buildScript(language, blocks, known));
  } catch (error) {
    return errorResponse(error);
  }
}
