import { NARRATOR, type Age, type Character, type Emotion, type Gender, type Language } from "./types";

type Bucket = `${Age}-${Exclude<Gender, "unknown">}`;

interface VoicePool {
  narrator: string;
  buckets: Partial<Record<Bucket, string[]>>;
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
  "bn-IN": {
    narrator: "arnab_bn_conversation",
    buckets: {
      "adult-male": ["bimal_bn_suspense", "rehan_hi_social"],
      "adult-female": ["roopa_bn_conversational", "suhani_hi_social"],
    },
  },
  "gu-IN": {
    narrator: "pooja_gu_conversational",
    buckets: {
      "adult-male": ["bhavik_gu_conversation", "ratan_hi_documentary"],
      "adult-female": ["pooja_gu_customer", "ritu_hi_customer"],
    },
  },
  "ml-IN": {
    narrator: "midhun_ml_companion",
    buckets: {
      "adult-male": ["sreejith_ml_customer", "shubh_hi_customer"],
      "adult-female": ["anagha_ml_companion", "nimisha_ml_companion"],
    },
  },
  "mr-IN": {
    narrator: "mukul_mr_stories",
    buckets: {
      "adult-male": ["soham_mr_narration", "nilesh_mr_conversation"],
      "adult-female": ["rupali_mr_stories", "neha_mr_narration", "ishita_mr_conversational", "ritu_mr_narration"],
    },
  },
  "od-IN": {
    narrator: "debasish_or_narration",
    buckets: {
      "adult-male": ["prasanta_or_documentary", "niranjan_or_companion", "manas_or_customer", "ashis_or_customer"],
      "adult-female": [
        "barsha_or_stories",
        "rashmita_or_companion",
        "jyotirmayee_or_edtech",
        "ipsita_or_customer",
        "snigdha_or_customer",
        "subhashree_or_customer",
      ],
    },
  },
  "pa-IN": {
    narrator: "harpreet_pa_narration",
    buckets: {
      "adult-male": ["anand_pa_conversation", "jaspal_pa_banking"],
      "adult-female": ["roopa_hi_conversational", "suhani_hi_social"],
    },
  },
  "ta-IN": {
    narrator: "gokul_ta_narration",
    buckets: {
      "adult-male": ["vijay_ta_narration", "senthil_ta_documentary", "arun_ta_customer", "ilango_ta_customer"],
      "adult-female": ["meenakshi_ta_narration", "nila_ta_customer", "thenmozhi_ta_customer"],
    },
  },
  "te-IN": {
    narrator: "chiranjeevi_te_stories",
    buckets: {
      "adult-male": ["raviteja_te_narration", "venkat_te_narration", "srinath_te_customer", "charan_te_companion"],
      "adult-female": [
        "harika_te_stories_dramatic",
        "kavitha_te_narration",
        "lavanya_te_narration",
        "sravani_te_companion",
        "mounika_te_narration",
      ],
    },
  },
};

function pooled(pool: VoicePool): string[] {
  return Object.values(pool.buckets).flatMap((voices) => voices ?? []);
}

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
  return [...new Set([pool.narrator, ...pooled(pool)])];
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
  return [...new Set([...order.flatMap((b) => pool.buckets[b] ?? []), ...pooled(pool)])].filter(
    (v) => v !== pool.narrator,
  );
}

function sameGender(pool: VoicePool, character: Character): string[] {
  if (character.gender === "unknown") return [];
  const buckets: Bucket[] = [`${character.age}-${character.gender}`, `adult-${character.gender}`];
  return [...new Set(buckets.flatMap((b) => pool.buckets[b] ?? []))].filter((v) => v !== pool.narrator);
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
  const reuse: Record<string, number> = {};
  for (const character of characters) {
    if (cast[character.name]) continue;
    const options = candidates(pool, character);
    const same = sameGender(pool, character);
    const fresh = same.find((v) => !used.has(v));
    const turn = reuse[character.gender] ?? 0;
    const repeat = same.length ? same[turn % same.length] : undefined;
    const voice = fresh ?? repeat ?? options.find((v) => !used.has(v)) ?? options[0] ?? pool.narrator;
    if (!fresh && repeat) reuse[character.gender] = turn + 1;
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
