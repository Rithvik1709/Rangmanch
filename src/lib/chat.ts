import "server-only";
import { charge, ensureBudget, llmCost } from "./budget";
import { sarvamJson } from "./sarvam";
import type { Service } from "./types";

export type ChatModel = "sarvam-105b" | "sarvam-105b-conversations";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  model: ChatModel;
  messages: ChatMessage[];
  maxTokens: number;
  temperature: number;
  service: Service;
  reasoningEffort?: "low" | "medium" | "high";
  responseFormat?: Record<string, unknown>;
}

interface ChatResponse {
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  choices?: { finish_reason?: string; message?: { content?: string | null } }[];
}

export interface ChatResult {
  content: string;
  finishReason: string;
}

export async function chat(options: ChatOptions): Promise<ChatResult> {
  const promptChars = options.messages.reduce((n, m) => n + m.content.length, 0);
  await ensureBudget(llmCost(promptChars, options.maxTokens));
  const response = await sarvamJson<ChatResponse>("/v2/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: options.model,
      messages: options.messages,
      max_tokens: options.maxTokens,
      temperature: options.temperature,
      ...(options.reasoningEffort ? { reasoning_effort: options.reasoningEffort } : {}),
      ...(options.responseFormat ? { response_format: options.responseFormat } : {}),
    }),
  });
  await charge(options.service, llmCost(response.usage?.prompt_tokens ?? 0, response.usage?.completion_tokens ?? 0));
  const choice = response.choices?.[0];
  return { content: (choice?.message?.content ?? "").trim(), finishReason: choice?.finish_reason ?? "" };
}

export function spokenReply(content: string): string {
  return content
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/^["“”']+|["“”']+$/g, "")
    .replace(/\*+/g, "")
    .trim();
}
