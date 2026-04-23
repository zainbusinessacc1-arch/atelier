/**
 * Server-Sent Event framing helpers for the /api/chat route.
 *
 * The client consumes these with a simple fetch + ReadableStream reader;
 * see useChat.ts.
 */

export type ServerEvent =
  | { type: "meta"; conversationId: string; messageId: string; modelId: string }
  | { type: "delta"; text: string }
  | { type: "usage"; input: number; output: number; costUSD: number }
  | { type: "done" }
  | { type: "error"; error: string };

export function sseEncode(ev: ServerEvent): string {
  return `data: ${JSON.stringify(ev)}\n\n`;
}

export function sseHeaders() {
  return {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  } as const;
}
