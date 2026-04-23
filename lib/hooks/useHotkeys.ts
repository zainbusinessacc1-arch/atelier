"use client";

import { useEffect } from "react";

/**
 * Register a keyboard shortcut. `combo` is a lowercase string like
 * "mod+k", "mod+enter", "esc", "mod+shift+s".
 *   - "mod" = Ctrl on Windows/Linux, Cmd on macOS.
 */
export function useHotkey(
  combo: string,
  handler: (ev: KeyboardEvent) => void,
  deps: React.DependencyList = [],
) {
  useEffect(() => {
    const isMac =
      typeof navigator !== "undefined" && /Mac|iPod|iPhone|iPad/.test(navigator.platform);

    const parts = combo.toLowerCase().split("+").map((p) => p.trim());
    const key = parts[parts.length - 1];
    const wantMod = parts.includes("mod");
    const wantShift = parts.includes("shift");
    const wantAlt = parts.includes("alt");

    const onKey = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase();
      if (k !== key && !(key === "esc" && k === "escape")) return;
      const modPressed = isMac ? ev.metaKey : ev.ctrlKey;
      if (wantMod && !modPressed) return;
      if (!wantMod && modPressed) return;
      if (wantShift && !ev.shiftKey) return;
      if (!wantShift && ev.shiftKey && key.length === 1) return;
      if (wantAlt && !ev.altKey) return;
      handler(ev);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
