import { fileAnalysisTool } from "./file-analysis";
import { webSearchTool } from "./web-search";
import { codeExecTool } from "./code-exec";
import type { Tool } from "./types";

export const TOOLS: Record<string, Tool<any, any>> = {
  file_analysis: fileAnalysisTool,
  web_search: webSearchTool,
  code_exec: codeExecTool,
};

/**
 * Export OpenAI/Quatarly-compatible tool definitions for use in the
 * `tools` field of a `/v1/chat/completions` request. Unwired tools are still
 * exported so the model can "see" them — the route layer decides which to
 * enable.
 */
export function toolDefinitions() {
  return Object.values(TOOLS).map((t) => ({
    type: "function" as const,
    function: {
      name: t.schema.id,
      description: t.schema.description,
      parameters: t.schema.inputSchema,
    },
  }));
}
