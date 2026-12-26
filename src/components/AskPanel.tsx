"use client";

import { useEffect, useRef, useState } from "react";
import type { SpokenLine } from "@/hooks/usePerformance";
import { useRecorder } from "@/hooks/useRecorder";
import { askCharacter } from "@/lib/client";
import { speakerLabel } from "@/lib/palette";
import { htmlLang, type ChatTurn, type Story } from "@/lib/types";
import { MicIcon, StopIcon } from "./Icons";

export interface AskTurn {
  character: string;
  question: string;
  answer: string;
}

interface Props {
  story: Story;
  options: string[];
  hidden: number;
  character: string;
  onCharacter: (name: string) => void;
  sttLive: boolean;
  turns: AskTurn[];
  onTurn: (turn: AskTurn) => void;
  say: (line: SpokenLine) => Promise<void>;
  colorFor: (speaker: string) => string;
  onClose: (resume: boolean) => void;
}

export function AskPanel({ story, options, hidden, character, onCharacter, sttLive, turns, onTurn, say, colorFor, onClose }: Props) {
  const [question, setQuestion] = useState("");
  const [phase, setPhase] = useState<"idle" | "thinking" | "speaking">("idle");
  const [error, setError] = useState<string | null>(null);
  const [autoResume, setAutoResume] = useState(true);
  const recorder = useRecorder(story.language, sttLive);
  const busy = phase !== "idle" || recorder.state === "transcribing";
  const lang = htmlLang(story.language);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    rootRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  async function submit(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setError(null);
    setPhase("thinking");
    try {
      const history: ChatTurn[] = turns
        .filter((t) => t.character === character)
        .slice(-3)
        .flatMap((t) => [
          { role: "user" as const, content: t.question },
          { role: "assistant" as const, content: t.answer },
        ]);
      const { answer } = await askCharacter(story, character, q, history);
      onTurn({ character, question: q, answer });
      setQuestion("");
      setPhase("speaking");
      await say({ text: answer, speaker: character, emotion: "neutral" });
      setPhase("idle");
      if (autoResume) onClose(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not get an answer.");
      setPhase("idle");
    }
  }

  async function toggleMic() {
    if (recorder.state === "recording") {
      const heard = await recorder.stop();
      if (heard) {
        setQuestion(heard);
        await submit(heard);
      }
    } else {
      await recorder.start();
    }
  }

  if (!options.length) {
    return (
      <div className="card ask" ref={rootRef}>
        <div className="card-head">
          <h2>The show is paused</h2>
          <button type="button" className="link" onClick={() => onClose(false)}>
            Close
          </button>
        </div>
        <p className="muted">Nobody has walked on stage yet. Characters only know what you have heard, so listen a little first.</p>
      </div>
    );
  }

  return (
    <div className="card ask" ref={rootRef}>
      <div className="card-head">
        <h2>The show is paused. Who do you want to ask?</h2>
        <button type="button" className="link" onClick={() => onClose(true)} disabled={busy}>
          Resume the show
        </button>
      </div>

      <div className="chips" role="radiogroup" aria-label="Who do you want to ask?">
        {options.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={character === name}
            className={`chip${character === name ? " is-selected" : ""}`}
            style={{ "--chip": colorFor(name) } as React.CSSProperties}
            onClick={() => onCharacter(name)}
            disabled={busy}
            lang={lang}
          >
            {speakerLabel(name)}
          </button>
        ))}
      </div>
      {hidden > 0 && (
        <p className="muted small">
          {hidden === 1 ? "One more character is still waiting in the wings" : `${hidden} more characters are still waiting in the wings`}. They
          can&apos;t answer until they walk on.
        </p>
      )}

      {turns.length > 0 && (
        <ul className="turns">
          {turns.slice(-4).map((t, i) => (
            <li key={i}>
              <p className="turn-q">{t.question}</p>
              <p className="turn-a" lang={lang}>
                <strong style={{ color: colorFor(t.character) }}>{speakerLabel(t.character)}</strong> {t.answer}
              </p>
            </li>
          ))}
        </ul>
      )}

      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(question);
        }}
      >
        <button
          type="button"
          className={`mic${recorder.state === "recording" ? " is-live" : ""}`}
          onClick={() => void toggleMic()}
          disabled={recorder.mode === "none" || phase !== "idle" || recorder.state === "transcribing"}
          title={recorder.mode === "none" ? "Voice input isn't available here. Type instead." : "Tap to talk, tap again to send"}
          aria-label={recorder.state === "recording" ? "Stop and send" : "Talk"}
        >
          {recorder.state === "recording" ? <StopIcon /> : <MicIcon />}
        </button>
        <input
          value={recorder.state === "recording" ? recorder.interim : question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={recorder.state === "recording" ? "Listening…" : `Ask ${speakerLabel(character)} in any language`}
          disabled={busy || recorder.state === "recording"}
        />
        <button type="submit" className="primary" disabled={busy || !question.trim() || recorder.state === "recording"}>
          Ask
        </button>
      </form>

      <div className="ask-foot">
        <label className="check">
          <input type="checkbox" checked={autoResume} onChange={(e) => setAutoResume(e.target.checked)} />
          Resume the show after the answer
        </label>
        {phase === "thinking" && <span className="muted small">{speakerLabel(character)} is thinking…</span>}
        {phase === "speaking" && <span className="muted small">{speakerLabel(character)} is answering…</span>}
        {recorder.state === "transcribing" && <span className="muted small">Listening…</span>}
      </div>
      {(error || recorder.error) && (
        <p className="error" role="alert">
          {error ?? recorder.error}
        </p>
      )}
    </div>
  );
}
