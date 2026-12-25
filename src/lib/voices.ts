import { NARRATOR, type Age, type Character, type Emotion, type Gender, type Language } from "./types";

type Bucket = `${Age}-${Exclude<Gender, "unknown">}`;

interface VoicePool {
  narrator: string;
  buckets: Record<Bucket, string[]>;
}

const POOLS: Record<Language, VoicePool> = {
  "hi-IN": {
    narrator: "shubh_hi_stories_dramatic",
    buckets: {
      "child-male": ["kunal_hi_kids"],
      "child-female": ["chhavi_hi_kids", "ritu_hi_kids"],
      "adult-male": [
        "ratan_hi_customer_expressive",
        "kabir_hi_conversational",
        "advait_hi_character",
        "amit_hi_conversational",
        "aditya_hi_conversational",
        "rahul_hi_conversational",
      ],
      "adult-female": [
        "roopa_hi_conversational",
        "kavya_hi_conversational",
        "aparna_hi_customer",
        "shreya_hi_conversational",
        "simran_hi_conversation",
      ],
      "elder-male": ["ashok_hi_character", "mahesh_hi_documentary"],
      "elder-female": ["roopa_hi_companion", "shalini_hi_companion"],
    },
  },
  "kn-IN": {
    narrator: "prajwal_kn_narration",
    buckets: {
      "child-male": ["chetan_kn_conversation"],
      "child-female": ["spoorthi_kn_customer"],
      "adult-male": ["darshan_kn_customer", "yashas_kn_sales", "chetan_kn_conversation", "manjunath_kn_ivr"],
      "adult-female": ["chaitra_kn_conversation", "sahana_kn_customer", "spoorthi_kn_customer", "hamsa_kn_narration"],
      "elder-male": ["manjunath_kn_ivr", "darshan_kn_customer"],
      "elder-female": ["suchitra_kn_narration", "hamsa_kn_narration"],
    },
  },
};

const PACE: Record<Emotion, number> = {
  neutral: 1,
  happy: 1.05,
  sad: 0.9,
  angry: 1.05,
  excited: 1.1,
  fearful: 1.05,
  surprised: 1.05,
  tender: 0.92,
};

export function paceFor(emotion: Emotion): number {
  return PACE[emotion];
}

export function voicesFor(language: Language): string[] {
  const pool = POOLS[language];
  return [...new Set([pool.narrator, ...Object.values(pool.buckets).flat()])];
}

export function isKnownVoice(language: Language, voice: string): boolean {
  return voicesFor(language).includes(voice);
}

function candidates(pool: VoicePool, character: Character): string[] {
  const other = character.gender === "female" ? "male" : "female";
  const gender = character.gender === "female" ? "female" : "male";
  const order: Bucket[] = [
    `${character.age}-${gender}`,
    ...(character.gender === "unknown" ? [`${character.age}-female` as Bucket] : []),
    `adult-${gender}`,
    `${character.age}-${other}`,
    `adult-${other}`,
  ];
  return [...new Set([...order.flatMap((b) => pool.buckets[b]), ...Object.values(pool.buckets).flat()])].filter(
    (v) => v !== pool.narrator,
  );
}

export function castVoices(
  language: Language,
  characters: Character[],
  existing: Record<string, string> = {},
): Record<string, string> {
  const pool = POOLS[language];
  const known = new Set(voicesFor(language));
  const cast: Record<string, string> = { [NARRATOR]: known.has(existing[NARRATOR]) ? existing[NARRATOR] : pool.narrator };
  const used = new Set<string>([cast[NARRATOR]]);
  for (const character of characters) {
    const kept = existing[character.name];
    if (kept && known.has(kept)) {
      cast[character.name] = kept;
      used.add(kept);
    }
  }
  for (const character of characters) {
    if (cast[character.name]) continue;
    const options = candidates(pool, character);
    const voice = options.find((v) => !used.has(v)) ?? options[0] ?? pool.narrator;
    cast[character.name] = voice;
    used.add(voice);
  }
  return cast;
}

export function voiceLabel(voice: string): string {
  const [name, , ...style] = voice.split("_");
  const title = name.charAt(0).toUpperCase() + name.slice(1);
  return style.length ? `${title} (${style.join(" ")})` : title;
}
