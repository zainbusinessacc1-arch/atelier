"use client";

import { useStore } from "@/lib/store";
import { formatTokens, formatUSD } from "@/lib/tokens";

export function TokenMeter() {
  const input = useStore((s) => s.sessionInputTokens);
  const output = useStore((s) => s.sessionOutputTokens);
  const cost = useStore((s) => s.sessionCostUSD);

  return (
    <div className="inline-flex items-center gap-2 text-[11px] text-fg-dim">
      <span>
        <span className="text-fg-muted">{formatTokens(input)}</span>
        <span className="mx-0.5">in</span>
      </span>
      <span>
        <span className="text-fg-muted">{formatTokens(output)}</span>
        <span className="mx-0.5">out</span>
      </span>
      <span className="text-fg-muted">{formatUSD(cost)}</span>
    </div>
  );
}
