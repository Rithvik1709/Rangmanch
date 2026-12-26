"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { downscaleImage, makeScript, parsePage, textToPage } from "@/lib/client";
import { fixturePageCount, sampleText } from "@/lib/fixtures";
import { htmlLang, type PageScript, type ParsedPage, type Story, type StoryPage } from "@/lib/types";

type Mode = "photo" | "text";
type Phase = "idle" | "reading" | "scripting";

interface Props {
  story: Story;
  parseMocked: boolean;
  onAdded: (page: StoryPage, script: PageScript, timings: { read?: number; script: number }) => void;
}

function useElapsed(active: boolean): number {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = Date.now();
    setMs(0);
    const id = setInterval(() => setMs(Date.now() - start), 250);
    return () => clearInterval(id);
  }, [active]);
  return ms;
}

export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

export function AddPage({ story, parseMocked, onAdded }: Props) {
  const [mode, setMode] = useState<Mode>("photo");
  const [phase, setPhase] = useState<Phase>("idle");
  const [upstream, setUpstream] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pasted, setPasted] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const busy = phase !== "idle";
  const elapsed = useElapsed(busy);
  const pageIndex = story.pages.length;

  useEffect(() => () => abortRef.current?.abort(), []);

  async function run(load: (signal: AbortSignal) => Promise<ParsedPage>, photo: Blob | null, timed: boolean) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setUpstream("");
    try {
      setPhase("reading");
      const readStart = Date.now();
      const parsed = await load(controller.signal);
      const read = timed ? Date.now() - readStart : undefined;
      if (!parsed.blocks.length) throw new Error("No text found on this page.");
      const pageId = `pg${Date.now().toString(36)}`;
      const blocks = parsed.blocks.map((b) => ({ ...b, id: `${pageId}-${b.id}` }));
      setPhase("scripting");
      const scriptStart = Date.now();
      const script = await makeScript(
        story.language,
        blocks.map((b) => ({ id: b.id, text: b.text })),
        story.characters.map((c) => c.name),
        controller.signal,
      );
      onAdded({ id: pageId, blocks, photo, addedAt: Date.now() }, script, { read, script: Date.now() - scriptStart });
      setPasted("");
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      if (!controller.signal.aborted) setPhase("idle");
    }
  }

  async function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const image = await downscaleImage(file);
      await run((signal) => parsePage(image, story.language, pageIndex, setUpstream, signal), image, true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that photo.");
    }
  }

  return (
    <div className="add-page">
      <div className="tabs" role="tablist">
        {(["photo", "text"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            className={mode === m ? "is-selected" : ""}
            onClick={() => setMode(m)}
            disabled={busy}
          >
            {m === "photo" ? "Page photo" : "Paste text"}
          </button>
        ))}
      </div>

      {mode === "photo" ? (
        <label className={`upload${busy ? " is-disabled" : ""}`}>
          <input type="file" accept="image/*" capture="environment" onChange={onPhoto} disabled={busy} />
          <strong>{pageIndex ? `Snap page ${pageIndex + 1}` : "Snap the first page"}</strong>
          <small>A clear, flat photo of one printed page works best.</small>
          {parseMocked && <small className="notice">Test mode: the text comes from the sample story, not your photo.</small>}
        </label>
      ) : (
        <div className="paste">
          <textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder="Paste one page of the story. Leave a blank line between paragraphs."
            rows={6}
            lang={htmlLang(story.language)}
            disabled={busy}
          />
          <div className="actions">
            <button
              type="button"
              className="primary"
              onClick={() => void run(async () => textToPage(pasted), null, false)}
              disabled={busy || !pasted.trim()}
            >
              Add this page
            </button>
            <button
              type="button"
              onClick={() => setPasted(sampleText(story.language, pageIndex % fixturePageCount(story.language)))}
              disabled={busy}
            >
              Use sample text
            </button>
          </div>
        </div>
      )}

      {busy && (
        <p className="status" aria-live="polite">
          <span className="spinner" />
          {phase === "reading" ? `Reading the page${upstream ? ` (${upstream})` : ""}` : "Casting the narrator and characters"} ·{" "}
          {seconds(elapsed)}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
