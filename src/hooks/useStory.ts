"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getStory, saveStory } from "@/lib/db";
import type { Story } from "@/lib/types";

export function useStory(id: string) {
  const [story, setStory] = useState<Story | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const dirtyRef = useRef(false);
  const writesRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let alive = true;
    dirtyRef.current = false;
    getStory(id)
      .then((s) => alive && setStory(s))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "Could not load the story."));
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!story || !dirtyRef.current) return;
    writesRef.current = writesRef.current
      .then(() => saveStory(story))
      .then(() => setError(null))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not save the story."));
  }, [story]);

  const update = useCallback((change: (s: Story) => Story) => {
    setStory((prev) => {
      if (!prev) return prev;
      const next = change(prev);
      if (next === prev) return prev;
      dirtyRef.current = true;
      return { ...next, updatedAt: Date.now() };
    });
  }, []);

  return { story, update, error };
}
