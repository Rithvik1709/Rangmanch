import { NARRATOR, speechLang, type Emotion, type Language } from "./types";
import { paceFor } from "./voices";

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
}

function pitchFor(speaker: string, voiceId: string): number {
  if (speaker === NARRATOR) return 1;
  if (voiceId.includes("_kids")) return 1.6;
  return 0.75 + (hash(voiceId) % 7) * 0.1;
}

function systemVoice(language: Language): SpeechSynthesisVoice | null {
  const prefix = speechLang(language).slice(0, 2).toLowerCase();
  return window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(prefix)) ?? null;
}

export function speakInBrowser(
  text: string,
  language: Language,
  speaker: string,
  voiceId: string,
  emotion: Emotion,
  done: () => void,
  onBoundary?: (charIndex: number) => void,
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    setTimeout(done, 0);
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = speechLang(language);
  utterance.voice = systemVoice(language);
  utterance.pitch = pitchFor(speaker, voiceId);
  utterance.rate = paceFor(emotion);
  if (onBoundary) utterance.onboundary = (e) => onBoundary(e.charIndex);
  utterance.onend = done;
  utterance.onerror = done;
  window.speechSynthesis.speak(utterance);
}

export function cancelBrowserSpeech(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
