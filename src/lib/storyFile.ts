import { isLanguage, type Story, type StoryPage } from "./types";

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

export async function importStory(raw: unknown, id?: string): Promise<Story> {
  const file = raw as Partial<StoryFile>;
  if (!file || file.format !== "rangmanch-story" || !isLanguage(file.language) || !Array.isArray(file.pages) || !Array.isArray(file.lines)) {
    throw new Error("That isn't a Rangmanch story file.");
  }
  const pages: StoryPage[] = await Promise.all(
    file.pages.map(async (p) => ({ id: p.id, blocks: p.blocks, addedAt: p.addedAt, photo: await fromDataUrl(p.photo) })),
  );
  const { format: _format, version: _version, ...rest } = file as StoryFile;
  return { ...rest, id: id ?? rest.id, pages, updatedAt: Date.now() };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
