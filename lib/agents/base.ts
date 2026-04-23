import { sendMessage } from "../llm";
import { MODELS, type ModelTier } from "../models";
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
      const result = await sendMessage({
        model: model.id,
        systemPrompt: spec.systemPrompt,
        message: prompt,
        maxTokens: spec.maxTokens ?? Math.min(2048, model.maxOutput),
        apiKey: context.apiKey,
      });
      return {
        text: result.text.trim(),
        tier: model.tier,
        modelId: model.id,
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
      };
    },
  };
}
