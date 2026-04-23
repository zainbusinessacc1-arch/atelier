import Anthropic from "@anthropic-ai/sdk";
import { getSetting } from "./db";

/**
 * Resolve an API key from (in order):
 *   1. explicit argument
 *   2. settings table (user-entered, stored locally)
 *   3. ANTHROPIC_API_KEY env var
 */
export function resolveApiKey(explicit?: string | null): string | null {
  if (explicit && explicit.trim()) return explicit.trim();
  const stored = getSetting<string>("anthropic_api_key");
  if (stored && stored.trim()) return stored.trim();
  const env = process.env.ANTHROPIC_API_KEY;
  if (env && env.trim()) return env.trim();
  return null;
}

export function getClient(explicit?: string | null): Anthropic {
  const key = resolveApiKey(explicit);
  if (!key) {
    throw new Error(
      "No Anthropic API key configured. Open Settings in the app and paste your key.",
    );
  }
  return new Anthropic({ apiKey: key });
}
