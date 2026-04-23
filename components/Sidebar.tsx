"use client";

import clsx from "clsx";
import { Plus, Settings, Trash2, MessageSquare, Command } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  createConversation,
  deleteConversation,
  fetchConversations,
} from "@/lib/api";

export function Sidebar({ onSelect }: { onSelect: (id: string) => void }) {
  const conversations = useStore((s) => s.conversations);
  const activeId = useStore((s) => s.activeConversationId);
  const setStore = useStore((s) => s.set);

  const onNew = async () => {
    const { conversation } = await createConversation({});
    const list = await fetchConversations();
    setStore({
      conversations: list.conversations,
      activeConversationId: conversation.id,
      messages: [],
      sessionInputTokens: 0,
      sessionOutputTokens: 0,
      sessionCostUSD: 0,
    });
    onSelect(conversation.id);
  };

  const onDelete = async (id: string) => {
    await deleteConversation(id);
    const list = await fetchConversations();
    const next = list.conversations[0]?.id ?? null;
    setStore({
      conversations: list.conversations,
      activeConversationId: activeId === id ? next : activeId,
      messages: activeId === id ? [] : useStore.getState().messages,
    });
    if (activeId === id && next) onSelect(next);
  };

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border-soft bg-bg-soft">
      <div className="flex items-center gap-2 border-b border-border-soft px-4 py-3">
        <div className="flex h-6 w-6 items-center justify-center rounded bg-accent-soft text-accent-ring">
          <span className="font-serif text-[14px] leading-none">a</span>
        </div>
        <div className="flex-1">
          <div className="text-[13px] font-semibold leading-tight">Atelier</div>
          <div className="text-[10px] uppercase tracking-[0.16em] text-fg-dim">
            creative · local
          </div>
        </div>
      </div>

      <div className="px-3 py-2">
        <button
          onClick={onNew}
          className="flex w-full items-center justify-between rounded-md border border-border bg-bg-panel px-3 py-2 text-[13px] text-fg hover:bg-bg-hover"
        >
          <span className="inline-flex items-center gap-2">
            <Plus className="h-3.5 w-3.5" /> New conversation
          </span>
          <span className="text-[10px] text-fg-dim">⌘N</span>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-1.5 pb-2">
        <div className="px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-fg-dim">
          Conversations
        </div>
        {conversations.length === 0 && (
          <div className="px-3 py-2 text-[12px] text-fg-dim">
            No conversations yet.
          </div>
        )}
        <ul className="space-y-0.5">
          {conversations.map((c) => (
            <li key={c.id}>
              <div
                className={clsx(
                  "group flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px]",
                  activeId === c.id
                    ? "bg-bg-raised text-fg"
                    : "text-fg-muted hover:bg-bg-hover hover:text-fg",
                )}
              >
                <button
                  onClick={() => {
                    setStore({ activeConversationId: c.id });
                    onSelect(c.id);
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{c.title}</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm("Delete this conversation?")) onDelete(c.id);
                  }}
                  className="invisible rounded p-0.5 text-fg-dim hover:bg-bg-hover hover:text-red-400 group-hover:visible"
                  aria-label="Delete"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-border-soft px-2 py-2">
        <button
          onClick={() => setStore({ commandOpen: true })}
          className="mb-1 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[12px] text-fg-muted hover:bg-bg-hover hover:text-fg"
        >
          <span className="inline-flex items-center gap-2">
            <Command className="h-3.5 w-3.5" /> Command palette
          </span>
          <span className="text-[10px] text-fg-dim">⌘K</span>
        </button>
        <button
          onClick={() => setStore({ settingsOpen: true })}
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12px] text-fg-muted hover:bg-bg-hover hover:text-fg"
        >
          <Settings className="h-3.5 w-3.5" /> Settings
        </button>
      </div>
    </aside>
  );
}
