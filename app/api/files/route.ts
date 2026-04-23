import { NextResponse } from "next/server";
import {
  createAttachment,
  deleteAttachment,
  listAttachments,
} from "@/lib/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB per file

async function extractText(file: File): Promise<string> {
  const buf = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    // Lazy-load pdf-parse — it only runs when a PDF is uploaded.
    const pdfParse = (await import("pdf-parse")).default;
    const parsed = await pdfParse(buf);
    return parsed.text;
  }

  // Everything else: treat as UTF-8 text. This handles .txt, .md, .json,
  // source files, CSV, etc. Binary files will yield garbled text — that's
  // fine; users shouldn't upload them here.
  return buf.toString("utf8");
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");
  if (!conversationId) {
    return NextResponse.json({ attachments: [] });
  }
  const attachments = listAttachments(conversationId).map((a) => ({
    id: a.id,
    name: a.name,
    mime: a.mime,
    size: a.size,
    createdAt: a.created_at,
  }));
  return NextResponse.json({ attachments });
}

export async function POST(req: Request) {
  const form = await req.formData();
  const conversationId = form.get("conversationId");
  const file = form.get("file");

  if (
    !(file instanceof File) ||
    typeof conversationId !== "string" ||
    !conversationId
  ) {
    return NextResponse.json(
      { error: "conversationId and file are required" },
      { status: 400 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `File too large (max ${MAX_BYTES / 1024 / 1024} MB)` },
      { status: 413 },
    );
  }

  let content: string;
  try {
    content = await extractText(file);
  } catch (err) {
    return NextResponse.json(
      {
        error: `Failed to parse ${file.name}: ${err instanceof Error ? err.message : String(err)}`,
      },
      { status: 400 },
    );
  }

  const att = createAttachment({
    conversationId,
    name: file.name,
    mime: file.type || null,
    size: file.size,
    content,
  });

  return NextResponse.json({
    attachment: {
      id: att.id,
      name: att.name,
      mime: att.mime,
      size: att.size,
      createdAt: att.created_at,
    },
  });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  deleteAttachment(id);
  return NextResponse.json({ ok: true });
}
