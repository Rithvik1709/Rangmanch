"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AddPage, seconds } from "@/components/AddPage";
import { AskPanel, type AskTurn } from "@/components/AskPanel";
import { CastList } from "@/components/CastList";
import { HandIcon, PauseIcon, PlayIcon, PlusIcon, StopIcon } from "@/components/Icons";
import { PageView } from "@/components/PageView";
import { RecallCard } from "@/components/RecallCard";
import { ScriptView } from "@/components/ScriptView";
import { Stage, type Caption } from "@/components/Stage";
import { usePerformance } from "@/hooks/usePerformance";
import { useRoman, useRomanPreference } from "@/hooks/useRoman";
import { useUsage } from "@/hooks/useUsage";
import { deleteStory } from "@/lib/db";
import { askable, gate } from "@/lib/gate";
import { colorMap, speakerLabel } from "@/lib/palette";
import { appendPage, isFinished, markHeard, skipToTomorrow, withRoman } from "@/lib/story";
import { downloadBlob, exportStory } from "@/lib/storyFile";
import { LANGUAGES, NARRATOR, htmlLang, type PageScript, type Story, type StoryPage } from "@/lib/types";

interface Props {
  story: Story;
  update: (change: (s: Story) => Story) => void;
  saveError?: string | null;
}

export function StoryWorkspace({ story, update, saveError }: Props) {
  const router = useRouter();
  const usage = useUsage();
  const sttLive = usage ? !usage.mocked.includes("stt") : false;
  const parseMocked = usage?.mocked.includes("parse") ?? false;
  const lang = htmlLang(story.language);

  const onHeard = useCallback((index: number) => update((s) => markHeard(s, index)), [update]);
  const show = usePerformance(story.lines, story.cast, story.language, onHeard);
  const [romanOn, setRomanOn] = useRomanPreference();
  const saveRomans = useCallback((romans: Record<string, string>) => update((s) => withRoman(s, romans)), [update]);
  const roman = useRoman(story.language, saveRomans);

  const [adding, setAdding] = useState(story.pages.length === 0);
  const [askOpen, setAskOpen] = useState(false);
  const [askWho, setAskWho] = useState<string>(NARRATOR);
  const [turns, setTurns] = useState<AskTurn[]>([]);
  const [viewPage, setViewPage] = useState(0);
  const [timings, setTimings] = useState<{ read?: number; script?: number }>({});
  const resumeRef = useRef(false);

  const currentLine = show.current >= 0 ? story.lines[show.current] : null;
  const currentPage = currentLine?.page;
  useEffect(() => {
    if (currentPage !== undefined) setViewPage(currentPage);
  }, [currentPage]);
  const shownPage = Math.min(viewPage, Math.max(story.pages.length - 1, 0));
  const page = story.pages[shownPage];

  const [photoUrls, setPhotoUrls] = useState<(string | null)[]>([]);
  useEffect(() => {
    const urls = story.pages.map((p) => (p.photo ? URL.createObjectURL(p.photo) : null));
    setPhotoUrls(urls);
    return () => urls.forEach((u) => u && URL.revokeObjectURL(u));
  }, [story.pages]);

  const colorFor = useMemo(() => colorMap(story.characters), [story.characters]);
  const source = useMemo(
    () => ({ lines: story.lines, facts: story.facts, characters: story.characters }),
    [story.lines, story.facts, story.characters],
  );
  const troupe = useMemo(() => gate(source, Math.max(story.heard, show.current)).characters, [source, story.heard, show.current]);
  const askContext = useMemo(() => gate(source, story.heard), [source, story.heard]);
  const askOptions = askable(askContext);
  const hiddenCount = story.characters.length - askContext.characters.length;

  const suggested = useMemo(() => {
    const from = show.current >= 0 ? show.current : story.heard;
    for (let i = Math.min(from, story.lines.length - 1); i >= 0; i--) {
      if (story.lines[i].speaker !== NARRATOR) return story.lines[i].speaker;
    }
    return null;
  }, [show.current, story.heard, story.lines]);

  const romanOf = (text: string) => (romanOn ? (story.romans?.[text] ?? roman.memory[text]) : undefined);
  const { request: requestRoman } = roman;
  const romanAhead = useMemo(() => {
    if (!romanOn || !story.lines.length) return [];
    const from = Math.max(0, show.current >= 0 ? show.current : Math.min(story.heard + 1, story.lines.length - 1));
    return story.lines
      .slice(from, from + 4)
      .map((l) => l.text)
      .filter((t) => !story.romans?.[t]);
  }, [romanOn, story.lines, story.romans, story.heard, show.current]);
  useEffect(() => requestRoman(romanAhead), [romanAhead, requestRoman]);

  const heardPct = story.lines.length ? Math.round(((story.heard + 1) / story.lines.length) * 100) : 0;
  const lastTurn = turns.at(-1);
  const answerText = askOpen && romanOn ? lastTurn?.answer : undefined;
  useEffect(() => {
    if (answerText) requestRoman([answerText]);
  }, [answerText, requestRoman]);

  const stageSpeaker = askOpen ? (show.speaking ? askWho : null) : (currentLine?.speaker ?? null);
  const caption: Caption | null = askOpen
    ? show.speaking && lastTurn
      ? { speaker: lastTurn.character, text: lastTurn.answer, roman: romanOf(lastTurn.answer) }
      : null
    : currentLine
      ? { speaker: currentLine.speaker, text: currentLine.text, roman: romanOf(currentLine.text) }
      : null;
  const hint = askOpen
    ? askOptions.length
      ? `Ask ${speakerLabel(askWho)} anything`
      : "Listen a little first"
    : isFinished(story)
      ? "The play has ended. Perform it again, or come back tomorrow to retell it."
      : story.heard >= 0
        ? "Press Continue to raise the curtain again"
        : "Press Perform to raise the curtain";

  function onAdded(newPage: StoryPage, script: PageScript, t: { read?: number; script: number }) {
    update((s) => appendPage(s, newPage, script));
    setTimings(t);
    setAdding(false);
    setViewPage(story.pages.length);
  }

  function openAsk() {
    const started = show.current >= 0 && show.progress() > 0;
    const reached = started ? show.current : show.current - 1;
    resumeRef.current = show.playing;
    show.pause();
    if (reached > story.heard) update((s) => markHeard(s, reached));
    const options = askable(gate(source, Math.max(story.heard, reached)));
    const firstCharacter = options.find((o) => o !== NARRATOR);
    setAskWho(suggested && options.includes(suggested) ? suggested : (firstCharacter ?? options[0] ?? NARRATOR));
    setAskOpen(true);
  }

  function closeAsk(resume: boolean) {
    setAskOpen(false);
    if (resume && resumeRef.current) show.play();
    resumeRef.current = false;
  }

  function onBlockClick(blockId: string) {
    const index = story.lines.findIndex((l) => l.blockId === blockId);
    if (index >= 0) show.play(index);
  }

  async function onExport() {
    const blob = await exportStory(story);
    const slug = story.title.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || story.id;
    downloadBlob(blob, `${slug}.rangmanch.json`);
  }

  async function onDelete() {
    if (!window.confirm(`Delete “${story.title}”? This can't be undone.`)) return;
    show.stop();
    await deleteStory(story.id);
    router.push("/");
  }

  const playLabel = show.playing
    ? "Pause"
    : show.current >= 0
      ? "Resume"
      : story.heard >= 0 && story.heard < story.lines.length - 1
        ? "Continue"
        : "Perform";

  return (
    <main className="shell">
      <nav className="crumbs">
        <Link href="/">← All shows</Link>
      </nav>

      <header className="story-head">
        <div className="story-title">
          <input
            key={story.title}
            className="title-input"
            defaultValue={story.title}
            lang={lang}
            aria-label="Story title"
            onBlur={(e) => {
              const title = e.target.value.trim();
              if (title && title !== story.title) update((s) => ({ ...s, title }));
            }}
          />
          <p className="muted">
            {LANGUAGES[story.language]} · {story.pages.length} {story.pages.length === 1 ? "page" : "pages"} · {story.characters.length}{" "}
            {story.characters.length === 1 ? "character" : "characters"} · {heardPct}% heard
          </p>
        </div>
        <div className="head-actions">
          <button type="button" onClick={() => void onExport()} disabled={!story.pages.length}>
            Export
          </button>
          <button type="button" className="danger" onClick={() => void onDelete()}>
            Delete
          </button>
        </div>
      </header>

      {saveError && (
        <p className="error on-dark" role="alert">
          Your latest changes weren't saved: {saveError}
        </p>
      )}

      {story.pages.length > 0 && (
        <>
          <Stage
            title={story.title}
            lang={lang}
            troupe={troupe}
            colorFor={colorFor}
            speaker={stageSpeaker}
            focus={askOpen ? askWho : null}
            caption={caption}
            hint={hint}
            progress={show.progress}
          />

          <div className="console">
            <button type="button" className="primary" onClick={() => (show.playing ? show.pause() : show.play())}>
              {show.playing ? <PauseIcon /> : <PlayIcon />}
              {playLabel}
            </button>
            <button type="button" onClick={show.stop} disabled={show.current < 0} aria-label="Stop">
              <StopIcon />
            </button>
            <button type="button" className="interrupt" onClick={openAsk} disabled={askOpen}>
              <HandIcon />
              Interrupt
            </button>
            <button
              type="button"
              className={`roman-toggle${romanOn ? " is-on" : ""}`}
              aria-pressed={romanOn}
              onClick={() => setRomanOn(!romanOn)}
              title="Show each line in Roman letters too, with each word lit as it's spoken"
            >
              <span className="roman-glyph" aria-hidden="true">
                Aa
              </span>
              Roman letters
            </button>
            <span className="console-pos">
              {show.current >= 0 ? `Line ${show.current + 1} of ${story.lines.length}` : `${story.lines.length} lines`}
              {show.loading && " · finding the voice…"}
            </span>
          </div>
          {show.error && (
            <p className="error on-dark" role="alert">
              {show.error}
            </p>
          )}
          {romanOn && roman.error && <p className="note on-dark">Roman letters are unavailable right now: {roman.error}</p>}

          {askOpen && (
            <AskPanel
              story={story}
              options={askOptions}
              hidden={hiddenCount}
              character={askWho}
              onCharacter={setAskWho}
              sttLive={sttLive}
              turns={turns}
              onTurn={(t) => setTurns((all) => [...all, t])}
              say={show.say}
              colorFor={colorFor}
              onClose={closeAsk}
            />
          )}
        </>
      )}

      {adding && (
        <section className="card">
          <div className="card-head">
            <h2>{story.pages.length ? `Add page ${story.pages.length + 1}` : "Set the stage: add the first page"}</h2>
            {story.pages.length > 0 && (
              <button type="button" className="link" onClick={() => setAdding(false)}>
                Cancel
              </button>
            )}
          </div>
          <AddPage story={story} parseMocked={parseMocked} onAdded={onAdded} />
        </section>
      )}

      {story.pages.length > 0 && (
        <section className="desk">
          <div className="desk-left">
            <div className="page-tabs">
              {story.pages.map((p, i) => (
                <button key={p.id} type="button" className={i === shownPage ? "is-selected" : ""} onClick={() => setViewPage(i)}>
                  Page {i + 1}
                </button>
              ))}
              {!adding && (
                <button type="button" className="add" onClick={() => setAdding(true)}>
                  <PlusIcon />
                  Add page
                </button>
              )}
            </div>
            {page && (
              <PageView
                photoUrl={photoUrls[shownPage] ?? null}
                blocks={page.blocks}
                activeBlockId={currentLine?.blockId ?? null}
                lang={lang}
                onBlockClick={onBlockClick}
              />
            )}
          </div>

          <div className="side">
            <div className="card script-card">
              <h2>The script</h2>
              <ScriptView
                lines={story.lines}
                current={show.current}
                heard={story.heard}
                lang={lang}
                colorFor={colorFor}
                onLineClick={(i) => show.play(i)}
              />
            </div>

            <RecallCard story={story} onSkip={() => update(skipToTomorrow)} />

            <div className="card">
              <h2>The troupe</h2>
              <CastList
                characters={story.characters}
                cast={story.cast}
                language={story.language}
                colorFor={colorFor}
                onVoiceChange={(speaker, voice) => update((s) => ({ ...s, cast: { ...s.cast, [speaker]: voice } }))}
              />
            </div>
          </div>
        </section>
      )}

      {(timings.read !== undefined || timings.script !== undefined) && (
        <p className="timings">
          {timings.read !== undefined && <span>Page read in {seconds(timings.read)}</span>}
          {timings.script !== undefined && <span>Script written in {seconds(timings.script)}</span>}
        </p>
      )}
    </main>
  );
}
