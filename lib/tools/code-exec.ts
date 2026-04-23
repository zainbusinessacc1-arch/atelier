import type { Tool } from "./types";

/**
 * Code execution stub. For safety, shipped disabled; to enable, implement
 * `run` using a sandboxed runner (e.g. a Docker-backed sandbox, Deno
 * permissions, or an external managed code-execution service).
 */
export const codeExecTool: Tool<
  { language: "python" | "node"; source: string },
  { stdout: string; stderr: string; exitCode: number }
> = {
  schema: {
    id: "code_exec",
    label: "Code execution",
    description:
      "Run a short code snippet in a sandboxed runtime and return stdout/stderr.",
    inputSchema: {
      type: "object",
      properties: {
        language: { type: "string", enum: ["python", "node"] },
        source: { type: "string" },
      },
      required: ["language", "source"],
    },
  },
  async run() {
    throw new Error(
      "code_exec is not configured. Wire up a sandboxed runner in lib/tools/code-exec.ts before enabling.",
    );
  },
};
