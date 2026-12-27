"use client";

import { useEffect, useRef, useState } from "react";
import { transcribeClip } from "@/lib/client";
import { speechLang, type Language } from "@/lib/types";

const SEGMENT_MS = 25_000;
const MIN_SEGMENT_SECONDS = 0.4;
const FATAL_RECOGNITION = new Set(["not-allowed", "service-not-allowed", "audio-capture", "network", "language-not-supported"]);

export type RecorderMode = "server" | "browser" | "none";
export type RecorderState = "idle" | "recording" | "transcribing";

interface RecognitionAlternative {
  transcript: string;
}

interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
}

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface Segment {
  blob: Blob;
  seconds: number;
}

export interface Recorder {
  mode: RecorderMode;
  state: RecorderState;
  interim: string;
  error: string | null;
  start: () => Promise<void>;
  stop: () => Promise<string>;
  cancel: () => void;
}

function describe(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") return "Microphone permission was denied.";
  return error instanceof Error ? error.message : "Could not use the microphone.";
}

function describeRecognition(code: string): string {
  if (code === "not-allowed" || code === "service-not-allowed") return "Microphone permission was denied. Type instead.";
  if (code === "audio-capture") return "No microphone was found. Type instead.";
  if (code === "network") return "Listening needs a network connection. Type instead.";
  if (code === "language-not-supported") return "This browser can't listen in this language. Type instead.";
  return `Listening failed: ${code}`;
}

export function useRecorder(language: Language, sttLive: boolean): Recorder {
  const [caps, setCaps] = useState({ media: false, speech: false });
  const [state, setState] = useState<RecorderState>("idle");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);

  const activeRef = useRef(false);
  const modeRef = useRef<RecorderMode>("none");
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const segmentsRef = useRef<Segment[]>([]);
  const pendingRef = useRef<Promise<void>[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const finalRef = useRef("");
  const partialRef = useRef("");
  const endedRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setCaps({
      media: typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia,
      speech: !!recognitionCtor(),
    });
  }, []);

  const mode: RecorderMode = sttLive ? (caps.media ? "server" : "none") : caps.speech ? "browser" : "none";

  function startSegment(stream: MediaStream) {
    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    const began = performance.now();
    recorder.ondataavailable = (event) => {
      if (event.data.size) parts.push(event.data);
    };
    pendingRef.current.push(
      new Promise<void>((resolve) => {
        recorder.onstop = () => {
          segmentsRef.current.push({
            blob: new Blob(parts, { type: recorder.mimeType || "audio/webm" }),
            seconds: (performance.now() - began) / 1000,
          });
          resolve();
        };
      }),
    );
    recorder.start();
    recorderRef.current = recorder;
    timerRef.current = setTimeout(() => {
      if (activeRef.current && recorder.state === "recording") {
        recorder.stop();
        startSegment(stream);
      }
    }, SEGMENT_MS);
  }

  function startRecognition() {
    const Ctor = recognitionCtor();
    if (!Ctor) throw new Error("This browser can't listen. Type instead.");
    const recognition = new Ctor();
    recognition.lang = speechLang(language);
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let partial = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalRef.current += `${result[0].transcript} `;
        else partial += result[0].transcript;
      }
      partialRef.current = partial;
      setInterim(`${finalRef.current}${partial}`.trim());
    };
    recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      setError(describeRecognition(event.error));
      if (FATAL_RECOGNITION.has(event.error)) {
        activeRef.current = false;
        recognitionRef.current = null;
        setState("idle");
      }
    };
    recognition.onend = () => {
      if (activeRef.current) {
        try {
          recognition.start();
        } catch {
          endedRef.current?.();
        }
      } else {
        endedRef.current?.();
      }
    };
    recognition.start();
    recognitionRef.current = recognition;
  }

  function release() {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function start() {
    if (activeRef.current || state !== "idle") return;
    setError(null);
    setInterim("");
    finalRef.current = "";
    partialRef.current = "";
    segmentsRef.current = [];
    pendingRef.current = [];
    modeRef.current = mode;
    try {
      if (mode === "server") {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        activeRef.current = true;
        startSegment(stream);
      } else if (mode === "browser") {
        activeRef.current = true;
        startRecognition();
      } else {
        throw new Error("Voice input isn't available in this browser. Type instead.");
      }
      setState("recording");
    } catch (e) {
      activeRef.current = false;
      release();
      setError(describe(e));
    }
  }

  async function stop(): Promise<string> {
    if (!activeRef.current) return "";
    activeRef.current = false;

    if (modeRef.current === "browser") {
      const recognition = recognitionRef.current;
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(resolve, 1500);
        endedRef.current = () => {
          clearTimeout(timeout);
          resolve();
        };
        recognition?.stop();
      });
      recognitionRef.current = null;
      endedRef.current = null;
      setState("idle");
      return `${finalRef.current}${partialRef.current}`.trim();
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    await Promise.all(pendingRef.current);
    release();
    setState("transcribing");
    const texts: string[] = [];
    let failure: string | null = null;
    let missed = 0;
    for (const segment of segmentsRef.current) {
      if (segment.seconds < MIN_SEGMENT_SECONDS) continue;
      try {
        const transcript = await transcribeClip(segment.blob, segment.seconds, language);
        if (transcript === null) {
          failure = "Listening is in free test mode. Type instead.";
          break;
        }
        if (transcript) texts.push(transcript);
      } catch (e) {
        missed += 1;
        failure ??= describe(e);
      }
    }
    const joined = texts.join(" ").trim();
    if (failure) {
      setError(
        missed && texts.length
          ? `Part of your retelling couldn't be heard (${failure}). What I heard is kept; add the rest by typing.`
          : failure,
      );
    }
    setInterim(joined);
    setState("idle");
    return joined;
  }

  function cancel() {
    activeRef.current = false;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    release();
    setState("idle");
  }

  const cancelRef = useRef(cancel);
  useEffect(() => {
    cancelRef.current = cancel;
  });
  useEffect(() => () => cancelRef.current(), []);

  return { mode, state, interim, error, start, stop, cancel };
}
