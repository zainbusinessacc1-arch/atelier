import { NextResponse } from "next/server";
import { getClient } from "@/lib/anthropic";
import {
  appendMessage,
  getConversation,
  listAttachments,
  listMessages,
  updateConversation,
  updateMessageTokens,
} from "@/lib/repo";
import { db, getSetting } from "@/lib/db";
import { DEFAULT_MODEL_ID, MODELS, estimateCostUSD } from "@/lib/models";
import { routeModel } from "@/lib/router";
import { sseEncode, sseHeaders, type ServerEvent } from "@/lib/streaming";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatPayload {
  conversationId: string;
  content: string;
  /** If set, overrides the conversation-level model. */
  modelId?: string;
  temperature?: number;
  maxTokens?: number;
  /** If true, the model router selects the tier automatically. */
  autoRoute?: boolean;
}

const MAX_HISTORY_CHARS = 120_000;

function clampHistory<T extends { content: string }>(messages: T[]): T[] {
  let budget = MAX_HISTORY_CHARS;
  const kept: T[] = [];
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.content.length > budget) break;
    budget -= m.content.length;
    kept.unshift(m);
  }
  return kept.length ? kept : messages.slice(-1);
}

export async function POST(req: Request) {
  const body = (await req.json()) as ChatPayload;

  const conv = getConversation(body.conversationId);
  if (!conv) {
    return NextResponse.json(
      { error: "conversation not found" },
      { status: 404 },
    );
  }

  // Persist the user's message first so it survives disconnects.
  const userMsg = appendMessage({
    conversationId: conv.id,
    role: "user",
    content: body.content,
  });

  // Auto-generate a title from the first user message, if still default.
  if (conv.title === "New conversation") {
    const title =
      body.content
        .split("\n")[0]
        .replace(/^#+\s*/, "")
        .slice(0, 60)
        .trim() || "New conversation";
    updateConversation(conv.id, { title });
  }

  // Build the model messages history.
  const history = clampHistory(listMessages(conv.id)).map((m) => ({
    role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: m.content,
  }));

  // Attachments: prepend as a synthetic "context" user turn, so they're
  // always available without blowing past history each time.
  const attachments = listAttachments(conv.id);
  if (attachments.length) {
    const attText = attachments
      .map(
        (a) =>
          `--- file: ${a.name} (${a.mime ?? "text"}, ${a.size ?? a.content.length} bytes) ---\n${a.content}`,
      )
      .join("\n\n");
    history.unshift({
      role: "user",
      content: `# Attached files (context)\n\n${attText}`,
    });
  }

  // Resolve settings.
  const temperature =
    body.temperature ?? getSetting<number>("temperature") ?? 0.7;
  const maxTokens =
    body.maxTokens ?? getSetting<number>("max_tokens") ?? 4096;
  const autoRoute = body.autoRoute ?? getSetting<boolean>("auto_route") ?? false;

  let modelId =
    body.modelId ??
    conv.model_id ??
    getSetting<string>("default_model_id") ??
    DEFAULT_MODEL_ID;
  let routeReason: string | null = null;
  if (autoRoute) {
    const routed = routeModel({
      prompt: body.content,
      attachmentsTotalChars: attachments.reduce(
        (s, a) => s + a.content.length,
        0,
      ),
    });
    modelId = routed.modelId;
    routeReason = routed.reason;
  }
  const model = MODELS.find((m) => m.id === modelId) ?? MODELS[1];
  const clampedMaxTokens = Math.min(maxTokens, model.maxOutput);

  // Open the stream.
  let client;
  try {
    client = getClient();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No API key" },
      { status: 400 },
    );
  }

  // Persist the assistant placeholder up-front so we have an ID to stream into.
  const assistantMsg = appendMessage({
    conversationId: conv.id,
    role: "assistant",
    content: "",
    modelId: model.id,
  });

  const encoder = new TextEncoder();
  let fullText = "";
  let inputTokens = 0;
  let outputTokens = 0;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (ev: ServerEvent) =>
        controller.enqueue(encoder.encode(sseEncode(ev)));

      send({
        type: "meta",
        conversationId: conv.id,
        messageId: assistantMsg.id,
        modelId: model.id,
      });
      if (routeReason) {
        send({ type: "delta", text: "" }); // ensure flush
      }

      try {
        const anthropicStream = client.messages.stream({
          model: model.id,
          system: conv.system_prompt ?? undefined,
          max_tokens: clampedMaxTokens,
          temperature,
          messages: history,
        });

        anthropicStream.on("text", (t: string) => {
          fullText += t;
          send({ type: "delta", text: t });
        });

        const finalMsg = await anthropicStream.finalMessage();
        inputTokens = finalMsg.usage.input_tokens;
        outputTokens = finalMsg.usage.output_tokens;

        // Persist final content + tokens.
        appendMessageFinal(assistantMsg.id, fullText, inputTokens, outputTokens);

        send({
          type: "usage",
          input: inputTokens,
          output: outputTokens,
          costUSD: estimateCostUSD(model.id, inputTokens, outputTokens),
        });
        send({ type: "done" });
      } catch (err) {
        const message = err instanceof Error ? err.message : "unknown error";
        // If we captured partial text, persist it.
        if (fullText) {
          appendMessageFinal(assistantMsg.id, fullText, 0, 0);
        }
        send({ type: "error", error: message });
      } finally {
        controller.close();
      }

      // Silence unused var lint.
      void userMsg;
    },
    cancel() {
      // Persist partial on cancel.
      if (fullText) {
        appendMessageFinal(assistantMsg.id, fullText, inputTokens, outputTokens);
      }
    },
  });

  return new Response(stream, { headers: sseHeaders() });
}

function appendMessageFinal(
  id: string,
  content: string,
  inputTokens: number,
  outputTokens: number,
) {
  db()
    .prepare("UPDATE messages SET content = ? WHERE id = ?")
    .run(content, id);
  updateMessageTokens(id, inputTokens, outputTokens);
}
