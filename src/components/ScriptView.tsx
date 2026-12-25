"use client";

import { useEffect, useRef } from "react";
import { speakerLabel } from "@/lib/palette";
import { NARRATOR, type StoryLine } from "@/lib/types";

interface Props {
  lines: StoryLine[];
  current: number;
  heard: number;
  lang: string;
  colorFor: (speaker: string) => string;
  onLineClick: (index: number) => void;
}

export function ScriptView({ lines, current, heard, lang, colorFor, onLineClick }: Props) {
  const activeRef = useRef<HTMLLIElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);

  useEffect(() => {
    const item = activeRef.current;
    const list = listRef.current;
    if (!item || !list) return;
    const offset = item.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (offset < 0 || offset + item.offsetHeight > list.clientHeight) {
      list.scrollTo({ top: list.scrollTop + offset - list.clientHeight / 3, behavior: "smooth" });
    }
  }, [current]);

  return (
    <ol className="script" lang={lang} ref={listRef}>
      {lines.map((line, i) => {
        const classes = [
          "line",
          i === current ? "is-active" : "",
          line.speaker === NARRATOR ? "is-narration" : "",
          i <= heard ? "is-heard" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <li key={i} ref={i === current ? activeRef : undefined} className={classes}>
            {(i === 0 || lines[i - 1].page !== line.page) && <span className="page-mark">Page {line.page + 1}</span>}
            <button type="button" onClick={() => onLineClick(i)}>
              <span className="speaker" style={{ color: colorFor(line.speaker) }}>
                {speakerLabel(line.speaker)}
                {line.emotion !== "neutral" && <em>{line.emotion}</em>}
              </span>
              <span className="text">{line.text}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
