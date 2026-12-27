"use client";

import { useEffect, useRef, useState } from "react";
import type { InteractionConfig } from "@sarvam/voice-agents-sdk/browser";
import { CALL_LIMIT_SECONDS, CALL_PLACEHOLDER_ID, callVariables, clock, listenerTranscript, type CallTurn } from "@/lib/callAgent";
import { speakerLabel } from "@/lib/palette";
import { openingLine } from "@/lib/recallLines";
import { LANGUAGES, htmlLang, type Story } from "@/lib/types";
import { MicIcon, PhoneIcon } from "./Icons";

type Sdk = typeof import("@sarvam/voice-agents-sdk/browser");
type Agent = InstanceType<Sdk["ConversationAgent"]>;
type Phase = "ready" | "connecting" | "live" | "ended";

interface Props {
  story: Story;
  character: string;
  onSpeaking: (speaking: boolean) => void;
  onLine: (text: string) => void;
  onEnd: (transcript: string) => void;
  onCancel: () => void;
}

function readable(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const json = message.match(/\{.*\}/s)?.[0];
  if (json) {
    try {
      const parsed = JSON.parse(json) as { error?: unknown };
      if (typeof parsed.error === "string") return parsed.error;
    } catch {}
  }
  if (/NotAllowedError|Permission/i.test(message)) return "Allow the microphone to take the call.";
  return message || "The call couldn't start.";
}

export function CallPanel({ story, character, onSpeaking, onLine, onEnd, onCancel }: Props) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [turns, setTurns] = useState<CallTurn[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sdkRef = useRef<Sdk | null>(null);
  const agentRef = useRef<Agent | null>(null);
  const turnsRef = useRef<CallTurn[]>([]);
  const endedRef = useRef(true);
  const callbacks = useRef({ onSpeaking, onLine, onEnd });
  const name = speakerLabel(character);
  const lang = htmlLang(story.language);

  useEffect(() => {
    callbacks.current = { onSpeaking, onLine, onEnd };
  });

  useEffect(() => {
    let alive = true;
    import("@sarvam/voice-agents-sdk/browser")
      .then((sdk) => {
        if (alive) sdkRef.current = sdk;
      })
      .catch(() => alive && setError("Could not load the calling library."));
    return () => {
      alive = false;
      endedRef.current = true;
      agentRef.current?.stop().catch(() => undefined);
      agentRef.current = null;
    };
  }, []);

  function finish() {
    if (endedRef.current) return;
    endedRef.current = true;
    agentRef.current = null;
    setPhase("ended");
    callbacks.current.onSpeaking(false);
    callbacks.current.onEnd(listenerTranscript(turnsRef.current));
  }

  async function hangUp() {
    const agent = agentRef.current;
    if (agent) await agent.stop().catch(() => undefined);
    finish();
  }

  const hangUpRef = useRef(hangUp);
  useEffect(() => {
    hangUpRef.current = hangUp;
  });

  useEffect(() => {
    if (phase !== "live") return;
    const started = Date.now();
    const timer = setInterval(() => {
      const seconds = (Date.now() - started) / 1000;
      setElapsed(seconds);
      if (seconds >= CALL_LIMIT_SECONDS) void hangUpRef.current();
    }, 500);
    return () => clearInterval(timer);
  }, [phase]);

  async function start() {
    const sdk = sdkRef.current;
    if (!sdk) {
      setError("The calling library is still loading. Try again in a moment.");
      return;
    }
    setError(null);
    setTurns([]);
    setElapsed(0);
    setMuted(false);
    turnsRef.current = [];
    endedRef.current = false;
    setPhase("connecting");
    try {
      const agent = new sdk.ConversationAgent({
        apiKey: "",
        baseUrl: "/api/call/",
        config: {
          org_id: CALL_PLACEHOLDER_ID,
          workspace_id: CALL_PLACEHOLDER_ID,
          app_id: CALL_PLACEHOLDER_ID,
          user_identifier: story.id,
          user_identifier_type: "custom",
          interaction_type: sdk.InteractionType.CALL,
          input_sample_rate: 16000,
          output_sample_rate: 16000,
          agent_variables: callVariables(story, character),
          initial_language_name: String(LANGUAGES[story.language]) as InteractionConfig["initial_language_name"],
          initial_bot_message: openingLine(story.language, character),
        },
        audioInterface: new sdk.BrowserAudioInterface(),
        stateCallback: (state) => {
          const value = String(state);
          callbacks.current.onSpeaking(value === "speaking");
          if (value === "listening" || value === "speaking") setPhase((p) => (p === "connecting" ? "live" : p));
        },
        transcriptCallback: async (msg) => {
          const content = typeof msg.content === "string" ? msg.content.trim() : "";
          if (!content) return;
          const turn: CallTurn = { role: String(msg.role) === "user" ? "user" : "bot", content };
          turnsRef.current = [...turnsRef.current, turn];
          setTurns(turnsRef.current);
          if (turn.role === "bot") callbacks.current.onLine(content);
        },
        endCallback: async () => finish(),
      });
      agentRef.current = agent;
      await agent.start();
      if (!(await agent.waitForConnect(15))) throw new Error("The call didn't connect. Try again.");
      setPhase("live");
    } catch (e) {
      endedRef.current = true;
      await agentRef.current?.stop().catch(() => undefined);
      agentRef.current = null;
      callbacks.current.onSpeaking(false);
      setPhase("ready");
      setError(readable(e));
    }
  }

  function toggleMute() {
    const agent = agentRef.current;
    if (!agent) return;
    if (agent.isMuted()) agent.unmute();
    else agent.mute();
    setMuted(agent.isMuted());
  }

  return (
    <div className="card call">
      {phase === "ready" && (
        <>
          <p>
            {name} will call you right here in the browser, through Sarvam Voice Agents. Tell the story out loud. {name} listens, asks
            about it and gives hints, and the lamps light up after you hang up.
          </p>
          <div className="actions">
            <button type="button" className="primary" onClick={() => void start()}>
              <PhoneIcon />
              Answer the call
            </button>
            <button type="button" onClick={onCancel}>
              Not now
            </button>
          </div>
          <p className="muted small">
            Uses your microphone. Calls end after {CALL_LIMIT_SECONDS / 60} minutes, and that much is set aside from the test budget.
          </p>
        </>
      )}

      {phase === "connecting" && <p className="call-status">Ringing…</p>}

      {phase === "live" && (
        <>
          <div className="call-bar">
            <span className="live-dot" aria-hidden="true" />
            <span>
              On a call with <strong lang={lang}>{name}</strong> · {clock(elapsed)} of {clock(CALL_LIMIT_SECONDS)}
            </span>
            <button type="button" onClick={toggleMute} aria-pressed={muted}>
              <MicIcon />
              {muted ? "Unmute" : "Mute"}
            </button>
            <button type="button" className="danger" onClick={() => void hangUp()}>
              Hang up
            </button>
          </div>
          <ol className="call-log" aria-live="polite">
            {turns.map((t, i) => (
              <li key={i} className={t.role === "user" ? "from-you" : "from-them"}>
                <span className="who">{t.role === "user" ? "You" : name}</span>
                <p lang={lang}>{t.content}</p>
              </li>
            ))}
          </ol>
        </>
      )}

      {phase === "ended" && <p className="call-status">Call ended. Checking which moments you told…</p>}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
