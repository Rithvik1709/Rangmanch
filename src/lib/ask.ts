import "server-only";
import { chat, spokenReply } from "./chat";
import { askable, gate, recentLines, type GateSource } from "./gate";
import { isMocked, mockAnswer } from "./mock";
import { HttpError } from "./sarvam";
import { LANGUAGES, NARRATOR, type ChatTurn, type Language } from "./types";

const CONTEXT_CHARS = 6000;

export interface AskInput extends GateSource {
  language: Language;
  character: string;
  question: string;
  history: ChatTurn[];
  heard: number;
}

function persona(input: AskInput): string {
  const language = LANGUAGES[input.language];
  if (input.character === NARRATOR) {
    return `You are the storyteller of a ${language} story, speaking warmly to a listener who has paused the story to ask you something.`;
  }
  const who = input.characters.find((c) => c.name === input.character);
  return [
    `You are ${input.character}, a character in a ${language} story.`,
    who?.description ? `About you: ${who.description}` : "",
    "A listener has paused the story to talk to you. Stay in character and speak in the first person: say 'I' and 'me', and never refer to yourself by your own name.",
  ]
    .filter(Boolean)
    .join(" ");
}

export async function answerQuestion(input: AskInput): Promise<{ answer: string; heard: number }> {
  const context = gate(input, input.heard);
  if (!askable(context).includes(input.character)) {
    throw new HttpError(400, "That character hasn't appeared in the story yet.");
  }
  if (isMocked("chat")) return { answer: mockAnswer(input.language, input.character, context), heard: context.heard };

  const known = context.facts
    .filter((f) => input.character === NARRATOR || f.speaker === input.character)
    .map((f) => `- ${f.fact}`)
    .join("\n");

  const system = [
    persona(input),
    `Always answer in ${LANGUAGES[input.language]}, in its own script, in one to three short sentences that sound natural spoken aloud.`,
    "You only know the part of the story the listener has heard so far, shown below. Nothing after it has happened yet.",
    "If they ask about anything that has not happened yet, say you don't know yet and invite them to keep listening. Never guess or hint at what comes later.",
    "Never mention being an AI, a model, a script or a book.",
    "",
    "STORY SO FAR",
    recentLines(context.lines, CONTEXT_CHARS),
    known ? `\nWHAT YOU KNOW\n${known}` : "",
  ].join("\n");

  const result = await chat({
    model: "sarvam-105b-conversations",
    service: "chat",
    temperature: 0.7,
    maxTokens: 400,
    messages: [
      { role: "system", content: system },
      ...input.history.slice(-6),
      { role: "user", content: input.question },
    ],
  });
  const answer = spokenReply(result.content);
  if (!answer) throw new Error("The character had nothing to say. Try asking again.");
  return { answer, heard: context.heard };
}
