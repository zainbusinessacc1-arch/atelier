import { makeAgent } from "./base";
import type { Agent, AgentContext } from "./types";

export const writerAgent: Agent = makeAgent({
  id: "writer",
  label: "Writer",
  description: "Produces a first draft given a brief.",
  preferredTier: "sonnet",
  systemPrompt:
    "You are the Writer agent. Produce a clean, voice-y first draft. Do not meta-comment. Output the draft only, in markdown.",
});

export const criticAgent: Agent = makeAgent({
  id: "critic",
  label: "Critic",
  description: "Reviews a draft and returns concrete, numbered feedback.",
  preferredTier: "sonnet",
  systemPrompt:
    "You are the Critic agent. Given a draft, return numbered, specific improvement notes. Do not rewrite. Be blunt. 8 notes max.",
});

export const plannerAgent: Agent = makeAgent({
  id: "planner",
  label: "Planner",
  description: "Breaks a goal into an ordered step list with acceptance criteria.",
  preferredTier: "sonnet",
  systemPrompt:
    "You are the Planner agent. Convert goals into an ordered step list. Each step has a one-line 'acceptance:' line. Keep it tight.",
});

export const AGENTS: Record<string, Agent> = {
  writer: writerAgent,
  critic: criticAgent,
  planner: plannerAgent,
};

/**
 * Minimal write → critique → revise pipeline. Demonstrates agent-to-agent
 * handoff using shared memory in `AgentContext`. Wire this into a UI trigger
 * (e.g. canvas "refine" button) in a future iteration.
 */
export async function writeAndCritique(
  brief: string,
  ctx: AgentContext,
): Promise<{ draft: string; notes: string; revision: string }> {
  const draft = await writerAgent.run({ prompt: brief, context: ctx });
  ctx.memory.draft = draft.text;
  const notes = await criticAgent.run({ prompt: draft.text, context: ctx });
  const revision = await writerAgent.run({
    prompt: `Revise the following draft to address these numbered notes. Output only the revised draft.\n\n## Draft\n${draft.text}\n\n## Notes\n${notes.text}`,
    context: ctx,
  });
  return {
    draft: draft.text,
    notes: notes.text,
    revision: revision.text,
  };
}
