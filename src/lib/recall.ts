import "server-only";
import { charge, ensureBudget, prismCost } from "./budget";
import { chat, spokenReply } from "./chat";
import { recentLines } from "./gate";
import { isMocked, mockGivesAway, mockHint, mockScore } from "./mock";
import { safeHint } from "./recallLines";
import { sarvamJson } from "./sarvam";
import { LANGUAGES, NARRATOR, type Character, type Language, type PointResult } from "./types";

export interface ScorablePoint {
  id: string;
  point: string;
  keywords: string[];
  line?: number;
}

const HIT_THRESHOLD = 0.5;

interface PrismResponse {
  answers?: Record<string, { type?: string; noul?: number }>;
  usage?: { input_tokens?: number };
}

export async function scoreRetelling(language: Language, transcript: string, points: ScorablePoint[]): Promise<PointResult[]> {
  if (!points.length) return [];
  if (!transcript.trim()) return points.map((p) => ({ id: p.id, probability: 0, hit: false }));
  if (isMocked("score")) return mockScore(transcript, points);

  const questions = Object.fromEntries(
    points.map((p) => [
      p.id,
      {
        type: "noul",
        instructions: `The state is a listener's spoken retelling of a ${LANGUAGES[language]} story. Does the retelling include this event: ${p.point}`,
        criteria: {
          true: "The retelling states or clearly implies this event, in any words or language.",
          false: "The retelling leaves this event out or gets it wrong.",
        },
      },
    ]),
  );
  const estimateTokens = transcript.length + points.reduce((n, p) => n + p.point.length + 200, 0);
  await ensureBudget(prismCost(estimateTokens));
  const response = await sarvamJson<PrismResponse>("/v2/systemone", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "sarvam-prism", state: transcript, questions }),
  });
  await charge("score", prismCost(response.usage?.input_tokens ?? estimateTokens));
  return points.map((p) => {
    const probability = response.answers?.[p.id]?.noul ?? 0;
    return { id: p.id, probability, hit: probability >= HIT_THRESHOLD };
  });
}

export interface HintInput {
  language: Language;
  character: string;
  characters: Character[];
  point: ScorablePoint;
  transcript: string;
  lines: { speaker: string; text: string }[];
}

export interface HintResult {
  hint: string;
  checkedBy: "prism" | "keywords";
  rewrites: number;
}

const HINT_ATTEMPTS = 2;

async function writeHint(input: HintInput, retry: boolean): Promise<string> {
  if (isMocked("chat")) return mockHint(input.language, input.point, input.lines);
  const language = LANGUAGES[input.language];
  const who = input.characters.find((c) => c.name === input.character);
  const self =
    input.character === NARRATOR
      ? `You are the storyteller of a ${language} story.`
      : `You are ${input.character}, a character in a ${language} story.${who?.description ? ` About you: ${who.description}` : ""}`;
  const result = await chat({
    model: "sarvam-105b-conversations",
    service: "chat",
    temperature: retry ? 0.9 : 0.7,
    maxTokens: 300,
    messages: [
      {
        role: "system",
        content: [
          self,
          "A listener is retelling the story to you from memory and has left out one important part.",
          `Give a warm, playful hint in ${language}, in its own script, one or two short sentences, that nudges them toward it without saying it outright.`,
          "Never name the key object, person or event of the forgotten part. Ask a question about where or when it happened, or how someone felt, so they have to remember it themselves.",
          input.point.keywords.length ? `Do not use any of these words or their forms: ${input.point.keywords.join(", ")}.` : null,
          retry ? "Your last hint gave the answer away. Be much more indirect this time." : null,
          "Keep it under 25 words.",
          "Speak directly to them in the first person. Never mention being an AI.",
          "",
          "THE STORY",
          recentLines(input.lines, 6000),
          "",
          `THE PART THEY FORGOT: ${input.point.point}`,
        ]
          .filter((line) => line !== null)
          .join("\n"),
      },
      { role: "user", content: input.transcript || "..." },
    ],
  });
  return spokenReply(result.content);
}

async function givesAway(input: HintInput, hint: string): Promise<boolean> {
  if (mockGivesAway(hint, input.point.keywords)) return true;
  if (isMocked("score")) return false;
  const language = LANGUAGES[input.language];
  const questions = {
    hint: {
      type: "noul",
      instructions: `The state is a hint a storyteller gave to a listener who forgot part of a ${language} story. The forgotten part is: ${input.point.point}. Does the hint give the forgotten part away?`,
      criteria: {
        true: "The hint states the forgotten part or names its key object, person or event, so the listener would not need to remember anything.",
        false: "The hint only nudges, for example by asking where, when or how someone felt, without revealing the forgotten part.",
      },
    },
  };
  const estimateTokens = hint.length + input.point.point.length + 300;
  await ensureBudget(prismCost(estimateTokens));
  const response = await sarvamJson<PrismResponse>("/v2/systemone", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "sarvam-prism", state: hint, questions }),
  });
  await charge("score", prismCost(response.usage?.input_tokens ?? estimateTokens));
  return (response.answers?.hint?.noul ?? 0) >= HIT_THRESHOLD;
}

export async function buildHint(input: HintInput): Promise<HintResult> {
  const checkedBy = isMocked("score") ? "keywords" : "prism";
  for (let attempt = 0; attempt < HINT_ATTEMPTS; attempt++) {
    const hint = await writeHint(input, attempt > 0);
    if (hint && !(await givesAway(input, hint))) return { hint, checkedBy, rewrites: attempt };
  }
  return { hint: safeHint(input.language), checkedBy, rewrites: HINT_ATTEMPTS };
}
