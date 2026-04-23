import { getSetting } from "./db";

/**
 * Quatarly client. OpenAI-compatible chat completions API.
 * Endpoint: https://api.quatarly.cloud/v1/chat/completions
 */
export const QUATARLY_BASE_URL =
  process.env.QUATARLY_BASE_URL ?? "https://api.quatarly.cloud";

export type ChatRole = "system" | "user" | "assistant";

export interface ChatTurn {
  role: ChatRole;
  content: string;
}

export interface SendMessageOptions {
  /** Convenience: a single user message (appended after `messages`). */
  message?: string;
  /** Optional system prompt (rendered as the first `system` turn). */
  systemPrompt?: string | null;
  /** Multi-turn history. Must be strictly alternating user/assistant. */
  messages?: ChatTurn[];
  /** Quatarly model id, e.g. "claude-3-sonnet". */
  model: string;
  temperature?: number;
  maxTokens?: number;
  /** Explicit API key override — otherwise resolved from settings/env. */
  apiKey?: string | null;
  /** AbortSignal for cancellation support. */
  signal?: AbortSignal;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

export interface StreamCallbacks {
  onDelta?: (text: string) => void;
  onUsage?: (usage: Usage) => void;
}

export interface NonStreamResult {
  text: string;
  usage: Usage;
}

/**
 * Resolve the Quatarly API key from (in order):
 *   1. explicit `apiKey` argument
 *   2. `api_key` row in the local settings table (user-entered, stored locally)
 *   3. `QUATARLY_API_KEY` env var
 */
export function resolveApiKey(explicit?: string | null): string | null {
  if (explicit && explicit.trim()) return explicit.trim();
  const stored = getSetting<string>("api_key");
  if (stored && stored.trim()) return stored.trim();
  const env = process.env.QUATARLY_API_KEY;
  if (env && env.trim()) return env.trim();
  return null;
}

function buildMessages(opts: SendMessageOptions): ChatTurn[] {
  const out: ChatTurn[] = [];
  if (opts.systemPrompt && opts.systemPrompt.trim()) {
    out.push({ role: "system", content: opts.systemPrompt });
  }
  if (opts.messages?.length) out.push(...opts.messages);
  if (opts.message) out.push({ role: "user", content: opts.message });
  return out;
}

function requireApiKey(explicit?: string | null): string {
  const key = resolveApiKey(explicit);
  if (!key) {
    throw new Error(
      "No Quatarly API key configured. Open Settings in the app and paste your key.",
    );
  }
  return key;
}

function headers(apiKey: string) {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  } as const;
}

/** Non-streaming one-shot. Returns the full text + usage. */
export async function sendMessage(
  opts: SendMessageOptions,
): Promise<NonStreamResult> {
  const apiKey = requireApiKey(opts.apiKey);
  const messages = buildMessages(opts);

  const res = await fetch(`${QUATARLY_BASE_URL}/v1/chat/completions`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({
      model: opts.model,
      messages,
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 1024,
      stream: false,
    }),
    signal: opts.signal,
  });

  if (!res.ok) {
    const detail = await safeErrorBody(res);
    throw new Error(
      `Quatarly ${res.status}${detail ? `: ${detail}` : ""}`,
    );
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  const usage: Usage = {
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
  };
  return { text, usage };
}

/**
 * Streaming variant. Emits text deltas via `cb.onDelta` as OpenAI-style SSE
 * chunks arrive (`data: { choices: [{ delta: { content: "…" } }] }`).
 * Resolves with final full text + usage once `data: [DONE]` is received.
 */
export async function streamMessage(
  opts: SendMessageOptions,
  cb: StreamCallbacks = {},
): Promise<NonStreamResult> {
  const apiKey = requireApiKey(opts.apiKey);
  const messages = buildMessages(opts);

  const res = await fetch(`${QUATARLY_BASE_URL}/v1/chat/completions`, {
    method: "POST",
    headers: {
      ...headers(apiKey),
      Accept: "text/event-stream",
    },
    body: JSON.stringify({
      model: opts.model,
      messages,
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 1024,
      stream: true,
    }),
    signal: opts.signal,
  });

  if (!res.ok || !res.body) {
    const detail = await safeErrorBody(res);
    throw new Error(
      `Quatarly ${res.status}${detail ? `: ${detail}` : ""}`,
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";
  let usage: Usage = { inputTokens: 0, outputTokens: 0 };

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIdx = buffer.indexOf("\n\n");
    while (sepIdx !== -1) {
      const raw = buffer.slice(0, sepIdx);
      buffer = buffer.slice(sepIdx + 2);
      sepIdx = buffer.indexOf("\n\n");

      const line = raw.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;
      const payload = line.slice(6).trim();
      if (!payload) continue;
      if (payload === "[DONE]") {
        continue;
      }
      try {
        const chunk = JSON.parse(payload) as {
          choices?: {
            delta?: { content?: string };
            message?: { content?: string };
            finish_reason?: string | null;
          }[];
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };
        // Some providers send final usage on the last chunk.
        if (chunk.usage) {
          usage = {
            inputTokens: chunk.usage.prompt_tokens ?? usage.inputTokens,
            outputTokens: chunk.usage.completion_tokens ?? usage.outputTokens,
          };
        }
        const delta =
          chunk.choices?.[0]?.delta?.content ??
          chunk.choices?.[0]?.message?.content ??
          "";
        if (delta) {
          fullText += delta;
          cb.onDelta?.(delta);
        }
      } catch {
        // Ignore malformed chunks.
      }
    }
  }

  // If usage wasn't in the stream, estimate from characters (cheap + lossy).
  if (!usage.outputTokens) {
    usage = {
      inputTokens: usage.inputTokens,
      outputTokens: Math.max(1, Math.ceil(fullText.length / 4)),
    };
  }
  cb.onUsage?.(usage);

  return { text: fullText, usage };
}

async function safeErrorBody(res: Response): Promise<string | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    try {
      const parsed = JSON.parse(text) as {
        error?: { message?: string } | string;
      };
      if (typeof parsed.error === "string") return parsed.error;
      if (parsed.error?.message) return parsed.error.message;
    } catch {
      /* plaintext */
    }
    return text.slice(0, 280);
  } catch {
    return null;
  }
}
