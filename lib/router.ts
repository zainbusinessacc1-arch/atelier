import { DEFAULT_MODEL_ID, MODELS, type ModelTier } from "./models";

/**
 * Model router (v2 scaffolding, usable today).
 *
 * Given the user's prompt and optional attachments, pick an appropriate tier.
 * This is intentionally a simple, explainable heuristic — swap it out later
 * for a learned classifier or a small Claude Haiku call that classifies
 * incoming prompts.
 */
export interface RouteInput {
  prompt: string;
  attachmentsTotalChars?: number;
  overrideTier?: ModelTier;
}

export interface RouteDecision {
  modelId: string;
  tier: ModelTier;
  reason: string;
}

const CODE_SIGNALS = /```|\bfunction\b|\bclass\b|\bconst\b|\bdef\b|\bpackage\b/;
const COMPLEX_SIGNALS =
  /\b(strateg|architect|plan|design|tradeoff|analy(s|z)e|compare|critique|rewrite|refactor)\b/i;
const LONG_CONTENT = 4000; // characters

export function routeModel(input: RouteInput): RouteDecision {
  if (input.overrideTier) {
    const m = MODELS.find((x) => x.tier === input.overrideTier)!;
    return { modelId: m.id, tier: m.tier, reason: "user override" };
  }

  const p = input.prompt ?? "";
  const attachLen = input.attachmentsTotalChars ?? 0;

  // Cheap + short → Haiku
  if (p.length < 280 && attachLen < 500 && !COMPLEX_SIGNALS.test(p)) {
    return pick("haiku", "short, simple prompt");
  }

  // Heavy reasoning / long content → Opus
  if (attachLen > LONG_CONTENT * 3 || /\bopus\b/i.test(p)) {
    return pick("opus", "long content or explicit opus request");
  }

  // Multi-step reasoning, critique, code → Sonnet
  if (COMPLEX_SIGNALS.test(p) || CODE_SIGNALS.test(p) || attachLen > 0) {
    return pick("sonnet", "reasoning or code");
  }

  return pick("sonnet", "default");
}

function pick(tier: ModelTier, reason: string): RouteDecision {
  const m = MODELS.find((x) => x.tier === tier);
  if (!m) return { modelId: DEFAULT_MODEL_ID, tier: "sonnet", reason };
  return { modelId: m.id, tier: m.tier, reason };
}
