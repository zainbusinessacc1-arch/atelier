import { NextResponse } from "next/server";
import {
  createConversation,
  listConversations,
} from "@/lib/repo";
import { getSetting } from "@/lib/db";
import { DEFAULT_MODEL_ID } from "@/lib/models";
import { getPreset } from "@/lib/presets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ conversations: listConversations() });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    title?: string;
    presetId?: string;
    modelId?: string;
    systemPrompt?: string;
  };

  const presetId =
    body.presetId ?? getSetting<string>("default_preset_id") ?? "default";
  const preset = getPreset(presetId);
  const modelId =
    body.modelId ??
    getSetting<string>("default_model_id") ??
    DEFAULT_MODEL_ID;

  const conv = createConversation({
    title: body.title ?? "New conversation",
    systemPrompt: body.systemPrompt ?? preset.systemPrompt,
    presetId,
    modelId,
  });

  return NextResponse.json({ conversation: conv });
}
