"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cancelBrowserSpeech, speakInBrowser } from "@/lib/browserVoice";
import { speak, type Clip } from "@/lib/client";
import { NARRATOR, type Emotion, type Language } from "@/lib/types";
import { paceFor } from "@/lib/voices";

const PREFETCH = 3;

export interface SpokenLine {
  text: string;
  speaker: string;
  emotion: Emotion;
}

export interface Performance {
  current: number;
  playing: boolean;
  loading: boolean;
  speaking: boolean;
  error: string | null;
  play: (from?: number) => void;
  pause: () => void;
  stop: () => void;
  say: (line: SpokenLine) => Promise<void>;
}

export function usePerformance(
  lines: SpokenLine[],
  cast: Record<string, string>,
  language: Language,
  onHeard?: (index: number) => void,
): Performance {
  const [current, setCurrent] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const runRef = useRef(0);
  const finishRef = useRef<(() => void) | null>(null);
  const clipsRef = useRef(new Map<string, Promise<Clip>>());
  const urlsRef = useRef<string[]>([]);
  const currentRef = useRef(-1);
  const onHeardRef = useRef(onHeard);

  useEffect(() => {
    onHeardRef.current = onHeard;
  });

  const voiceOf = useCallback((speaker: string) => cast[speaker] ?? cast[NARRATOR] ?? "", [cast]);

  const loadLine = useCallback(
    (line: SpokenLine): Promise<Clip> => {
      const voice = voiceOf(line.speaker);
      const pace = paceFor(line.emotion);
      const key = JSON.stringify([language, voice, pace, line.text]);
      const existing = clipsRef.current.get(key);
      if (existing) return existing;
      const clip = speak(line.text, voice, language, pace).then((result) => {
        if (result.kind === "audio") urlsRef.current.push(result.url);
        return result;
      });
      clip.catch(() => clipsRef.current.delete(key));
      clipsRef.current.set(key, clip);
      return clip;
    },
    [language, voiceOf],
  );

  const halt = useCallback(() => {
    runRef.current += 1;
    audioRef.current?.pause();
    cancelBrowserSpeech();
    finishRef.current?.();
    finishRef.current = null;
    setPlaying(false);
    setLoading(false);
    setSpeaking(false);
  }, []);

  const playClip = useCallback(
    (clip: Clip, line: SpokenLine) =>
      new Promise<void>((resolve) => {
        let finished = false;
        const audio = (audioRef.current ??= new Audio());
        const done = () => {
          if (finished) return;
          finished = true;
          audio.onended = null;
          audio.onerror = null;
          finishRef.current = null;
          resolve();
        };
        finishRef.current = done;
        if (clip.kind === "browser") {
          speakInBrowser(line.text, language, line.speaker, voiceOf(line.speaker), line.emotion, done);
          return;
        }
        audio.onended = done;
        audio.onerror = done;
        audio.src = clip.url;
        audio.play().catch(done);
      }),
    [language, voiceOf],
  );

  const play = useCallback(
    async (from?: number) => {
      halt();
      if (!lines.length) return;
      const run = runRef.current;
      const resumeAt = currentRef.current >= 0 ? currentRef.current : 0;
      const start = Math.min(Math.max(from ?? resumeAt, 0), lines.length - 1);
      setError(null);
      setPlaying(true);
      for (let i = start; i < lines.length; i++) {
        if (runRef.current !== run) return;
        currentRef.current = i;
        setCurrent(i);
        for (let j = i + 1; j <= i + PREFETCH && j < lines.length; j++) loadLine(lines[j]).catch(() => undefined);
        let clip: Clip;
        setLoading(true);
        try {
          clip = await loadLine(lines[i]);
        } catch (e) {
          if (runRef.current !== run) return;
          setError(e instanceof Error ? e.message : "Could not voice this line.");
          setPlaying(false);
          setLoading(false);
          return;
        }
        if (runRef.current !== run) return;
        setLoading(false);
        await playClip(clip, lines[i]);
        if (runRef.current !== run) return;
        onHeardRef.current?.(i);
      }
      if (runRef.current === run) {
        setPlaying(false);
        currentRef.current = -1;
        setCurrent(-1);
      }
    },
    [halt, lines, loadLine, playClip],
  );

  const say = useCallback(
    async (line: SpokenLine) => {
      halt();
      const run = runRef.current;
      setError(null);
      setSpeaking(true);
      try {
        const clip = await loadLine(line);
        if (runRef.current !== run) return;
        await playClip(clip, line);
      } catch (e) {
        if (runRef.current === run) setError(e instanceof Error ? e.message : "Could not voice that reply.");
      } finally {
        if (runRef.current === run) setSpeaking(false);
      }
    },
    [halt, loadLine, playClip],
  );

  const stop = useCallback(() => {
    halt();
    currentRef.current = -1;
    setCurrent(-1);
  }, [halt]);

  useEffect(() => {
    stop();
  }, [lines, stop]);

  useEffect(
    () => () => {
      runRef.current += 1;
      audioRef.current?.pause();
      cancelBrowserSpeech();
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  return {
    current,
    playing,
    loading,
    speaking,
    error,
    play: (from) => void play(from),
    pause: halt,
    stop,
    say,
  };
}
