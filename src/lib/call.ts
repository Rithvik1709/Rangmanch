import "server-only";
import { callCost, refund, reserve } from "./budget";
import { isMocked } from "./mock";
import { HttpError, SarvamError } from "./sarvam";

const RUNTIME_URL = "https://apps.sarvam.ai/api/app-runtime";
export const MAX_CALL_MINUTES = 3;
const COOLDOWN_MS = 30_000;

let lastLinkAt = 0;

interface CallConfig {
  org: string;
  workspace: string;
  app: string;
  key: string;
  version: string;
}

function callConfig(): CallConfig {
  return {
    org: process.env.SAMVAAD_ORG_ID?.trim() ?? "",
    workspace: process.env.SAMVAAD_WORKSPACE_ID?.trim() ?? "",
    app: process.env.SAMVAAD_APP_ID?.trim() ?? "",
    key: (process.env.SAMVAAD_API_KEY || process.env.SARVAM_API_KEY || "").trim(),
    version: process.env.SAMVAAD_APP_VERSION?.trim() ?? "",
  };
}

export function callReady(): boolean {
  const c = callConfig();
  return !isMocked("call") && !!(c.org && c.workspace && c.app && c.key);
}

export async function signedCallUrl(): Promise<{ url: string; reference_id: string }> {
  if (isMocked("call")) throw new HttpError(400, "Phone calls are off in free test mode. Clear SARVAM_MOCK to use them.");
  const c = callConfig();
  if (!c.org || !c.workspace || !c.app || !c.key) {
    throw new HttpError(400, "Set SAMVAAD_ORG_ID, SAMVAAD_WORKSPACE_ID and SAMVAAD_APP_ID to turn on calls.");
  }
  const now = Date.now();
  if (now - lastLinkAt < COOLDOWN_MS) throw new HttpError(429, "A call started a moment ago. Wait a few seconds before starting another.");
  lastLinkAt = now;
  const cost = callCost(MAX_CALL_MINUTES);
  try {
    await reserve("call", cost);
  } catch (error) {
    lastLinkAt = 0;
    throw error;
  }
  try {
    const path = ["orgs", c.org, "workspaces", c.workspace, "apps", c.app, "url"].map(encodeURIComponent).join("/");
    const query = new URLSearchParams({ interaction_type: "call" });
    if (/^\d+$/.test(c.version)) query.set("version", c.version);
    const res = await fetch(`${RUNTIME_URL}/${path}?${query}`, { headers: { "X-API-Key": c.key }, cache: "no-store" });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new SarvamError(res.status, `Sarvam Voice Agents failed (${res.status}): ${body.slice(0, 400)}`);
    }
    const data = (await res.json().catch(() => null)) as { url?: unknown; reference_id?: unknown } | null;
    if (typeof data?.url !== "string" || typeof data.reference_id !== "string") {
      throw new HttpError(502, "Sarvam Voice Agents didn't return a call link. Check that the agent has a committed version.");
    }
    return { url: data.url, reference_id: data.reference_id };
  } catch (error) {
    lastLinkAt = 0;
    await refund("call", cost);
    throw error;
  }
}
