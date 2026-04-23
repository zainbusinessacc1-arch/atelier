import type { Tool } from "./types";

/**
 * Web search stub. Kept as a structured tool definition so it can be passed
 * to Claude's tool_use API later. Wire a real provider (Tavily, Brave,
 * Exa) by implementing `run`.
 */
export const webSearchTool: Tool<
  { query: string; k?: number },
  { results: { title: string; url: string; snippet: string }[] }
> = {
  schema: {
    id: "web_search",
    label: "Web search",
    description: "Search the public web for a query and return top results.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        k: { type: "number", description: "Number of results", default: 5 },
      },
      required: ["query"],
    },
  },
  async run() {
    throw new Error(
      "web_search is not configured. Plug in a provider (e.g. Tavily) in lib/tools/web-search.ts",
    );
  },
};
