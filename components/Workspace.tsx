"use client";

import { useCallback, useEffect, useRef } from "react";
import { Sidebar } from "./Sidebar";
import { ChatPanel } from "./ChatPanel";
import { CanvasPanel, type CanvasHandle } from "./CanvasPanel";
import { SettingsModal } from "./SettingsModal";
import { CommandPalette } from "./CommandPalette";
import { useStore } from "@/lib/store";
import { useHotkey } from "@/lib/hooks/useHotkeys";
import {
  createConversation,
  fetchConversation,
  fetchConversations,
  fetchSettings,
} from "@/lib/api";
import type { UIMessage } from "@/lib/store";

export function Workspace() {
  const activeId = useStore((s) => s.activeConversationId);
  const hasApiKey = useStore((s) => s.hasApiKey);
  const canvasOpen = useStore((s) => s.canvasOpen);
  const setStore = useStore((s) => s.set);
  const canvasRef = useRef<CanvasHandle | null>(null);

  const refreshConversations = useCallback(async () => {
    const { conversations } = await fetchConversations();
    setStore({ conversations });
    return conversations;
  }, [setStore]);

  // Initial boot.
  useEffect(() => {
    (async () => {
      const [settings, { conversations }] = await Promise.all([
        fetchSettings(),
        fetchConversations(),
      ]);
      setStore({
        hasApiKey: settings.hasApiKey,
        defaultModelId: settings.defaultModelId ?? undefined,
        defaultPresetId: settings.defaultPresetId ?? "default",
        temperature: settings.temperature,
        maxTokens: settings.maxTokens,
        autoRoute: settings.autoRoute,
        conversations,
      });

      // Open settings on first run if no API key.
      if (!settings.hasApiKey) {
        setStore({ settingsOpen: true });
      }

      if (conversations.length) {
        await loadConversation(conversations[0].id);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadConversation = useCallback(
    async (id: string) => {
      const { conversation, messages } = await fetchConversation(id);
      const uiMessages: UIMessage[] = messages.map((m) => ({
        ...m,
        inputTokens: m.input_tokens,
        outputTokens: m.output_tokens,
      }));
      setStore({
        activeConversationId: conversation.id,
        messages: uiMessages,
        sessionInputTokens: uiMessages.reduce(
          (s, m) => s + (m.inputTokens ?? 0),
          0,
        ),
        sessionOutputTokens: uiMessages.reduce(
          (s, m) => s + (m.outputTokens ?? 0),
          0,
        ),
        sessionCostUSD: 0,
      });
    },
    [setStore],
  );

  // Hotkeys.
  useHotkey(
    "mod+k",
    (e) => {
      e.preventDefault();
      setStore({ commandOpen: true });
    },
    [setStore],
  );
  useHotkey(
    "mod+,",
    (e) => {
      e.preventDefault();
      setStore({ settingsOpen: true });
    },
    [setStore],
  );
  useHotkey(
    "mod+n",
    async (e) => {
      e.preventDefault();
      const { conversation } = await createConversation({});
      await refreshConversations();
      await loadConversation(conversation.id);
    },
    [refreshConversations, loadConversation],
  );
  useHotkey(
    "mod+j",
    (e) => {
      e.preventDefault();
      setStore({ canvasOpen: !useStore.getState().canvasOpen });
    },
    [setStore],
  );
  useHotkey(
    "esc",
    () => {
      const s = useStore.getState();
      if (s.commandOpen) s.set({ commandOpen: false });
      else if (s.settingsOpen) s.set({ settingsOpen: false });
    },
    [],
  );

  const onSendToCanvas = useCallback(
    async (content: string) => {
      if (!canvasOpen) setStore({ canvasOpen: true });
      await canvasRef.current?.sendFromChat(content);
    },
    [canvasOpen, setStore],
  );

  return (
    <div className="app-shell flex h-screen w-screen overflow-hidden">
      <Sidebar onSelect={loadConversation} />
      <main className="flex min-w-0 flex-1">
        <ChatPanel
          onSendToCanvas={onSendToCanvas}
          onAttachmentsChange={() => {
            /* Attachments are consumed by the chat route directly. */
          }}
        />
        {canvasOpen && activeId && <CanvasPanel innerRef={canvasRef} />}
      </main>

      <SettingsModal />
      <CommandPalette onSelectConversation={loadConversation} />

      {!hasApiKey && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full border border-accent/50 bg-bg-panel px-4 py-1.5 text-[12px] text-accent-ring shadow-glow">
          Add your Quatarly API key in Settings to start chatting.
        </div>
      )}
    </div>
  );
}
