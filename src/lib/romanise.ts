import type { Language } from "./types";

interface Style {
  schwa: "full" | "final" | "none";
  finalNasal: string;
  vocalic: string;
}

interface Akshara {
  block: number;
  off: number;
  cons: string;
  vowel: string;
  nasal: boolean;
  visarga: boolean;
  dropped: boolean;
  double: boolean;
  bare: boolean;
  carrier: boolean;
}

interface ScriptExtras {
  consonants?: Record<number, string>;
  cluster?: Record<number, string>;
  nukta?: Record<number, string>;
  bare?: Record<number, string>;
}

const DEVANAGARI = 0x0900;
const BENGALI = 0x0980;
const GURMUKHI = 0x0a00;
const ORIYA = 0x0b00;
const TAMIL = 0x0b80;
const KANNADA = 0x0c80;
const MALAYALAM = 0x0d00;
const LAST_INDIC = 0x0d7f;

const INHERENT = "\u0000";
const VOCALIC = "\u0001";

const STYLES: Record<Language, Style> = {
  "hi-IN": { schwa: "full", finalNasal: "n", vocalic: "ri" },
  "bn-IN": { schwa: "full", finalNasal: "n", vocalic: "ri" },
  "gu-IN": { schwa: "full", finalNasal: "n", vocalic: "ru" },
  "kn-IN": { schwa: "none", finalNasal: "m", vocalic: "ru" },
  "ml-IN": { schwa: "none", finalNasal: "m", vocalic: "ru" },
  "mr-IN": { schwa: "full", finalNasal: "n", vocalic: "ru" },
  "od-IN": { schwa: "final", finalNasal: "n", vocalic: "ru" },
  "pa-IN": { schwa: "full", finalNasal: "n", vocalic: "ri" },
  "ta-IN": { schwa: "none", finalNasal: "m", vocalic: "ru" },
  "te-IN": { schwa: "none", finalNasal: "m", vocalic: "ru" },
};

const CONSONANTS = [
  "k", "kh", "g", "gh", "n", "ch", "chh", "j", "jh", "n",
  "t", "th", "d", "dh", "n", "t", "th", "d", "dh", "n",
  "n", "p", "ph", "b", "bh", "m", "y", "r", "r", "l",
  "l", "zh", "v", "sh", "sh", "s", "h",
];

const VOWELS: Record<number, string> = {
  0x05: "a", 0x06: "aa", 0x07: "i", 0x08: "ee", 0x09: "u", 0x0a: "oo", 0x0b: VOCALIC, 0x0c: "li",
  0x0d: "e", 0x0e: "e", 0x0f: "e", 0x10: "ai", 0x11: "o", 0x12: "o", 0x13: "o", 0x14: "au",
  0x60: VOCALIC, 0x61: "li",
};

const SIGNS: Record<number, string> = {
  0x3e: "aa", 0x3f: "i", 0x40: "ee", 0x41: "u", 0x42: "oo", 0x43: VOCALIC, 0x44: VOCALIC,
  0x45: "e", 0x46: "e", 0x47: "e", 0x48: "ai", 0x49: "o", 0x4a: "o", 0x4b: "o", 0x4c: "au",
  0x57: "au", 0x62: "li", 0x63: "li",
};

const NUKTA: Record<number, string> = {
  0x15: "q", 0x16: "kh", 0x17: "gh", 0x1c: "z", 0x21: "d", 0x22: "dh", 0x28: "n", 0x2b: "f",
  0x2f: "y", 0x30: "r", 0x32: "l", 0x33: "zh", 0x38: "sh",
};

const EXTRAS: Record<number, ScriptExtras> = {
  [DEVANAGARI]: {
    consonants: { 0x58: "q", 0x59: "kh", 0x5a: "gh", 0x5b: "z", 0x5c: "d", 0x5d: "dh", 0x5e: "f", 0x5f: "y" },
  },
  [BENGALI]: {
    consonants: { 0x2f: "j", 0x5c: "r", 0x5d: "rh", 0x5f: "y", 0x70: "r", 0x71: "w" },
    cluster: { 0x2c: "w", 0x2f: "y" },
    nukta: { 0x21: "r", 0x22: "rh" },
    bare: { 0x4e: "t" },
  },
  [GURMUKHI]: {
    consonants: { 0x59: "kh", 0x5a: "gh", 0x5b: "z", 0x5c: "r", 0x5e: "f" },
  },
  [ORIYA]: {
    consonants: { 0x2f: "j", 0x5c: "r", 0x5d: "rh", 0x5f: "y", 0x71: "w" },
    cluster: { 0x2f: "y" },
    nukta: { 0x21: "r", 0x22: "rh" },
  },
  [KANNADA]: {
    consonants: { 0x5e: "l" },
  },
  [MALAYALAM]: {
    consonants: { 0x19: "ng", 0x1e: "nj", 0x24: "th" },
    bare: { 0x4e: "r", 0x54: "m", 0x55: "y", 0x56: "zh", 0x7a: "n", 0x7b: "n", 0x7c: "r", 0x7d: "l", 0x7e: "l", 0x7f: "k" },
  },
};

const TAMIL_STOPS: Record<number, [initial: string, closed: string, nasal: string, open: string]> = {
  0x15: ["k", "k", "g", "g"],
  0x1a: ["s", "ch", "j", "s"],
  0x1f: ["t", "t", "d", "d"],
  0x24: ["th", "th", "dh", "dh"],
  0x2a: ["p", "p", "b", "b"],
};

const TAMIL_NASALS = new Set([0x19, 0x1e, 0x23, 0x28, 0x29, 0x2e]);

function blockOf(code: number): number {
  return code >= DEVANAGARI && code <= LAST_INDIC ? code & ~0x7f : 0;
}

function akshara(block: number, off: number, cons: string, vowel: string): Akshara {
  return { block, off, cons, vowel, nasal: false, visarga: false, dropped: false, double: false, bare: false, carrier: false };
}

function closed(a: Akshara | undefined): a is Akshara {
  return !!a && !!a.cons && a.vowel === "" && !a.bare;
}

function hasVowel(a: Akshara | undefined): boolean {
  return !!a && a.vowel !== "" && !a.dropped;
}

function dropSchwas(word: Akshara[], medial: boolean): void {
  const last = word.length - 1;
  if (last < 1) return;
  if (word[last].vowel === INHERENT && !word[last].nasal && word[last - 1].vowel !== "") word[last].dropped = true;
  if (!medial) return;
  for (let i = last - 1; i >= 1; i--) {
    const a = word[i];
    if (a.vowel !== INHERENT || a.nasal || a.visarga || !a.cons) continue;
    if (hasVowel(word[i - 1]) && hasVowel(word[i + 1])) a.dropped = true;
  }
}

function tamilSounds(word: Akshara[]): void {
  word.forEach((a, i) => {
    if (a.block !== TAMIL || !a.cons) return;
    const prev = word[i - 1];
    const shut = closed(prev) && prev.block === TAMIL;
    const sounds = TAMIL_STOPS[a.off];
    if (sounds) {
      if (!prev) a.cons = sounds[0];
      else if (shut && prev.off === a.off) {
        a.cons = sounds[1];
        prev.cons = sounds[1].charAt(0);
      } else if (shut && TAMIL_NASALS.has(prev.off)) a.cons = sounds[2];
      else a.cons = shut ? sounds[1] : sounds[3];
    } else if (a.off === 0x31 && shut && prev.off === 0x31) {
      prev.cons = "t";
    } else if (a.off === 0x31 && shut && prev.off === 0x29) {
      a.cons = "dr";
    }
  });
}

function malayalamSounds(word: Akshara[]): void {
  word.forEach((a, i) => {
    const prev = word[i - 1];
    if (a.block !== MALAYALAM || !a.cons || !closed(prev) || prev.block !== MALAYALAM) return;
    if (a.off === 0x31 && (prev.off === 0x31 || prev.off === 0x28)) {
      a.cons = "t";
      if (prev.off === 0x31) prev.cons = "t";
    } else if (prev.off === 0x19 || prev.off === 0x1e) {
      if (a.off === prev.off) a.cons = a.off === 0x19 ? "g" : "j";
      prev.cons = "n";
    } else if (prev.cons.length > 1 && a.cons.startsWith(prev.cons)) {
      prev.cons = "";
    }
  });
}

function shorten(vowel: string, single: boolean, nasal: boolean): string {
  if (single && nasal) return vowel;
  if (vowel === "aa") return "a";
  if (vowel === "ee") return "i";
  return vowel;
}

function spell(word: Akshara[], style: Style): string {
  if (style.schwa !== "none") dropSchwas(word, style.schwa === "full");
  tamilSounds(word);
  malayalamSounds(word);
  let out = "";
  word.forEach((a, i) => {
    let vowel = a.vowel === INHERENT ? (a.dropped ? "" : "a") : a.vowel;
    if (i === word.length - 1) {
      vowel = shorten(vowel, word.length === 1, a.nasal);
      if (a.block === MALAYALAM && closed(a)) vowel = "u";
    }
    out += (a.double ? a.cons.charAt(0) : "") + a.cons + vowel;
    if (a.nasal) {
      const next = word[i + 1]?.cons ?? "";
      out += !next ? style.finalNasal : /^[pbm]/.test(next) ? "m" : "n";
    }
    if (a.visarga) out += "h";
  });
  return out;
}

export function romanise(text: string, language: Language): string {
  const style = STYLES[language];
  const resolve = (value: string) => (value === VOCALIC ? style.vocalic : value);
  let out = "";
  let word: Akshara[] = [];
  let double = false;
  const flush = () => {
    if (word.length) out += spell(word, style);
    word = [];
    double = false;
  };

  for (const char of text.normalize("NFC")) {
    if (char === "‌" || char === "‍") continue;
    const code = char.codePointAt(0) ?? 0;
    const block = blockOf(code);
    if (!block) {
      flush();
      out += char;
      continue;
    }
    const off = code - block;
    const extras = EXTRAS[block] ?? {};
    const last = word.at(-1);
    const consonant = extras.consonants?.[off] ?? (off >= 0x15 && off <= 0x39 ? CONSONANTS[off - 0x15] : undefined);

    if (extras.bare?.[off] !== undefined) {
      const a = akshara(block, off, extras.bare[off], "");
      a.bare = true;
      word.push(a);
    } else if (consonant !== undefined) {
      const a = akshara(block, off, (closed(last) && extras.cluster?.[off]) || consonant, INHERENT);
      a.double = double;
      double = false;
      word.push(a);
    } else if (off === 0x3c) {
      const value = last && (extras.nukta?.[last.off] ?? NUKTA[last.off]);
      if (last && value) last.cons = value;
    } else if (SIGNS[off] !== undefined) {
      if (last && (last.cons || last.carrier) && last.vowel === INHERENT) last.vowel = resolve(SIGNS[off]);
      else word.push(akshara(block, off, "", resolve(SIGNS[off])));
    } else if (off === 0x4d) {
      if (last && last.cons) last.vowel = "";
    } else if (VOWELS[off] !== undefined) {
      word.push(akshara(block, off, "", resolve(VOWELS[off])));
    } else if (off <= 0x02 || (block === GURMUKHI && off === 0x70)) {
      if (last) last.nasal = true;
      else word.push(akshara(block, off, "n", ""));
    } else if (off === 0x03) {
      if (last) last.visarga = true;
    } else if (block === GURMUKHI && off === 0x71) {
      double = true;
    } else if (block === GURMUKHI && (off === 0x72 || off === 0x73)) {
      const a = akshara(block, off, "", INHERENT);
      a.carrier = true;
      word.push(a);
    } else if (off === 0x50) {
      flush();
      out += "om";
    } else if (off === 0x64 || off === 0x65) {
      flush();
      out += ".";
    } else if (off >= 0x66 && off <= 0x6f) {
      flush();
      out += String(off - 0x66);
    } else if (off !== 0x3d && (off < 0x51 || off > 0x56)) {
      flush();
      out += char;
    }
  }
  flush();
  return out;
}

export function splitForLimit(text: string, max: number): string[] {
  const parts: string[] = [];
  let current = "";
  const push = (piece: string) => {
    if (!piece) return;
    if (current && current.length + piece.length + 1 > max) {
      parts.push(current);
      current = "";
    }
    current = current ? `${current} ${piece}` : piece;
  };
  for (const sentence of text.trim().split(/(?<=[।॥.!?])\s+/)) {
    if (sentence.length <= max) {
      push(sentence);
      continue;
    }
    for (const word of sentence.split(/\s+/)) {
      for (let i = 0; i < word.length; i += max) push(word.slice(i, i + max));
    }
  }
  if (current) parts.push(current);
  return parts;
}
