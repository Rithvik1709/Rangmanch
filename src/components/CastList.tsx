"use client";

import { NARRATOR, htmlLang, type Character, type Language } from "@/lib/types";
import { voiceLabel, voicesFor } from "@/lib/voices";
import { Puppet } from "./Puppet";
import { Lamp } from "./Stage";

interface Props {
  characters: Character[];
  cast: Record<string, string>;
  language: Language;
  colorFor: (speaker: string) => string;
  onVoiceChange: (speaker: string, voice: string) => void;
}

export function CastList({ characters, cast, language, colorFor, onVoiceChange }: Props) {
  const voices = voicesFor(language);
  const lang = htmlLang(language);
  const rows: { name: string; label: string; detail: string; character: Character | null }[] = [
    { name: NARRATOR, label: "Sutradhar", detail: "The storyteller who holds the strings", character: null },
    ...characters.map((c) => ({
      name: c.name,
      label: c.name,
      detail: [c.age, c.gender !== "unknown" ? c.gender : "", c.description].filter(Boolean).join(" · "),
      character: c,
    })),
  ];

  return (
    <ul className="cast">
      {rows.map((row) => (
        <li key={row.name}>
          <span className="cast-figure">
            {row.character ? (
              <Puppet color={colorFor(row.name)} gender={row.character.gender} age={row.character.age} />
            ) : (
              <Lamp />
            )}
          </span>
          <div className="cast-who">
            <strong lang={row.character ? lang : undefined} style={{ color: colorFor(row.name) }}>
              {row.label}
            </strong>
            <small>{row.detail}</small>
          </div>
          <select
            value={cast[row.name] ?? ""}
            onChange={(e) => onVoiceChange(row.name, e.target.value)}
            aria-label={`Voice for ${row.label}`}
          >
            {voices.map((v) => (
              <option key={v} value={v}>
                {voiceLabel(v)}
              </option>
            ))}
          </select>
        </li>
      ))}
    </ul>
  );
}
