import type { Language } from "./types";

interface ScriptTable {
  consonants: Record<string, string>;
  nukta: Record<string, string>;
  vowels: Record<string, string>;
  signs: Record<string, string>;
  virama: string;
  nasal: string[];
  visarga: string;
  nuktaMark: string;
  ignore: string[];
  zero: number;
  stops: Record<string, string>;
}

const DEVANAGARI: ScriptTable = {
  consonants: {
    क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n", च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "n",
    ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n", त: "t", थ: "th", द: "d", ध: "dh", न: "n",
    प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", ळ: "l", व: "v",
    श: "sh", ष: "sh", स: "s", ह: "h",
    "क़": "q", "ख़": "kh", "ग़": "gh", "ज़": "z", "ड़": "d", "ढ़": "dh", "फ़": "f", "य़": "y",
  },
  nukta: { क: "q", ख: "kh", ग: "gh", ज: "z", ड: "d", ढ: "dh", फ: "f", य: "y" },
  vowels: {
    अ: "a", आ: "aa", इ: "i", ई: "ee", उ: "u", ऊ: "oo", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au",
    ऍ: "e", ऑ: "o", ऎ: "e", ऒ: "o",
  },
  signs: {
    "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
    "ॅ": "e", "ॉ": "o", "ॆ": "e", "ॊ": "o",
  },
  virama: "्",
  nasal: ["ं", "ँ"],
  visarga: "ः",
  nuktaMark: "़",
  ignore: ["ऽ", "‌", "‍"],
  zero: 0x0966,
  stops: { "।": ".", "॥": ".", ॐ: "om" },
};

const KANNADA: ScriptTable = {
  consonants: {
    ಕ: "k", ಖ: "kh", ಗ: "g", ಘ: "gh", ಙ: "n", ಚ: "ch", ಛ: "chh", ಜ: "j", ಝ: "jh", ಞ: "n",
    ಟ: "t", ಠ: "th", ಡ: "d", ಢ: "dh", ಣ: "n", ತ: "t", ಥ: "th", ದ: "d", ಧ: "dh", ನ: "n",
    ಪ: "p", ಫ: "ph", ಬ: "b", ಭ: "bh", ಮ: "m", ಯ: "y", ರ: "r", ಱ: "r", ಲ: "l", ವ: "v",
    ಶ: "sh", ಷ: "sh", ಸ: "s", ಹ: "h", ಳ: "l", ೞ: "l",
  },
  nukta: { ಫ: "f", ಜ: "z" },
  vowels: {
    ಅ: "a", ಆ: "aa", ಇ: "i", ಈ: "ee", ಉ: "u", ಊ: "oo", ಋ: "ru", ಎ: "e", ಏ: "e", ಐ: "ai", ಒ: "o", ಓ: "o", ಔ: "au",
  },
  signs: {
    "ಾ": "aa", "ಿ": "i", "ೀ": "ee", "ು": "u", "ೂ": "oo", "ೃ": "ru", "ೆ": "e", "ೇ": "e", "ೈ": "ai", "ೊ": "o", "ೋ": "o", "ೌ": "au",
  },
  virama: "್",
  nasal: ["ಂ"],
  visarga: "ಃ",
  nuktaMark: "಼",
  ignore: ["ೕ", "ೖ", "‌", "‍"],
  zero: 0x0ce6,
  stops: {},
};

const INHERENT = "\u0000";

interface Akshara {
  raw: string;
  cons: string;
  vowel: string;
  nasal: boolean;
  visarga: boolean;
  dropped: boolean;
}

function tableFor(char: string): ScriptTable | null {
  const code = char.codePointAt(0) ?? 0;
  if (code >= 0x0900 && code <= 0x097f) return DEVANAGARI;
  if (code >= 0x0c80 && code <= 0x0cff) return KANNADA;
  return null;
}

function hasVowel(a: Akshara | undefined): boolean {
  return !!a && a.vowel !== "" && !a.dropped;
}

function dropSchwas(word: Akshara[]): void {
  const last = word.length - 1;
  if (last < 1) return;
  if (word[last].vowel === INHERENT && !word[last].nasal && word[last - 1].vowel !== "") word[last].dropped = true;
  for (let i = last - 1; i >= 1; i--) {
    const a = word[i];
    if (a.vowel !== INHERENT || a.nasal || a.visarga || !a.cons) continue;
    if (hasVowel(word[i - 1]) && hasVowel(word[i + 1])) a.dropped = true;
  }
}

function shorten(vowel: string, single: boolean, nasal: boolean): string {
  if (single && nasal) return vowel;
  if (vowel === "aa") return "a";
  if (vowel === "ee") return "i";
  return vowel;
}

function spell(word: Akshara[], schwaDeletion: boolean, finalNasal: string): string {
  if (schwaDeletion) dropSchwas(word);
  let out = "";
  word.forEach((a, i) => {
    let vowel = a.vowel === INHERENT ? (a.dropped ? "" : "a") : a.vowel;
    if (i === word.length - 1) vowel = shorten(vowel, word.length === 1, a.nasal);
    out += a.cons + vowel;
    if (a.nasal) {
      const next = word[i + 1]?.cons ?? "";
      out += !next ? finalNasal : /^[pbm]/.test(next) ? "m" : "n";
    }
    if (a.visarga) out += "h";
  });
  return out;
}

export function romanise(text: string, language: Language): string {
  const schwaDeletion = language === "hi-IN";
  const finalNasal = language === "kn-IN" ? "m" : "n";
  let out = "";
  let word: Akshara[] = [];
  const flush = () => {
    if (word.length) out += spell(word, schwaDeletion, finalNasal);
    word = [];
  };

  for (const char of text) {
    const table = tableFor(char);
    if (!table) {
      flush();
      out += char;
      continue;
    }
    const last = word.at(-1);
    if (table.consonants[char] !== undefined) {
      word.push({ raw: char, cons: table.consonants[char], vowel: INHERENT, nasal: false, visarga: false, dropped: false });
    } else if (char === table.nuktaMark) {
      if (last && table.nukta[last.raw]) last.cons = table.nukta[last.raw];
    } else if (table.signs[char] !== undefined) {
      if (last && last.cons && last.vowel === INHERENT) last.vowel = table.signs[char];
      else word.push({ raw: char, cons: "", vowel: table.signs[char], nasal: false, visarga: false, dropped: false });
    } else if (char === table.virama) {
      if (last && last.cons) last.vowel = "";
    } else if (table.vowels[char] !== undefined) {
      word.push({ raw: char, cons: "", vowel: table.vowels[char], nasal: false, visarga: false, dropped: false });
    } else if (table.nasal.includes(char)) {
      if (last) last.nasal = true;
      else word.push({ raw: char, cons: "n", vowel: "", nasal: false, visarga: false, dropped: false });
    } else if (char === table.visarga) {
      if (last) last.visarga = true;
    } else if (table.ignore.includes(char)) {
      continue;
    } else if (table.stops[char] !== undefined) {
      flush();
      out += table.stops[char];
    } else {
      const code = char.codePointAt(0)!;
      flush();
      out += code >= table.zero && code <= table.zero + 9 ? String(code - table.zero) : char;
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
