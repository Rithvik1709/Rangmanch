import "server-only";

const BASE_URL = "https://api.sarvam.ai";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export class SarvamError extends HttpError {}

function apiKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new HttpError(500, "SARVAM_API_KEY is not set. Add it to .env.local or turn on SARVAM_MOCK.");
  return key;
}

export async function sarvamFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("api-subscription-key", apiKey());
  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers, cache: "no-store" });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new SarvamError(res.status, `Sarvam ${path} failed (${res.status}): ${body.slice(0, 600)}`);
  }
  return res;
}

export async function sarvamJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await sarvamFetch(path, init);
  return (await res.json()) as T;
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  const message = error instanceof Error ? error.message : "Unexpected error";
  return Response.json({ error: message }, { status: 500 });
}
