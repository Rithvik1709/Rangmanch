import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const SAFE_NAME = /^[A-Za-z0-9_.-]{1,200}$/;

function location(namespace: string, name: string): string {
  if (!SAFE_NAME.test(namespace) || !SAFE_NAME.test(name)) throw new Error("Invalid cache name.");
  const custom = process.env.CACHE_DIR;
  return custom ? path.resolve(custom, namespace, name) : path.join(process.cwd(), ".cache", namespace, name);
}

export function hashOf(...parts: (string | Uint8Array)[]): string {
  const hash = createHash("sha256");
  for (const part of parts) {
    hash.update(part);
    hash.update("\u0000");
  }
  return hash.digest("hex");
}

function demoLocation(namespace: string, name: string): string {
  return path.join(process.cwd(), "demo-cache", namespace, name);
}

export async function readCache(namespace: string, name: string): Promise<Buffer | null> {
  const local = await readFile(location(namespace, name)).catch(() => null);
  if (local) return local;
  return readFile(demoLocation(namespace, name)).catch(() => null);
}

export async function writeCache(namespace: string, name: string, data: string | Uint8Array): Promise<void> {
  const file = location(namespace, name);
  await mkdir(path.dirname(file), { recursive: true })
    .then(() => writeFile(file, data))
    .catch(() => undefined);
}

export async function removeCache(namespace: string, name: string): Promise<void> {
  await unlink(location(namespace, name)).catch(() => undefined);
}

export async function readJson<T>(namespace: string, name: string): Promise<T | null> {
  const data = await readCache(namespace, name);
  if (!data) return null;
  try {
    return JSON.parse(data.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export async function writeJson(namespace: string, name: string, value: unknown): Promise<void> {
  await writeCache(namespace, name, JSON.stringify(value));
}
