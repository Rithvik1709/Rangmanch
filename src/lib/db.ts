import type { Story } from "./types";

const DB_NAME = "rangmanch";
const STORE = "stories";
const VERSION = 1;

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      opening = null;
      reject(request.error ?? new Error("Could not open saved stories."));
    };
  });
  return opening;
}

function failure(error: DOMException | null): Error {
  if (error?.name === "QuotaExceededError") {
    return new Error("This browser is out of space for saved stories. Delete a story or use smaller photos, then try again.");
  }
  return error ?? new Error("Saved stories are unavailable.");
}

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = action(transaction.objectStore(STORE));
        let result: T;
        request.onsuccess = () => {
          result = request.result as T;
        };
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = () => reject(failure(transaction.error ?? request.error));
        transaction.onabort = () => reject(failure(transaction.error ?? request.error));
      }),
  );
}

export async function listStories(): Promise<Story[]> {
  const stories = await run<Story[]>("readonly", (s) => s.getAll());
  return stories.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getStory(id: string): Promise<Story | null> {
  return (await run<Story | undefined>("readonly", (s) => s.get(id))) ?? null;
}

export async function saveStory(story: Story): Promise<void> {
  await run("readwrite", (s) => s.put(story));
}

export async function deleteStory(id: string): Promise<void> {
  await run("readwrite", (s) => s.delete(id));
}
