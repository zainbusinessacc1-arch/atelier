import { NextResponse } from "next/server";
import {
  deleteCanvasDoc,
  getCanvasDoc,
  listCanvasVersions,
  updateCanvasDoc,
} from "@/lib/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Params {
  params: { id: string };
}

export async function GET(_req: Request, { params }: Params) {
  const doc = getCanvasDoc(params.id);
  if (!doc) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ doc, versions: listCanvasVersions(doc.id) });
}

export async function PATCH(req: Request, { params }: Params) {
  const body = (await req.json()) as {
    title?: string;
    content?: string;
    snapshot?: boolean;
    label?: string;
  };
  const doc = updateCanvasDoc(
    params.id,
    {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.content !== undefined && { content: body.content }),
    },
    { snapshot: body.snapshot, label: body.label },
  );
  if (!doc) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ doc });
}

export async function DELETE(_req: Request, { params }: Params) {
  deleteCanvasDoc(params.id);
  return NextResponse.json({ ok: true });
}
