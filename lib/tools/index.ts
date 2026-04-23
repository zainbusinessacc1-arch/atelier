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
 * Export Anthropic-compatible tool definitions for use with
 * `client.messages.create({ tools })`. Unwired tools are still exported so
 * Claude can "see" them — the route layer decides which to enable.
 */
export function toolDefinitions() {
  return Object.values(TOOLS).map((t) => ({
    name: t.schema.id,
    description: t.schema.description,
    input_schema: t.schema.inputSchema,
  }));
}
