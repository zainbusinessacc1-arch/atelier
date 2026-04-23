export type ModelTier = "haiku" | "sonnet" | "opus";

export interface ModelSpec {
  id: string;
  label: string;
  tier: ModelTier;
  contextWindow: number;
  maxOutput: number;
  pricing: {
    inputPerMTok: number;
    outputPerMTok: number;
  };
}

/**
 * Model registry. Model IDs follow the Quatarly (OpenAI-compatible) naming.
 * Pricing is used for cost estimation in the token meter.
 */
export const MODELS: ModelSpec[] = [
  {
    id: "claude-3-haiku",
    label: "Claude Haiku",
    tier: "haiku",
    contextWindow: 200_000,
    maxOutput: 4096,
    pricing: { inputPerMTok: 1.0, outputPerMTok: 5.0 },
  },
  {
    id: "claude-3-sonnet",
    label: "Claude Sonnet",
    tier: "sonnet",
    contextWindow: 200_000,
    maxOutput: 4096,
    pricing: { inputPerMTok: 3.0, outputPerMTok: 15.0 },
  },
  {
    id: "claude-3-opus",
    label: "Claude Opus",
    tier: "opus",
    contextWindow: 200_000,
    maxOutput: 4096,
    pricing: { inputPerMTok: 15.0, outputPerMTok: 75.0 },
  },
];

export const DEFAULT_MODEL_ID = "claude-3-sonnet";

export function getModel(id: string): ModelSpec {
  return MODELS.find((m) => m.id === id) ?? MODELS[1];
}

export function estimateCostUSD(
  modelId: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const m = getModel(modelId);
  return (
    (inputTokens / 1_000_000) * m.pricing.inputPerMTok +
    (outputTokens / 1_000_000) * m.pricing.outputPerMTok
  );
}
