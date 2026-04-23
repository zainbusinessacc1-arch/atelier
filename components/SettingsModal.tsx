"use client";

import { useEffect, useState } from "react";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import { fetchSettings, saveSettings } from "@/lib/api";
import { useStore } from "@/lib/store";
import { MODELS } from "@/lib/models";
import { PRESETS } from "@/lib/presets";

export function SettingsModal() {
  const open = useStore((s) => s.settingsOpen);
  const setStore = useStore((s) => s.set);

  const [apiKey, setApiKey] = useState("");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [defaultModelId, setDefaultModelId] = useState("");
  const [defaultPresetId, setDefaultPresetId] = useState("default");
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [autoRoute, setAutoRoute] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (!open) return;
    (async () => {
      const s = await fetchSettings();
      setHasApiKey(s.hasApiKey);
      setDefaultModelId(s.defaultModelId ?? MODELS[1].id);
      setDefaultPresetId(s.defaultPresetId ?? "default");
      setTemperature(s.temperature);
      setMaxTokens(s.maxTokens);
      setAutoRoute(s.autoRoute);
      setApiKey("");
      setSaved(false);
    })();
  }, [open]);

  const onSave = async () => {
    setSaving(true);
    try {
      const patch: Record<string, unknown> = {
        defaultModelId,
        defaultPresetId,
        temperature,
        maxTokens,
        autoRoute,
      };
      if (apiKey) patch.apiKey = apiKey;
      await saveSettings(patch);
      // Reflect into client store.
      setStore({
        hasApiKey: hasApiKey || !!apiKey,
        defaultModelId,
        defaultPresetId,
        temperature,
        maxTokens,
        autoRoute,
      });
      setHasApiKey(hasApiKey || !!apiKey);
      setApiKey("");
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } finally {
      setSaving(false);
    }
  };

  const onClearKey = async () => {
    if (!confirm("Remove the stored API key from this machine?")) return;
    await saveSettings({ apiKey: null });
    setHasApiKey(false);
    setApiKey("");
    setStore({ hasApiKey: false });
  };

  return (
    <Modal
      open={open}
      onClose={() => setStore({ settingsOpen: false })}
      title="Settings"
      width="lg"
    >
      <div className="space-y-5 text-[13px]">
        <section>
          <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-fg-dim">
            Quatarly API key
          </h3>
          <div className="flex items-center gap-2">
            <input
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                hasApiKey ? "••••••  (stored locally, paste to replace)" : "qua_…"
              }
              className="h-9 flex-1 rounded-md border border-border bg-bg-panel px-3 text-[13px] text-fg placeholder:text-fg-dim focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent-ring/30"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              onClick={() => setShowKey((v) => !v)}
              className="h-9 rounded-md border border-border bg-bg-panel px-3 text-[12px] text-fg-muted hover:bg-bg-hover hover:text-fg"
            >
              {showKey ? "Hide" : "Show"}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-fg-dim">
            Stored in local SQLite only (`data/atelier.sqlite`). Never leaves
            this machine. The backend injects it into Quatarly requests.
          </p>
          {hasApiKey && (
            <button
              onClick={onClearKey}
              className="mt-2 text-[11px] text-red-400 underline-offset-4 hover:underline"
            >
              Remove stored key
            </button>
          )}
        </section>

        <section className="grid grid-cols-2 gap-4">
          <div>
            <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-fg-dim">
              Default model
            </h3>
            <select
              value={defaultModelId}
              onChange={(e) => setDefaultModelId(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-bg-panel px-2 text-[13px] focus:border-accent/50 focus:outline-none"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-fg-dim">
              Default preset
            </h3>
            <select
              value={defaultPresetId}
              onChange={(e) => setDefaultPresetId(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-bg-panel px-2 text-[13px] focus:border-accent/50 focus:outline-none"
            >
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-4">
          <div>
            <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-fg-dim">
              Temperature: {temperature.toFixed(2)}
            </h3>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="w-full accent-[#c96a3a]"
            />
          </div>
          <div>
            <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-fg-dim">
              Max tokens
            </h3>
            <input
              type="number"
              min={64}
              max={8192}
              step={64}
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value))}
              className="h-9 w-full rounded-md border border-border bg-bg-panel px-2 text-[13px] focus:border-accent/50 focus:outline-none"
            />
          </div>
        </section>

        <section>
          <label className="flex items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              checked={autoRoute}
              onChange={(e) => setAutoRoute(e.target.checked)}
              className="h-4 w-4 accent-[#c96a3a]"
            />
            <span>
              Auto-route models based on prompt (Haiku / Sonnet / Opus)
            </span>
          </label>
        </section>

        <div className="flex items-center justify-end gap-2 border-t border-border-soft pt-4">
          {saved && (
            <span className="mr-auto text-[12px] text-accent-ring">Saved.</span>
          )}
          <Button variant="ghost" onClick={() => setStore({ settingsOpen: false })}>
            Close
          </Button>
          <Button variant="primary" onClick={onSave} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
