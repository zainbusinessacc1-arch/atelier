import { NextResponse } from "next/server";
import { getSetting, setSetting } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SettingsPayload {
  apiKey?: string | null;
  defaultModelId?: string;
  defaultPresetId?: string;
  temperature?: number;
  maxTokens?: number;
  autoRoute?: boolean;
  theme?: "dark" | "light";
}

export async function GET() {
  const payload = {
    hasApiKey: !!getSetting<string>("anthropic_api_key"),
    defaultModelId: getSetting<string>("default_model_id") ?? null,
    defaultPresetId: getSetting<string>("default_preset_id") ?? null,
    temperature: getSetting<number>("temperature") ?? 0.7,
    maxTokens: getSetting<number>("max_tokens") ?? 4096,
    autoRoute: getSetting<boolean>("auto_route") ?? false,
    theme: getSetting<"dark" | "light">("theme") ?? "dark",
  };
  return NextResponse.json(payload);
}

export async function PUT(req: Request) {
  const body = (await req.json()) as SettingsPayload;

  if (body.apiKey !== undefined) {
    if (body.apiKey === null || body.apiKey === "") {
      setSetting("anthropic_api_key", null);
    } else {
      setSetting("anthropic_api_key", body.apiKey);
    }
  }
  if (body.defaultModelId !== undefined)
    setSetting("default_model_id", body.defaultModelId);
  if (body.defaultPresetId !== undefined)
    setSetting("default_preset_id", body.defaultPresetId);
  if (body.temperature !== undefined)
    setSetting("temperature", body.temperature);
  if (body.maxTokens !== undefined) setSetting("max_tokens", body.maxTokens);
  if (body.autoRoute !== undefined) setSetting("auto_route", body.autoRoute);
  if (body.theme !== undefined) setSetting("theme", body.theme);

  return NextResponse.json({ ok: true });
}
