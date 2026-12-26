"use client";

import { useUsage } from "@/hooks/useUsage";
import type { Service } from "@/lib/types";

export const SERVICE_LABELS: Record<Service, string> = {
  parse: "page reading",
  script: "script",
  tts: "voices",
  stt: "listening",
  chat: "character replies",
  score: "recall scoring",
  translit: "Roman letters",
  call: "phone calls",
};

export function UsageMeter() {
  const usage = useUsage(8000);
  if (!usage) return null;
  const all = usage.mocked.length === Object.keys(SERVICE_LABELS).length;
  return (
    <footer className="meter">
      <span className={`mode-badge${usage.mocked.length ? " is-test" : ""}`}>
        {usage.mocked.length === 0
          ? "Live Sarvam calls"
          : all
            ? "Free test mode: no Sarvam calls"
            : `Free test mode: ${usage.mocked.map((m) => SERVICE_LABELS[m]).join(", ")}`}
      </span>
      <span>
        About ₹{usage.spentInr.toFixed(2)} of ₹{usage.budgetInr} test budget used
      </span>
    </footer>
  );
}
