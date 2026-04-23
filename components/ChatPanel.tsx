"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { MessageBubble } from "./MessageBubble";
import { Composer } from "./Composer";
import { ModelControls } from "./ModelControls";
import { TokenMeter } from "./TokenMeter";
import { PanelLeft, PanelRight } from "lucide-react";
import { fetchAttachments, fetchConversation } from "@/lib/api";

interface Props {
  onSendToCanvas: (content: string) => void;
  onAttachmentsChange: () => void;
}

export function ChatPanel({ onSendToCanvas, onAttachmentsChange }: Props) {
  const activeId = useStore((s) => s.activeConversationId);
  const messages = useStore((s) => s.messages);
  const conversations = useStore((s) => s.conversations);
  const canvasOpen = useStore((s) => s.canvasOpen);
  const setStore = useStore((s) => s.set);

  const active = conversations.find((c) => c.id === activeId);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Autoscroll to bottom when a new delta arrives.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  const reloadConversation = async () => {
    if (!activeId) return;
    const { conversation } = await fetchConversation(activeId);
    const list = useStore.getState().conversations.map((c) =>
      c.id === conversation.id ? conversation : c,
    );
    setStore({ conversations: list });
  };

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-bg">
      <header className="flex items-center justify-between border-b border-border-soft bg-bg-soft px-4 py-2">
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium text-fg">
            {active?.title ?? "Atelier"}
          </div>
          <div className="text-[11px] text-fg-dim">
            Local-first · Claude-powered
          </div>
        </div>
        <div className="flex items-center gap-3">
          <TokenMeter />
          <button
            onClick={() => setStore({ canvasOpen: !canvasOpen })}
            className="rounded-md p-1.5 text-fg-muted hover:bg-bg-hover hover:text-fg"
            title={canvasOpen ? "Hide canvas (⌘J)" : "Show canvas (⌘J)"}
          >
            {canvasOpen ? (
              <PanelRight className="h-4 w-4" />
            ) : (
              <PanelLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {activeId && (
        <ModelControls
          conversationModelId={active?.model_id ?? null}
          conversationPresetId={active?.preset_id ?? null}
          onConversationPatched={reloadConversation}
        />
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {!activeId && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <div className="text-[14px] text-fg-muted">
              Create a conversation to get started.
            </div>
            <div className="text-[11px] text-fg-dim">
              ⌘K for commands · ⌘N new · ⌘, settings
            </div>
          </div>
        )}
        {activeId && messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <div className="text-[20px] font-semibold text-fg">
              What are we making?
            </div>
            <div className="text-[13px] text-fg-muted">
              Ask, draft, or drop a file. Everything stays on this machine.
            </div>
          </div>
        )}
        <div className="mx-auto max-w-3xl divide-y divide-border-soft">
          {messages.map((m) => (
            <MessageBubble
              key={m.id}
              message={m}
              onSendToCanvas={onSendToCanvas}
            />
          ))}
        </div>
      </div>

      <Composer
        onUploaded={async () => {
          if (activeId) await fetchAttachments(activeId);
          onAttachmentsChange();
        }}
      />
    </section>
  );
}
