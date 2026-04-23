export interface ToolContext {
  apiKey?: string | null;
  conversationId?: string;
}

export interface ToolSchema {
  id: string;
  label: string;
  description: string;
  /** JSON Schema subset (OpenAI/Quatarly function-calling compatible). */
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export interface Tool<I = unknown, O = unknown> {
  schema: ToolSchema;
  run(input: I, ctx: ToolContext): Promise<O>;
}
