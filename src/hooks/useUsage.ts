"use client";

import { useEffect, useState } from "react";
import { fetchUsage } from "@/lib/client";
import type { UsageSummary } from "@/lib/types";

export function useUsage(pollMs = 0): UsageSummary | null {
  const [usage, setUsage] = useState<UsageSummary | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchUsage()
        .then((u) => alive && setUsage(u))
        .catch(() => undefined);
    load();
    const timer = pollMs > 0 ? setInterval(load, pollMs) : null;
    window.addEventListener("focus", load);
    return () => {
      alive = false;
      if (timer) clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [pollMs]);

  return usage;
}
