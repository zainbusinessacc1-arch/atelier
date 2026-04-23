import { NextResponse } from "next/server";
import { MODELS } from "@/lib/models";
import { PRESETS } from "@/lib/presets";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ models: MODELS, presets: PRESETS });
}
