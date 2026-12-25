import { startParse } from "@/lib/parse";
import { errorResponse } from "@/lib/sarvam";
import { isLanguage } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const language = form.get("language");
    if (!(file instanceof Blob) || file.size === 0) {
      return Response.json({ error: "Attach a page photo." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return Response.json({ error: "Use a JPEG or PNG photo." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return Response.json({ error: "The photo is larger than 20 MB." }, { status: 413 });
    }
    if (!isLanguage(language)) {
      return Response.json({ error: "Unsupported language." }, { status: 400 });
    }
    const filename = file.type === "image/png" ? "page.png" : "page.jpg";
    const page = Number(form.get("page"));
    const jobId = await startParse(file, filename, language, Number.isInteger(page) && page >= 0 ? page : 0);
    return Response.json({ jobId });
  } catch (error) {
    return errorResponse(error);
  }
}
