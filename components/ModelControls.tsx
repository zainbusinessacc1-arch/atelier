"use client";

import { useEffect, useState } from "react";
import { Cpu } from "lucide-react";
import clsx from "clsx";
import { MODELS, type ModelSpec } from "@/lib/models";
import { PRESETS, type Preset } from "@/lib/presets";
import { useStore } from "@/lib/store";
import { patchConversation } from "@/lib/api";

export function ModelControls({
  conversationModelId,
  conversationPresetId,
  onConversationPatched,
}: {
  conversationModelId: string | null;
  conversationPresetId: string | null;
  onConversationPatched: () => void;
}) {
  const activeId = useStore((s) => s.activeConversationId);
  const autoRoute = useStore((s) => s.autoRoute);
  const temperature = useStore((s) => s.temperature);
  const maxTokens = useStore((s) => s.maxTokens);
  const setStore = useStore((s) => s.set);

  const [modelId, setModelId] = useState(conversationModelId ?? MODELS[1].id);
  const [presetId, setPresetId] = useState(conversationPresetId ?? "default");

  useEffect(() => {
    setModelId(conversationModelId ?? MODELS[1].id);
    setPresetId(conversationPresetId ?? "default");
  }, [conversationModelId, conversationPresetId]);

  const model: ModelSpec =
    MODELS.find((m) => m.id === modelId) ?? MODELS[1];
  const preset: Preset =
    PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const persistModel = async (id: string) => {
    setModelId(id);
    if (activeId) {
      await patchConversation(activeId, { modelId: id });
      onConversationPatched();
    }
  };

  const persistPreset = async (id: string) => {
    setPresetId(id);
    if (activeId) {
      await patchConversation(activeId, {
        presetId: id,
        systemPrompt: PRESETS.find((p) => p.id === id)?.systemPrompt ?? null,
      });
      onConversationPatched();
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border-soft bg-bg-soft/60 px-4 py-2 text-[12px]">
      <div className="inline-flex items-center gap-1.5 text-fg-muted">
        <Cpu className="h-3.5 w-3.5" />
        <span>Model</span>
      </div>
      <select
        value={modelId}
        onChange={(e) => persistModel(e.target.value)}
        className={clsx(
          "h-7 rounded-md border border-border bg-bg-panel px-2 pr-6 text-[12px] text-fg",
          "focus:outline-none focus:ring-2 focus:ring-accent-ring/40",
          autoRoute && "opacity-60",
        )}
        disabled={autoRoute}
        title={autoRoute ? "Auto-route is enabled" : "Select model"}
      >
        {MODELS.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>

      <button
        onClick={() => setStore({ autoRoute: !autoRoute })}
        className={clsx(
          "h-7 rounded-md border px-2 text-[11px] transition-all",
          autoRoute
            ? "border-accent/50 bg-accent-soft text-accent-ring"
            : "border-border bg-bg-panel text-fg-muted hover:text-fg",
        )}
        title="Route model automatically based on prompt"
      >
        Auto-route
      </button>

      <div className="mx-1 h-4 w-px bg-border-soft" />

      <span className="text-fg-muted">Preset</span>
      <select
        value={presetId}
        onChange={(e) => persistPreset(e.target.value)}
        className="h-7 rounded-md border border-border bg-bg-panel px-2 pr-6 text-[12px] text-fg focus:outline-none focus:ring-2 focus:ring-accent-ring/40"
      >
        {PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>

      <div className="mx-1 h-4 w-px bg-border-soft" />

      <label className="inline-flex items-center gap-1 text-fg-muted">
        <span>temp</span>
        <input
          type="number"
          min={0}
          max={1}
          step={0.1}
          value={temperature}
          onChange={(e) =>
            setStore({ temperature: Math.max(0, Math.min(1, Number(e.target.value))) })
          }
          className="h-7 w-14 rounded-md border border-border bg-bg-panel px-2 text-[12px] text-fg focus:outline-none focus:ring-2 focus:ring-accent-ring/40"
        />
      </label>
      <label className="inline-flex items-center gap-1 text-fg-muted">
        <span>max</span>
        <input
          type="number"
          min={64}
          max={model.maxOutput}
          step={64}
          value={maxTokens}
          onChange={(e) =>
            setStore({ maxTokens: Math.max(64, Math.min(model.maxOutput, Number(e.target.value))) })
          }
          className="h-7 w-20 rounded-md border border-border bg-bg-panel px-2 text-[12px] text-fg focus:outline-none focus:ring-2 focus:ring-accent-ring/40"
        />
      </label>

      <div className="ml-auto text-[11px] text-fg-dim">
        {preset.label}: <span className="text-fg-muted">{preset.description}</span>
      </div>
    </div>
  );
}
