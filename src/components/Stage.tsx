"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { speakerLabel } from "@/lib/palette";
import { NARRATOR, type Character } from "@/lib/types";
import { pairedTokens, tokenize, type Token } from "@/lib/wordTiming";
import { Puppet } from "./Puppet";

export interface Caption {
  speaker: string;
  text: string;
  roman?: string;
}

interface Props {
  title: string;
  lang: string;
  troupe: Character[];
  colorFor: (name: string) => string;
  speaker: string | null;
  focus?: string | null;
  caption: Caption | null;
  hint?: string;
  compact?: boolean;
  progress?: () => number;
}

function slotState(name: string, speaker: string | null, focus: string | null | undefined): string {
  if (speaker === name) return "is-speaking";
  if (focus) return focus === name ? "is-focus" : "is-back";
  if (speaker && speaker !== NARRATOR) return "is-back";
  return "";
}

export function Lamp({ lit = true, className }: { lit?: boolean; className?: string }) {
  return (
    <span className={`diya${lit ? " is-lit" : ""}${className ? ` ${className}` : ""}`} aria-hidden="true">
      <span className="flame" />
      <span className="bowl" />
    </span>
  );
}

function Words({ tokens, active }: { tokens: Token[]; active: number }) {
  return tokens.map((t, i) =>
    t.word ? (
      <span key={i} className={`w${i === active ? " is-now" : i < active ? " is-said" : ""}`}>
        {t.text}
      </span>
    ) : (
      t.text
    ),
  );
}

function ReadAlong({ text, roman, lang, progress }: { text: string; roman?: string; lang: string; progress?: () => number }) {
  const native = useMemo(() => tokenize(text), [text]);
  const latin = useMemo(() => (roman ? tokenize(roman) : []), [roman]);
  const [active, setActive] = useState<[number, number]>([-1, -1]);

  useEffect(() => {
    if (!progress) return;
    let frame = 0;
    const tick = () => {
      const next = pairedTokens(native, latin, progress());
      setActive((prev) => (prev[0] === next[0] && prev[1] === next[1] ? prev : next));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [native, latin, progress]);

  return (
    <>
      <p lang={lang}>
        <Words tokens={native} active={active[0]} />
      </p>
      {roman && (
        <p className="caption-roman" lang={`${lang}-Latn`}>
          <Words tokens={latin} active={active[1]} />
        </p>
      )}
    </>
  );
}

export function Stage({ title, lang, troupe, colorFor, speaker, focus, caption, hint, compact, progress }: Props) {
  const narrating = speaker === NARRATOR;
  return (
    <section className={`theatre${compact ? " is-compact" : ""}`} aria-label="Puppet stage">
      <div className="toran" aria-hidden="true" />
      <div className="curtain curtain-left" aria-hidden="true" />
      <div className="curtain curtain-right" aria-hidden="true" />
      <div className={`screen${narrating ? " is-narrating" : ""}${focus ? " is-dimmed" : ""}`}>
        <div className="caption" aria-live="polite">
          {caption ? (
            <>
              <span className="caption-who" style={{ color: colorFor(caption.speaker) }}>
                {speakerLabel(caption.speaker)}
              </span>
              <ReadAlong key={caption.text} text={caption.text} roman={caption.roman} lang={lang} progress={progress} />
            </>
          ) : (
            <>
              <p className="caption-title" lang={lang}>
                {title}
              </p>
              {hint && <span className="caption-hint">{hint}</span>}
            </>
          )}
        </div>

        <div className="troupe">
          {troupe.map((c, i) => (
            <div key={c.name} className={`slot ${slotState(c.name, speaker, focus)}`} style={{ "--i": i } as CSSProperties}>
              <Puppet color={colorFor(c.name)} gender={c.gender} age={c.age} flip={troupe.length > 1 && i >= troupe.length / 2} title={c.name} />
              <span className="slot-name" lang={lang}>
                {c.name}
              </span>
            </div>
          ))}
        </div>

        <div className={`sutradhar${narrating ? " is-speaking" : ""}`} title="Sutradhar, the narrator">
          <Lamp />
        </div>
      </div>
      <div className="footlights" aria-hidden="true">
        {Array.from({ length: compact ? 5 : 9 }, (_, i) => (
          <Lamp key={i} />
        ))}
      </div>
    </section>
  );
}
