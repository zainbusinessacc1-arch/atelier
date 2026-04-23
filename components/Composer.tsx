"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Paperclip, Square, Zap } from "lucide-react";
import clsx from "clsx";
import { useStore } from "@/lib/store";
import { useChat } from "@/lib/hooks/useChat";
import { uploadFile } from "@/lib/api";

export function Composer({ onUploaded }: { onUploaded?: () => void }) {
  const activeId = useStore((s) => s.activeConversationId);
  const streaming = useStore((s) => s.streaming);
  const autoRoute = useStore((s) => s.autoRoute);
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const { send } = useChat();

  // Auto-resize.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 260) + "px";
  }, [text]);

  const onSubmit = useCallback(async () => {
    const content = text.trim();
    if (!content || !activeId || streaming) return;
    setText("");
    await send(content);
  }, [text, activeId, streaming, send]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSubmit();
    }
  };

  const onPickFiles = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept =
      ".txt,.md,.json,.csv,.tsv,.log,.pdf,.js,.ts,.tsx,.jsx,.py,.go,.rs,.rb,.java,.kt,.cpp,.c,.h,.sh,.yml,.yaml,.toml,.ini,.html,.css,text/*,application/pdf,application/json";
    input.onchange = async () => {
      if (!input.files?.length || !activeId) return;
      setUploading(true);
      try {
        for (const f of Array.from(input.files)) {
          try {
            await uploadFile(activeId, f);
          } catch (e) {
            console.error(e);
          }
        }
        onUploaded?.();
      } finally {
        setUploading(false);
      }
    };
    input.click();
  };

  return (
    <div className="border-t border-border-soft bg-bg-soft px-4 py-3">
      <div
        className={clsx(
          "group relative rounded-xl border border-border bg-bg-panel focus-within:border-accent/50 focus-within:shadow-glow transition-all",
          (!activeId || streaming) && "opacity-90",
        )}
      >
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder={
            !activeId
              ? "Start a new conversation…"
              : autoRoute
                ? "Ask anything — model routed automatically"
                : "Ask anything — Enter to send, Shift+Enter for newline"
          }
          className="block w-full resize-none bg-transparent px-4 pt-3 pb-10 text-[14px] text-fg placeholder:text-fg-dim focus:outline-none"
        />
        <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              onClick={onPickFiles}
              disabled={!activeId || uploading}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12px] text-fg-muted hover:bg-bg-hover hover:text-fg disabled:opacity-40"
              title="Attach files"
            >
              <Paperclip className="h-3.5 w-3.5" />
              {uploading ? "Uploading…" : "Attach"}
            </button>
            {autoRoute && (
              <span className="inline-flex h-7 items-center gap-1 rounded-md bg-accent-soft/60 px-2 text-[11px] text-accent-ring">
                <Zap className="h-3 w-3" /> Auto-route
              </span>
            )}
          </div>

          <button
            onClick={onSubmit}
            disabled={!text.trim() || !activeId || streaming}
            className={clsx(
              "inline-flex h-7 w-7 items-center justify-center rounded-md transition-all",
              streaming
                ? "bg-bg-raised text-fg-muted"
                : "bg-accent text-white hover:bg-accent/90 disabled:opacity-40",
            )}
            title={streaming ? "Streaming…" : "Send (Enter)"}
          >
            {streaming ? (
              <Square className="h-3.5 w-3.5" fill="currentColor" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
