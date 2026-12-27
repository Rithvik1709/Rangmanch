import "server-only";
import { readJson, writeJson } from "./cache";
import { SarvamError } from "./sarvam";
import { SERVICES, type Service, type UsageSummary } from "./types";

export const PRICES_INR = {
  parsePage: 0.5,
  ttsPer1kChars: 2,
  llmInputPer1M: 10,
  llmOutputPer1M: 25,
  sttPerMinute: 0.49,
  prismInputPer1M: 4,
  translitPer1kChars: 2,
  callPerMinute: 3.5,
} as const;

const DEFAULT_BUDGET_INR = 20;

interface Ledger {
  spent: number;
  calls: Record<Service, number>;
}

let queue: Promise<unknown> = Promise.resolve();

function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export function budgetLimit(): number {
  const value = Number(process.env.SARVAM_BUDGET_INR);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_BUDGET_INR;
}

async function load(): Promise<Ledger> {
  const ledger = await readJson<Ledger>("ledger", "spend.json");
  return {
    spent: typeof ledger?.spent === "number" ? ledger.spent : 0,
    calls: { ...(Object.fromEntries(SERVICES.map((s) => [s, 0])) as Record<Service, number>), ...ledger?.calls },
  };
}

function overBudget(spent: number, limit: number): SarvamError {
  return new SarvamError(
    402,
    `Test budget reached: about ₹${spent.toFixed(2)} of ₹${limit} used. Raise SARVAM_BUDGET_INR or turn on SARVAM_MOCK.`,
  );
}

export function ensureBudget(estimateInr: number): Promise<void> {
  return serial(async () => {
    const { spent } = await load();
    const limit = budgetLimit();
    if (spent + estimateInr > limit) throw overBudget(spent, limit);
  });
}

export function reserve(service: Service, inr: number): Promise<void> {
  return serial(async () => {
    const ledger = await load();
    const limit = budgetLimit();
    if (ledger.spent + inr > limit) throw overBudget(ledger.spent, limit);
    ledger.spent += inr;
    ledger.calls[service] += 1;
    await writeJson("ledger", "spend.json", ledger);
  });
}

export function refund(service: Service, inr: number): Promise<void> {
  return serial(async () => {
    const ledger = await load();
    ledger.spent = Math.max(0, ledger.spent - inr);
    ledger.calls[service] = Math.max(0, ledger.calls[service] - 1);
    await writeJson("ledger", "spend.json", ledger);
  });
}

export function charge(service: Service, inr: number): Promise<void> {
  return serial(async () => {
    const ledger = await load();
    ledger.spent += inr;
    ledger.calls[service] += 1;
    await writeJson("ledger", "spend.json", ledger);
  });
}

export async function usageSummary(mocked: Service[], callReady: boolean): Promise<UsageSummary> {
  const ledger = await load();
  return {
    mocked,
    spentInr: Math.round(ledger.spent * 100) / 100,
    budgetInr: budgetLimit(),
    calls: ledger.calls,
    callReady,
  };
}

export function ttsCost(chars: number): number {
  return (chars / 1000) * PRICES_INR.ttsPer1kChars;
}

export function sttCost(seconds: number): number {
  return (Math.max(1, seconds) / 60) * PRICES_INR.sttPerMinute;
}

export function prismCost(inputTokens: number): number {
  return (inputTokens * PRICES_INR.prismInputPer1M) / 1_000_000;
}

export function translitCost(chars: number): number {
  return (chars / 1000) * PRICES_INR.translitPer1kChars;
}

export function callCost(minutes: number): number {
  return Math.ceil(minutes) * PRICES_INR.callPerMinute;
}

export function llmCost(promptTokens: number, completionTokens: number): number {
  return (promptTokens * PRICES_INR.llmInputPer1M + completionTokens * PRICES_INR.llmOutputPer1M) / 1_000_000;
}
