"use client";

import clsx from "clsx";
import { Sparkles, User } from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import type { UIMessage } from "@/lib/store";
import { MODELS } from "@/lib/models";
import { formatTokens } from "@/lib/tokens";

export function MessageBubble({
  message,
  onSendToCanvas,
}: {
  message: UIMessage;
  onSendToCanvas?: (content: string) => void;
}) {
  const isUser = message.role === "user";
  const modelLabel = MODELS.find((m) => m.id === message.model_id)?.label;

  return (
    <div className="flex gap-3 px-4 py-5 animate-fadeIn">
      <div
        className={clsx(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border",
          isUser
            ? "border-border bg-bg-raised text-fg-muted"
            : "border-accent/40 bg-accent-soft text-accent-ring",
        )}
      >
        {isUser ? <User className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2 text-[11px] text-fg-dim">
          <span className="text-fg-muted">{isUser ? "You" : "Claude"}</span>
          {!isUser && modelLabel && (
            <span className="rounded bg-bg-raised px-1.5 py-0.5 text-fg-dim">
              {modelLabel}
            </span>
          )}
          {message.streaming && (
            <span className="flex items-center gap-1 text-accent-ring">
              <span className="dot animate-pulseDot bg-accent-ring" /> streaming
            </span>
          )}
          {!message.streaming && message.outputTokens > 0 && (
            <span className="text-fg-dim">
              {formatTokens(message.inputTokens)} in · {formatTokens(message.outputTokens)} out
            </span>
          )}
        </div>

        <div
          className={clsx(
            "min-w-0 text-[14px] text-fg",
            message.streaming && "streaming-caret",
          )}
        >
          {isUser ? (
            <pre className="whitespace-pre-wrap font-sans">{message.content}</pre>
          ) : message.content ? (
            <MarkdownRenderer content={message.content} />
          ) : (
            <span className="text-fg-dim italic">thinking…</span>
          )}
        </div>

        {!isUser && !message.streaming && message.content && onSendToCanvas && (
          <div className="mt-2">
            <button
              onClick={() => onSendToCanvas(message.content)}
              className="text-[11px] text-fg-muted underline-offset-4 hover:text-accent-ring hover:underline"
            >
              Send to canvas →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
