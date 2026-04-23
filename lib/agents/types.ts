import type { ModelTier } from "../models";

export interface AgentContext {
  apiKey?: string | null;
  conversationId?: string;
  /** Arbitrary shared scratch space for multi-agent runs. */
  memory: Record<string, unknown>;
}

export interface AgentInput {
  prompt: string;
  context: AgentContext;
}

export interface AgentOutput {
  text: string;
  tier: ModelTier;
  modelId: string;
  inputTokens: number;
  outputTokens: number;
}

export interface Agent {
  id: string;
  label: string;
  description: string;
  preferredTier: ModelTier;
  systemPrompt: string;
  /** Implementers call the Quatarly API and return the output. */
  run(input: AgentInput): Promise<AgentOutput>;
}
