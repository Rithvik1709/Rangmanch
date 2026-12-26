import { PHRASES } from "./phrases";
import { NARRATOR, type Language } from "./types";

export function openingLine(language: Language, character: string): string {
  const phrases = PHRASES[language];
  return character === NARRATOR ? phrases.greet : phrases.greetAs(character);
}

export function praiseLine(language: Language): string {
  return PHRASES[language].praise;
}

export function retryLine(language: Language): string {
  return PHRASES[language].retry;
}

export function safeHint(language: Language): string {
  return PHRASES[language].safeHint;
}
