"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePerformance, type SpokenLine } from "@/hooks/usePerformance";
import { useRecorder } from "@/hooks/useRecorder";
import { useRoman, useRomanPreference } from "@/hooks/useRoman";
import { useUsage } from "@/hooks/useUsage";
import { recallHint, scoreRecall } from "@/lib/client";
import { colorMap, speakerLabel } from "@/lib/palette";
import { openingLine, praiseLine, retryLine, safeHint } from "@/lib/recallLines";
import { isFinished, leadCharacter, missedPoints, recallDue, recordAttempt, skipToTomorrow } from "@/lib/story";
import { NARRATOR, htmlLang, type Story } from "@/lib/types";
import { CallPanel } from "./CallPanel";
import { MicIcon, PhoneIcon, StopIcon } from "./Icons";
import { Diyas } from "./RecallCard";
import { Stage } from "./Stage";

type Phase = "intro" | "calling" | "telling" | "scoring" | "hinting" | "done";

const NO_LINES: SpokenLine[] = [];

interface Props {
  story: Story;
  update: (change: (s: Story) => Story) => void;
}

export function RecallSession({ story, update }: Props) {
  const usage = useUsage();
  const sttLive = usage ? !usage.mocked.includes("stt") : false;
  const callReady = usage?.callReady ?? false;
  const voice = usePerformance(NO_LINES, story.cast, story.language);
  const recorder = useRecorder(story.language, sttLive);
  const character = useMemo(() => leadCharacter(story) ?? NARRATOR, [story]);
  const colorFor = useMemo(() => colorMap(story.characters), [story.characters]);
  const name = speakerLabel(character);
  const lang = htmlLang(story.language);
  const lead = story.characters.find((c) => c.name === character);

  const [phase, setPhase] = useState<Phase>(story.recall.completedAt ? "done" : "intro");
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [hintCheck, setHintCheck] = useState<"prism" | "keywords" | null>(null);
  const [callSpeaking, setCallSpeaking] = useState(false);
  const [romanOn] = useRomanPreference();
  const roman = useRoman(story.language);
  const { request: requestRoman } = roman;
  const [lastHits, setLastHits] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const remembered = new Set(story.recall.remembered);
  const total = story.points.length;
  const litIndexes = new Set(story.points.flatMap((p, i) => (remembered.has(p.id) ? [i] : [])));
  const unlocked = recallDue(story) || story.recall.attempts.length > 0 || story.recall.completedAt !== null;

  useEffect(() => {
    if (romanOn && said) requestRoman([said]);
  }, [romanOn, said, requestRoman]);

  if (!isFinished(story) || !total) {
    return (
      <section className="card recall">
        <h2>Not ready yet</h2>
        <p className="muted">{total ? "Watch the whole show first." : "This story has no key moments to check."}</p>
        <Link href={`/story/${story.id}`}>Back to the show</Link>
      </section>
    );
  }

  if (!unlocked) {
    return (
      <section className="card recall">
        <h2>Come back tomorrow</h2>
        <p className="muted">Retelling works best after a night&apos;s sleep. For a demo, you can skip ahead.</p>
        <button type="button" onClick={() => update(skipToTomorrow)}>
          Skip to tomorrow (demo)
        </button>
      </section>
    );
  }

  async function speakAs(text: string, emotion: SpokenLine["emotion"]) {
    setSaid(text);
    await voice.say({ text, speaker: character, emotion });
  }

  async function begin() {
    setPhase("telling");
    await speakAs(openingLine(story.language, character), "happy");
  }

  async function toggleMic() {
    if (recorder.state === "recording") {
      const text = await recorder.stop();
      if (text) setTyped((prev) => `${prev} ${text}`.trim());
    } else {
      voice.pause();
      await recorder.start();
    }
  }

  async function submit() {
    let transcript = typed.trim();
    if (recorder.state === "recording") transcript = `${transcript} ${await recorder.stop()}`.trim();
    if (!transcript) {
      setError("Tell the story first, by speaking or typing.");
      return;
    }
    await check(transcript);
  }

  function startCall() {
    voice.pause();
    setError(null);
    setPhase("calling");
  }

  async function callEnded(transcript: string, dropped: boolean) {
    setCallSpeaking(false);
    if (!transcript) {
      setPhase("intro");
      setError(
        dropped
          ? "The call dropped before I heard a retelling. Try again, or tell it here."
          : "I couldn't hear a retelling on that call. Try again, or tell it here.",
      );
      return;
    }
    await check(transcript);
  }

  async function check(transcript: string) {
    setError(null);
    setPhase("scoring");
    try {
      const results = await scoreRecall(story, transcript, missedPoints(story));
      const hits = results.filter((r) => r.hit).map((r) => r.id);
      const next = recordAttempt(story, transcript, hits);
      update(() => next);
      setLastHits(hits);
      setTyped("");
      const missed = missedPoints(next);
      if (!missed.length) {
        setPhase("done");
        await speakAs(praiseLine(story.language), "excited");
        return;
      }
      setPhase("hinting");
      let hint = safeHint(story.language);
      try {
        const reply = await recallHint(next, character, missed[0], transcript);
        hint = reply.hint;
        setHintCheck(reply.checkedBy);
      } catch (e) {
        setHintCheck(null);
        setError(`A tailored hint isn't available right now${e instanceof Error ? ` (${e.message})` : ""}, so here's a general one.`);
      }
      setHint(hint);
      await speakAs(hint, "tender");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check your retelling.");
      setPhase("telling");
    }
  }

  async function tryAgain() {
    setHint(null);
    setHintCheck(null);
    setPhase("telling");
    await speakAs(retryLine(story.language), "tender");
  }

  return (
    <section className="recall">
      <div className="recall-head">
        <p className="eyebrow">The next day</p>
        <h1 lang={lang}>{name} wants to hear the story from you</h1>
      </div>

      <Stage
        compact
        title={story.title}
        lang={lang}
        troupe={lead ? [lead] : []}
        colorFor={colorFor}
        speaker={voice.speaking || callSpeaking ? character : null}
        caption={said ? { speaker: character, text: said, roman: romanOn ? roman.memory[said] : undefined } : null}
        hint={`${name} is waiting behind the screen`}
        progress={voice.progress}
      />

      <div className="card moments-card">
        <h2>
          {remembered.size} of {total} lamps lit
        </h2>
        <Diyas total={total} lit={litIndexes} />
        <ol className="moments">
          {story.points.map((p, i) => {
            const hit = remembered.has(p.id);
            return (
              <li key={p.id} className={`${hit ? "is-hit" : ""}${lastHits.includes(p.id) ? " is-fresh" : ""}`}>
                <span className="tick">{hit ? "✓" : i + 1}</span>
                <span>{hit || phase === "done" ? p.point : "A moment you haven't told yet"}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {phase === "intro" && (
        <div className="card">
          <p>
            {name} will ask you to retell yesterday&apos;s story in your own words. Speak or type in any mix of languages. Each key moment you
            remember lights a lamp.
          </p>
          <div className="actions">
            <button type="button" className="primary" onClick={() => void begin()}>
              Raise the curtain
            </button>
            {callReady && (
              <button type="button" onClick={startCall}>
                <PhoneIcon />
                Let {name} call you
              </button>
            )}
          </div>
        </div>
      )}

      {phase === "calling" && (
        <CallPanel
          story={story}
          character={character}
          onSpeaking={setCallSpeaking}
          onLine={setSaid}
          onEnd={(transcript, dropped) => void callEnded(transcript, dropped)}
          onCancel={() => setPhase("intro")}
        />
      )}

      {(phase === "telling" || phase === "scoring") && (
        <div className="card telling">
          <div className="telling-row">
            <button
              type="button"
              className={`mic big${recorder.state === "recording" ? " is-live" : ""}`}
              onClick={() => void toggleMic()}
              disabled={recorder.mode === "none" || phase === "scoring" || recorder.state === "transcribing"}
              aria-label={recorder.state === "recording" ? "Stop recording" : "Start recording"}
            >
              {recorder.state === "recording" ? <StopIcon /> : <MicIcon />}
            </button>
            <p className="muted">
              {recorder.mode === "none"
                ? "Voice input isn't available here. Type your retelling instead."
                : recorder.state === "recording"
                  ? "Listening… tap again when you've finished a part."
                  : recorder.state === "transcribing"
                    ? "Turning your words into text…"
                    : "Tap the microphone and tell the story."}
            </p>
          </div>
          {recorder.state === "recording" && recorder.interim && (
            <p className="interim" lang={lang}>
              {recorder.interim}
            </p>
          )}
          <textarea
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            rows={5}
            lang={lang}
            placeholder="Or type the story here, in your own words."
            disabled={phase === "scoring"}
          />
          <button
            type="button"
            className="primary"
            onClick={() => void submit()}
            disabled={phase === "scoring" || recorder.state === "transcribing" || (!typed.trim() && recorder.state !== "recording")}
          >
            {phase === "scoring" ? "Listening closely…" : "I'm done"}
          </button>
        </div>
      )}

      {phase === "hinting" && (
        <div className="card hint">
          <p className="eyebrow">{name} gives you a hint</p>
          {hint ? (
            <p className="hint-text" lang={lang}>
              {hint}
            </p>
          ) : (
            <p className="muted">Thinking of a hint…</p>
          )}
          {hint && hintCheck && (
            <p className="hint-check">
              {hintCheck === "prism"
                ? "Checked by Sarvam Prism so it nudges without giving the answer away."
                : "Checked against the moment's key words so it doesn't give the answer away."}
            </p>
          )}
          <div className="actions">
            <button type="button" className="primary" onClick={() => void tryAgain()} disabled={!hint}>
              Try again
            </button>
            {hint && (
              <button type="button" onClick={() => void speakAs(hint, "tender")}>
                Hear it again
              </button>
            )}
          </div>
        </div>
      )}

      {phase === "done" && (
        <div className="card done">
          <h2>Story remembered!</h2>
          <p>Every lamp is lit. Pick the next show.</p>
          <Link className="button primary" href="/">
            Back to all shows
          </Link>
        </div>
      )}

      {(error || recorder.error || voice.error) && (
        <p className="error" role="alert">
          {error ?? recorder.error ?? voice.error}
        </p>
      )}
    </section>
  );
}
