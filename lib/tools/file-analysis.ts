import type { Tool } from "./types";
import { listAttachments } from "../repo";

interface Input {
  conversationId: string;
  query: string;
}

interface Output {
  matches: { name: string; snippet: string }[];
  totalMatches: number;
}

/**
 * Local file-analysis tool. Scans attachments on the current conversation
 * and returns simple lexical matches. This is intentionally a local
 * implementation (no embedding calls) — swap for vector search in v2.
 */
export const fileAnalysisTool: Tool<Input, Output> = {
  schema: {
    id: "file_analysis",
    label: "File analysis",
    description:
      "Search attached files on this conversation for a substring and return matching snippets.",
    inputSchema: {
      type: "object",
      properties: {
        conversationId: { type: "string" },
        query: { type: "string", description: "Substring to search for." },
      },
      required: ["conversationId", "query"],
    },
  },
  async run({ conversationId, query }) {
    const atts = listAttachments(conversationId);
    const needle = query.toLowerCase();
    const matches: { name: string; snippet: string }[] = [];
    for (const a of atts) {
      const idx = a.content.toLowerCase().indexOf(needle);
      if (idx === -1) continue;
      const start = Math.max(0, idx - 80);
      const end = Math.min(a.content.length, idx + needle.length + 120);
      matches.push({
        name: a.name,
        snippet: `…${a.content.slice(start, end)}…`,
      });
    }
    return { matches, totalMatches: matches.length };
  },
};
