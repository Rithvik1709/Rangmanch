import { useId, type CSSProperties } from "react";
import type { Age, Gender } from "@/lib/types";

interface Props {
  color: string;
  gender: Gender;
  age: Age;
  flip?: boolean;
  title?: string;
  className?: string;
}

const TORSO = "M37 60 Q50 54 63 60 L59 104 L41 104 Z";
const SKIRT = "M40 102 Q31 146 24 190 L76 190 Q69 146 60 102 Z";
const DHOTI = "M40 102 L35 150 L44 154 L45 190 L53 190 L54 154 L65 150 L60 102 Z";
const FROCK = "M41 102 Q35 124 31 142 L69 142 Q65 124 59 102 Z";
const SHORTS = "M41 102 L38 134 L49 134 L50 122 L51 134 L62 134 L59 102 Z";
const TURBAN = "M38 35 Q37 19 51 18 Q65 17 64 31 Q52 26 38 35 Z";
const HAIR = "M39 42 Q36 26 51 26.5 Q61 27 63 33 Q51 30 45 42 Z";
const CHILD_HAIR = "M40 38 Q40 28 51 28.5 Q60 29 62 34 Q51 31 40 38 Z";
const VEIL = "M35 46 Q32 22 51 23 Q64 24 65 34 L61 34 Q52 29 45 34 Q40 44 41 62 Q36 58 35 46 Z";

export function Puppet({ color, gender, age, flip, title, className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const dots = `url(#perf${uid})`;
  const female = gender === "female";
  const child = age === "child";
  const elder = age === "elder";
  const scale = child ? 0.74 : 1;
  const lower = child ? (female ? FROCK : SHORTS) : female ? SKIRT : DHOTI;

  return (
    <svg
      className={`puppet${className ? ` ${className}` : ""}`}
      viewBox="0 0 100 200"
      style={{ "--c": color } as CSSProperties}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <pattern id={`perf${uid}`} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="0.85" className="perf" />
        </pattern>
      </defs>
      <g transform={flip ? "translate(100 0) scale(-1 1)" : undefined}>
        <g transform={`translate(${50 * (1 - scale)} ${192 * (1 - scale)}) scale(${scale})`}>
          <g className="arm arm-back">
            <path d="M45 62 L37 90 L45 112" className="limb limb-shade" />
            <circle cx="45" cy="112" r="3.4" className="shade" />
            <line x1="45" y1="112" x2="38" y2="214" className="rod" />
          </g>

          {child && (
            <g className="legs">
              <line x1="46" y1={female ? 140 : 132} x2="46" y2="190" className="limb limb-shade thin" />
              <line x1="54" y1={female ? 140 : 132} x2="54" y2="190" className="limb limb-shade thin" />
            </g>
          )}
          <path d={lower} className="leather" />
          <path d={lower} fill={dots} />
          {female && !child && (
            <>
              <path d="M27 181 L73 181" className="trim wide" />
              <path d="M30 169 L70 169" className="trim" />
            </>
          )}
          {!female && !child && <path d="M44 154 L45 120 M54 154 L55 120" className="trim faint" />}

          <path d={TORSO} className="leather" />
          <path d={TORSO} fill={dots} />
          <path d="M43 63 Q50 72 57 63" className="trim" />
          <path d="M46 50 L54 50 L55 60 L45 60 Z" className="shade" />

          <g className="head">
            {elder && female && (
              <>
                <path d={VEIL} className="veil" />
                <path d={VEIL} fill={dots} />
              </>
            )}
            <circle cx="50" cy="40" r="11.5" className="leather" />
            <path d="M60 37 L67 42.5 L60.5 45 Z" className="leather" />
            <path d="M51.5 37.5 Q55.5 34 59.5 37.5 Q55.5 40.5 51.5 37.5 Z" className="eye" />
            <circle cx="55.8" cy="37.6" r="1.4" className="pupil" />
            <circle cx="46" cy="45.5" r="2.2" className="trim-fill" />
            {!female && !child && (
              <>
                <path d={TURBAN} className="shade" />
                <path d="M61 20 Q68 7 75 11" className="trim" />
                <circle cx="60" cy="24" r="1.6" className="trim-fill" />
              </>
            )}
            {!female && elder && <path d="M51 47 Q55 61 63.5 49 Q58 46 51 47 Z" className="beard" />}
            {female && !child && !elder && (
              <>
                <path d={HAIR} className="hair" />
                <circle cx="37" cy="33" r="6" className="hair" />
                <circle cx="32.5" cy="30" r="1.4" className="trim-fill" />
                <circle cx="35.5" cy="27" r="1.4" className="trim-fill" />
                <circle cx="40" cy="27.5" r="1.4" className="trim-fill" />
              </>
            )}
            {child && (
              <>
                <path d={CHILD_HAIR} className="hair" />
                {female ? (
                  <>
                    <circle cx="39" cy="36" r="4.5" className="hair" />
                    <circle cx="36" cy="39.5" r="1.5" className="trim-fill" />
                  </>
                ) : (
                  <path d="M47 30 Q49 20 55 28" className="limb hair-stroke" />
                )}
              </>
            )}
          </g>

          <g className="arm arm-front">
            <path d="M57 62 L69 86 L83 74" className="limb" />
            <circle cx="83" cy="74" r="3.6" className="leather" />
            <circle cx="76.5" cy="80.5" r="2.4" className="trim-ring" />
            {elder && <line x1="83" y1="74" x2="87" y2="190" className="stick" />}
            <line x1="83" y1="74" x2="72" y2="214" className="rod" />
          </g>
        </g>
      </g>
    </svg>
  );
}
