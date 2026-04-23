import { NextResponse } from "next/server";
import {
  deleteConversation,
  getConversation,
  listMessages,
  updateConversation,
} from "@/lib/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Params {
  params: { id: string };
}

export async function GET(_req: Request, { params }: Params) {
  const conv = getConversation(params.id);
  if (!conv) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({
    conversation: conv,
    messages: listMessages(conv.id),
  });
}

export async function PATCH(req: Request, { params }: Params) {
  const body = (await req.json()) as {
    title?: string;
    systemPrompt?: string | null;
    presetId?: string | null;
    modelId?: string | null;
  };
  const conv = updateConversation(params.id, {
    ...(body.title !== undefined && { title: body.title }),
    ...(body.systemPrompt !== undefined && { system_prompt: body.systemPrompt }),
    ...(body.presetId !== undefined && { preset_id: body.presetId }),
    ...(body.modelId !== undefined && { model_id: body.modelId }),
  });
  if (!conv) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ conversation: conv });
}

export async function DELETE(_req: Request, { params }: Params) {
  deleteConversation(params.id);
  return NextResponse.json({ ok: true });
}
