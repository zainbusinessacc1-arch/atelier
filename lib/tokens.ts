/**
 * Lightweight token estimator. This is a heuristic — production could hit
 * Anthropic's /v1/messages/count_tokens endpoint. For UI display (estimation
 * before send, running totals), this is accurate enough and adds no latency.
 *
 * Empirically: ~4 chars/token for mixed English + code. We bump that slightly
 * for pure code content which is denser.
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  const codeDense = /```|;|\{|\}/.test(text) ? 3.6 : 4.0;
  return Math.ceil(text.length / codeDense);
}

export function formatUSD(n: number): string {
  if (n < 0.001) return "<$0.001";
  if (n < 0.01) return `$${n.toFixed(4)}`;
  if (n < 1) return `$${n.toFixed(3)}`;
  return `$${n.toFixed(2)}`;
}

export function formatTokens(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(1)}k`;
  return `${(n / 1_000_000).toFixed(2)}M`;
}
