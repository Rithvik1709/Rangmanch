export interface Token {
  text: string;
  word: boolean;
}

const PAUSE = /[,;:।॥.!?]["”’']?$/u;

export function tokenize(text: string): Token[] {
  return text
    .split(/(\s+)/)
    .filter(Boolean)
    .map((t) => ({ text: t, word: !/^\s+$/.test(t) }));
}

function weightOf(token: Token): number {
  const letters = (token.text.match(/[\p{L}\p{M}\p{N}]/gu) ?? []).length;
  return Math.max(1, letters) + (PAUSE.test(token.text) ? 3 : 0);
}

export function activeToken(tokens: Token[], progress: number): number {
  if (!(progress > 0)) return -1;
  const words = tokens.map((t, i) => ({ i, weight: t.word ? weightOf(t) : 0 })).filter((w) => w.weight > 0);
  if (!words.length) return -1;
  const total = words.reduce((n, w) => n + w.weight, 0);
  const target = Math.min(progress, 1) * total;
  let reached = 0;
  for (const w of words) {
    reached += w.weight;
    if (target < reached) return w.i;
  }
  return words[words.length - 1].i;
}

export function pairedTokens(native: Token[], latin: Token[], progress: number): [number, number] {
  const first = activeToken(native, progress);
  const nativeWords = native.flatMap((t, i) => (t.word ? [i] : []));
  const latinWords = latin.flatMap((t, i) => (t.word ? [i] : []));
  if (first >= 0 && nativeWords.length === latinWords.length) return [first, latinWords[nativeWords.indexOf(first)]];
  return [first, activeToken(latin, progress)];
}
