"use client";

import { useCallback } from "react";
import { nanoid } from "nanoid";
import { useStore, type UIMessage } from "../store";
import type { ServerEvent } from "../streaming";

/**
 * Streaming chat hook. Sends a user message to /api/chat and appends the
 * assistant's streaming reply into the store.
 *
 * The assistant placeholder is identified by a temporary client-side ID for
 * the duration of the stream; the server's permanent ID is stored as
 * `_finalId` and swapped in on `done`. Patches target the streaming message
 * by its current ID (always the temp until done).
 */
export function useChat() {
  const send = useCallback(
    async (content: string, overrides?: { modelId?: string; autoRoute?: boolean }) => {
      const s = useStore.getState();
      const convId = s.activeConversationId;
      if (!convId) throw new Error("no active conversation");

      const tempUserId = `temp-${nanoid(6)}`;
      const tempAssistantId = `temp-${nanoid(6)}`;

      const userMsg: UIMessage = {
        id: tempUserId,
        conversation_id: convId,
        role: "user",
        content,
        model_id: null,
        inputTokens: 0,
        outputTokens: 0,
        created_at: Date.now(),
      };
      const assistantPlaceholder: UIMessage = {
        id: tempAssistantId,
        conversation_id: convId,
        role: "assistant",
        content: "",
        model_id: overrides?.modelId ?? null,
        inputTokens: 0,
        outputTokens: 0,
        created_at: Date.now() + 1,
        streaming: true,
      };
      useStore.setState({
        messages: [...s.messages, userMsg, assistantPlaceholder],
        streaming: true,
      });

      let finalAssistantId = tempAssistantId;

      const patchStreaming = (fn: (m: UIMessage) => UIMessage) => {
        useStore.setState((st) => ({
          messages: st.messages.map((m) =>
            m.id === tempAssistantId ? fn(m) : m,
          ),
        }));
      };

      let res: Response;
      try {
        res = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            conversationId: convId,
            content,
            modelId: overrides?.modelId,
            autoRoute: overrides?.autoRoute ?? s.autoRoute,
            temperature: s.temperature,
            maxTokens: s.maxTokens,
          }),
        });
      } catch (err) {
        patchStreaming((m) => ({
          ...m,
          content: `> **Error:** ${err instanceof Error ? err.message : "network error"}`,
          streaming: false,
        }));
        useStore.setState({ streaming: false });
        return;
      }

      if (!res.ok || !res.body) {
        let msg = "chat request failed";
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        patchStreaming((m) => ({
          ...m,
          content: `> **Error:** ${msg}`,
          streaming: false,
        }));
        useStore.setState({ streaming: false });
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const handle = (ev: ServerEvent) => {
        if (ev.type === "meta") {
          finalAssistantId = ev.messageId;
          patchStreaming((m) => ({ ...m, model_id: ev.modelId }));
        } else if (ev.type === "delta") {
          patchStreaming((m) => ({ ...m, content: m.content + ev.text }));
        } else if (ev.type === "usage") {
          useStore.getState().addTokens(ev.input, ev.output, ev.costUSD);
          patchStreaming((m) => ({
            ...m,
            inputTokens: ev.input,
            outputTokens: ev.output,
          }));
        } else if (ev.type === "error") {
          patchStreaming((m) => ({
            ...m,
            content:
              (m.content ? m.content + "\n\n" : "") +
              `> **Error:** ${ev.error}`,
            streaming: false,
          }));
        } else if (ev.type === "done") {
          patchStreaming((m) => ({
            ...m,
            id: finalAssistantId,
            streaming: false,
          }));
        }
      };

      try {
        // eslint-disable-next-line no-constant-condition
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let sepIdx = buffer.indexOf("\n\n");
          while (sepIdx !== -1) {
            const raw = buffer.slice(0, sepIdx);
            buffer = buffer.slice(sepIdx + 2);
            const line = raw.split("\n").find((l) => l.startsWith("data: "));
            if (line) {
              const json = line.slice(6);
              try {
                handle(JSON.parse(json));
              } catch {
                /* ignore malformed */
              }
            }
            sepIdx = buffer.indexOf("\n\n");
          }
        }
      } catch (err) {
        patchStreaming((m) => ({
          ...m,
          content:
            (m.content ? m.content + "\n\n" : "") +
            `> **Error:** ${err instanceof Error ? err.message : "stream interrupted"}`,
          streaming: false,
        }));
      } finally {
        useStore.setState({ streaming: false });
        patchStreaming((m) => ({ ...m, id: finalAssistantId, streaming: false }));
      }
    },
    [],
  );

  return { send };
}
