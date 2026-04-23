"use client";

import { create } from "zustand";
import type { ConversationRow, MessageRow } from "./repo";
import { DEFAULT_MODEL_ID } from "./models";

export interface UIMessage extends Omit<MessageRow, "input_tokens" | "output_tokens"> {
  inputTokens: number;
  outputTokens: number;
  streaming?: boolean;
}

interface State {
  // Settings (mirrored from server)
  hasApiKey: boolean;
  temperature: number;
  maxTokens: number;
  autoRoute: boolean;
  defaultModelId: string;
  defaultPresetId: string;

  // Session state
  conversations: ConversationRow[];
  activeConversationId: string | null;
  messages: UIMessage[];
  streaming: boolean;

  // UI state
  commandOpen: boolean;
  settingsOpen: boolean;
  canvasOpen: boolean;

  // Token meter totals for the current conversation
  sessionInputTokens: number;
  sessionOutputTokens: number;
  sessionCostUSD: number;

  // mutators
  set: (patch: Partial<State>) => void;
  resetTokens: () => void;
  addTokens: (input: number, output: number, costUSD: number) => void;
}

export const useStore = create<State>((set) => ({
  hasApiKey: false,
  temperature: 0.7,
  maxTokens: 4096,
  autoRoute: false,
  defaultModelId: DEFAULT_MODEL_ID,
  defaultPresetId: "default",

  conversations: [],
  activeConversationId: null,
  messages: [],
  streaming: false,

  commandOpen: false,
  settingsOpen: false,
  canvasOpen: true,

  sessionInputTokens: 0,
  sessionOutputTokens: 0,
  sessionCostUSD: 0,

  set: (patch) => set(patch),
  resetTokens: () =>
    set({ sessionInputTokens: 0, sessionOutputTokens: 0, sessionCostUSD: 0 }),
  addTokens: (input, output, costUSD) =>
    set((s) => ({
      sessionInputTokens: s.sessionInputTokens + input,
      sessionOutputTokens: s.sessionOutputTokens + output,
      sessionCostUSD: s.sessionCostUSD + costUSD,
    })),
}));
