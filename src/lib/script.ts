import "server-only";
import { hashOf, readJson, writeJson } from "./cache";
import { chat, type ChatResult } from "./chat";
import { isMocked, mockScript } from "./mock";
import { SarvamError } from "./sarvam";
import { normalise, type ScriptBlock } from "./scriptShape";
import { AGES, EMOTIONS, GENDERS, LANGUAGES, NARRATOR, type Language, type PageScript } from "./types";

export type { ScriptBlock };

const PROMPT_VERSION = "v2";
const MAX_TOKENS = 16000;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["characters", "lines", "facts", "storyPoints"],
  properties: {
    characters: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "gender", "age", "description"],
        properties: {
          name: { type: "string" },
          gender: { type: "string", enum: GENDERS },
          age: { type: "string", enum: AGES },
          description: { type: "string" },
        },
      },
    },
    lines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["blockId", "speaker", "text", "emotion"],
        properties: {
          blockId: { type: "string" },
          speaker: { type: "string" },
          text: { type: "string" },
          emotion: { type: "string", enum: EMOTIONS },
        },
      },
    },
    facts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["speaker", "fact", "blockId"],
        properties: {
          speaker: { type: "string" },
          fact: { type: "string" },
          blockId: { type: "string" },
        },
      },
    },
    storyPoints: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["point", "keywords", "blockId"],
        properties: {
          point: { type: "string" },
          keywords: { type: "array", items: { type: "string" } },
          blockId: { type: "string" },
        },
      },
    },
  },
} as const;

function systemPrompt(language: Language, known: string[]): string {
  return [
    `You turn one page of a ${LANGUAGES[language]} story into a performance script for a cast of voice actors.`,
    "You receive the page's text blocks in reading order, each with an id.",
    "",
    "LINES",
    "Split every block into consecutive lines. Each line is spoken either by the Narrator or by exactly one character.",
    "Words a character says aloud, usually inside quotation marks or after a dash, belong to that character. Everything else, including speech tags such as 'उसने कहा' or 'ಎಂದು ಹೇಳಿದ', belongs to the Narrator.",
    "Copy the text exactly as printed, in the original script. Never translate, transliterate, summarise, correct or skip anything. Joining the lines of a block in order must reproduce that block.",
    `Use "${NARRATOR}" for narration. For characters, use the name as it appears in the text, in the original script, spelled the same way every time.`,
    known.length
      ? `Characters already met on earlier pages: ${known.join(", ")}. Reuse these exact spellings when they speak.`
      : "This is the first page of the story.",
    "If a speaker cannot be identified, use a short descriptive name in the original script.",
    "Choose the emotion that best fits how each line should be spoken.",
    "",
    "CHARACTERS",
    "List every character who speaks on this page with gender, age group, and a one-sentence English description based only on this page and earlier names. Do not list the Narrator.",
    "",
    "FACTS",
    "For each character who appears on this page, list short English facts they would now know or have experienced, each tied to the blockId where it happens. Only include what this page states. Never guess what happens later.",
    "",
    "STORY POINTS",
    "List the 1 to 4 most important plot events on this page, as short English sentences a listener should remember, each tied to the blockId where it happens.",
    "For each point give 2 or 3 keywords: important words copied from that block in the original script, shortened to their stem so that other word forms still match.",
    "",
    "Every blockId you use must be one of the ids you were given.",
  ].join("\n");
}

async function complete(language: Language, blocks: ScriptBlock[], known: string[], structured: boolean): Promise<ChatResult> {
  const system = structured
    ? systemPrompt(language, known)
    : `${systemPrompt(language, known)}\nReply with only a JSON object matching this JSON Schema:\n${JSON.stringify(SCHEMA)}`;
  return chat({
    model: "sarvam-105b",
    service: "script",
    reasoningEffort: "low",
    temperature: 0.2,
    maxTokens: MAX_TOKENS,
    messages: [
      { role: "system", content: system },
      { role: "user", content: JSON.stringify({ blocks }) },
    ],
    responseFormat: structured
      ? { type: "json_schema", json_schema: { name: "performance_script", schema: SCHEMA, strict: true } }
      : { type: "json_object" },
  });
}

function extractJson(content: string): unknown {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("The model did not return JSON.");
  return JSON.parse(content.slice(start, end + 1));
}

export async function buildScript(language: Language, blocks: ScriptBlock[], known: string[]): Promise<PageScript> {
  const key = `${hashOf(PROMPT_VERSION, language, JSON.stringify(blocks), JSON.stringify(known))}.json`;
  const saved = await readJson<PageScript>("script", key);
  if (saved) return saved;
  if (isMocked("script")) return mockScript(language, blocks);

  let result: ChatResult;
  try {
    result = await complete(language, blocks, known, true);
  } catch (error) {
    if (!(error instanceof SarvamError) || error.status !== 400) throw error;
    result = await complete(language, blocks, known, false);
  }
  if (result.finishReason === "length") throw new Error("The script was cut off. Try a page with less text.");
  if (!result.content) throw new Error("The model returned an empty script.");
  const script = normalise(extractJson(result.content), blocks);
  await writeJson("script", key, script);
  return script;
}
