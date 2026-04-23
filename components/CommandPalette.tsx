"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "./ui/Modal";
import { useStore } from "@/lib/store";
import { MODELS } from "@/lib/models";
import { PRESETS } from "@/lib/presets";
import {
  createConversation,
  deleteConversation,
  fetchConversations,
  patchConversation,
  saveSettings,
} from "@/lib/api";

interface Command {
  id: string;
  label: string;
  hint?: string;
  group: string;
  run: () => Promise<void> | void;
}

export function CommandPalette({
  onSelectConversation,
}: {
  onSelectConversation: (id: string) => void;
}) {
  const open = useStore((s) => s.commandOpen);
  const setStore = useStore((s) => s.set);
  const conversations = useStore((s) => s.conversations);
  const activeId = useStore((s) => s.activeConversationId);
  const autoRoute = useStore((s) => s.autoRoute);
  const canvasOpen = useStore((s) => s.canvasOpen);

  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const close = useCallback(
    () => setStore({ commandOpen: false }),
    [setStore],
  );

  const commands: Command[] = useMemo(() => {
    const list: Command[] = [
      {
        id: "new",
        label: "New conversation",
        hint: "⌘N",
        group: "Actions",
        run: async () => {
          const { conversation } = await createConversation({});
          const l = await fetchConversations();
          setStore({
            conversations: l.conversations,
            activeConversationId: conversation.id,
            messages: [],
          });
          onSelectConversation(conversation.id);
          close();
        },
      },
      {
        id: "toggle-canvas",
        label: canvasOpen ? "Hide canvas" : "Show canvas",
        hint: "⌘J",
        group: "Actions",
        run: () => {
          setStore({ canvasOpen: !canvasOpen });
          close();
        },
      },
      {
        id: "settings",
        label: "Open settings",
        hint: "⌘,",
        group: "Actions",
        run: () => {
          setStore({ settingsOpen: true, commandOpen: false });
        },
      },
      {
        id: "toggle-autoroute",
        label: autoRoute ? "Disable auto-route" : "Enable auto-route",
        group: "Actions",
        run: async () => {
          const next = !autoRoute;
          await saveSettings({ autoRoute: next });
          setStore({ autoRoute: next });
          close();
        },
      },
      {
        id: "delete-active",
        label: "Delete current conversation",
        group: "Actions",
        run: async () => {
          if (!activeId) return;
          if (!confirm("Delete this conversation?")) return;
          await deleteConversation(activeId);
          const l = await fetchConversations();
          const next = l.conversations[0]?.id ?? null;
          setStore({
            conversations: l.conversations,
            activeConversationId: next,
            messages: [],
          });
          if (next) onSelectConversation(next);
          close();
        },
      },
    ];

    for (const m of MODELS) {
      list.push({
        id: `model-${m.id}`,
        label: `Switch to ${m.label}`,
        group: "Model",
        run: async () => {
          if (activeId) {
            await patchConversation(activeId, { modelId: m.id });
            const l = await fetchConversations();
            setStore({ conversations: l.conversations });
          }
          close();
        },
      });
    }

    for (const p of PRESETS) {
      list.push({
        id: `preset-${p.id}`,
        label: `Use preset: ${p.label}`,
        hint: p.description,
        group: "Preset",
        run: async () => {
          if (activeId) {
            await patchConversation(activeId, {
              presetId: p.id,
              systemPrompt: p.systemPrompt,
            });
            const l = await fetchConversations();
            setStore({ conversations: l.conversations });
          }
          close();
        },
      });
    }

    for (const c of conversations) {
      list.push({
        id: `conv-${c.id}`,
        label: `Open: ${c.title}`,
        group: "Conversations",
        run: () => {
          setStore({ activeConversationId: c.id });
          onSelectConversation(c.id);
          close();
        },
      });
    }

    return list;
  }, [conversations, activeId, autoRoute, canvasOpen, onSelectConversation, setStore, close]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands
      .map((c) => ({ c, score: score(c.label.toLowerCase(), q) }))
      .filter((x) => x.score >= 0)
      .sort((a, b) => a.score - b.score)
      .map((x) => x.c);
  }, [commands, query]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const cmd = filtered[cursor];
      if (cmd) cmd.run();
    }
  };

  if (!open) return null;

  const groups = groupBy(filtered, (c) => c.group);

  return (
    <Modal open={open} onClose={close} width="lg">
      <div className="-m-5 overflow-hidden">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a command or search…"
          className="block w-full border-b border-border-soft bg-transparent px-5 py-4 text-[14px] text-fg placeholder:text-fg-dim focus:outline-none"
        />
        <div className="max-h-[60vh] overflow-y-auto py-1">
          {filtered.length === 0 && (
            <div className="px-5 py-6 text-center text-[13px] text-fg-dim">
              No matches.
            </div>
          )}
          {Object.entries(groups).map(([group, items]) => (
            <div key={group}>
              <div className="px-4 pt-2 text-[10px] uppercase tracking-[0.16em] text-fg-dim">
                {group}
              </div>
              {items.map((c) => {
                const idx = filtered.indexOf(c);
                const active = idx === cursor;
                return (
                  <button
                    key={c.id}
                    onMouseEnter={() => setCursor(idx)}
                    onClick={() => c.run()}
                    className={`flex w-full items-center justify-between px-4 py-2 text-left text-[13px] ${
                      active ? "bg-bg-raised text-fg" : "text-fg-muted hover:bg-bg-hover"
                    }`}
                  >
                    <span className="truncate">{c.label}</span>
                    {c.hint && (
                      <span className="ml-3 text-[11px] text-fg-dim">{c.hint}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

function groupBy<T>(list: T[], key: (x: T) => string): Record<string, T[]> {
  const out: Record<string, T[]> = {};
  for (const item of list) {
    const g = key(item);
    (out[g] ??= []).push(item);
  }
  return out;
}

/** Return a small "score" where 0 = best. -1 = no match. */
function score(hay: string, needle: string): number {
  if (!needle) return 0;
  const idx = hay.indexOf(needle);
  if (idx !== -1) return idx;
  // fuzzy
  let h = 0;
  let n = 0;
  let s = 0;
  while (h < hay.length && n < needle.length) {
    if (hay[h] === needle[n]) {
      n++;
      s += h - (n - 1); // gaps penalize
    }
    h++;
  }
  return n === needle.length ? 10 + s : -1;
}
