import { NextResponse } from "next/server";
import { createCanvasDoc, listCanvasDocs } from "@/lib/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId") ?? undefined;
  return NextResponse.json({ docs: listCanvasDocs(conversationId) });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    conversationId?: string | null;
    title?: string;
    content?: string;
  };
  const doc = createCanvasDoc({
    conversationId: body.conversationId ?? null,
    title: body.title,
    content: body.content,
  });
  return NextResponse.json({ doc });
}
