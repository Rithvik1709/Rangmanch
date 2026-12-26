"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { romanise } from "@/lib/client";
import type { Language } from "@/lib/types";

const PREFERENCE_KEY = "rangmanch.roman";
const BATCH = 12;

export function useRomanPreference(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return typeof window === "undefined" || window.localStorage.getItem(PREFERENCE_KEY) !== "off";
    } catch {
      return true;
    }
  });
  const change = useCallback((next: boolean) => {
    setOn(next);
    try {
      window.localStorage.setItem(PREFERENCE_KEY, next ? "on" : "off");
    } catch {}
  }, []);
  return [on, change];
}

export function useRoman(language: Language, onLive?: (romans: Record<string, string>) => void) {
  const [memory, setMemory] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const memoryRef = useRef(memory);
  const pendingRef = useRef(new Set<string>());
  const failedRef = useRef(new Set<string>());
  const onLiveRef = useRef(onLive);

  useEffect(() => {
    memoryRef.current = memory;
    onLiveRef.current = onLive;
  });

  const request = useCallback(
    (texts: string[]) => {
      const wanted = [...new Set(texts.map((t) => t.trim()))]
        .filter((t) => t && !(t in memoryRef.current) && !pendingRef.current.has(t) && !failedRef.current.has(t))
        .slice(0, BATCH);
      if (!wanted.length) return;
      wanted.forEach((t) => pendingRef.current.add(t));
      romanise(language, wanted)
        .then(({ romans, live }) => {
          const all: Record<string, string> = {};
          const saved: Record<string, string> = {};
          wanted.forEach((text, i) => {
            if (!romans[i]) return;
            all[text] = romans[i];
            if (live[i]) saved[text] = romans[i];
          });
          setMemory((m) => ({ ...m, ...all }));
          setError(null);
          if (Object.keys(saved).length) onLiveRef.current?.(saved);
        })
        .catch((e) => {
          wanted.forEach((t) => failedRef.current.add(t));
          setError(e instanceof Error ? e.message : "Could not write the Roman letters.");
        })
        .finally(() => wanted.forEach((t) => pendingRef.current.delete(t)));
    },
    [language],
  );

  return { memory, request, error };
}
