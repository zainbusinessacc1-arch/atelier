import { getClient } from "../anthropic";
import { MODELS, estimateCostUSD, type ModelTier } from "../models";
import type { Agent, AgentInput, AgentOutput } from "./types";

export function makeAgent(spec: {
  id: string;
  label: string;
  description: string;
  preferredTier: ModelTier;
  systemPrompt: string;
  maxTokens?: number;
}): Agent {
  return {
    id: spec.id,
    label: spec.label,
    description: spec.description,
    preferredTier: spec.preferredTier,
    systemPrompt: spec.systemPrompt,
    async run({ prompt, context }: AgentInput): Promise<AgentOutput> {
      const model = MODELS.find((m) => m.tier === spec.preferredTier)!;
      const client = getClient(context.apiKey);
      const resp = await client.messages.create({
        model: model.id,
        max_tokens: spec.maxTokens ?? Math.min(4096, model.maxOutput),
        system: spec.systemPrompt,
        messages: [{ role: "user", content: prompt }],
      });
      const text = resp.content
        .map((c) => (c.type === "text" ? c.text : ""))
        .join("")
        .trim();
      const input = resp.usage.input_tokens;
      const output = resp.usage.output_tokens;
      // Cost is computed up-stream for display; return raw.
      void estimateCostUSD;
      return {
        text,
        tier: model.tier,
        modelId: model.id,
        inputTokens: input,
        outputTokens: output,
      };
    },
  };
}
