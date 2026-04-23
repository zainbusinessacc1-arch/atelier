"use client";

import type { ConversationRow, MessageRow } from "./repo";

/** Client-side API helpers. All calls go to the Next.js route handlers. */

export async function fetchSettings() {
  const res = await fetch("/api/settings", { cache: "no-store" });
  if (!res.ok) throw new Error("failed to load settings");
  return res.json() as Promise<{
    hasApiKey: boolean;
    defaultModelId: string | null;
    defaultPresetId: string | null;
    temperature: number;
    maxTokens: number;
    autoRoute: boolean;
    theme: "dark" | "light";
  }>;
}

export async function saveSettings(patch: Record<string, unknown>) {
  const res = await fetch("/api/settings", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error("failed to save settings");
  return res.json();
}

export async function fetchConversations() {
  const res = await fetch("/api/conversations", { cache: "no-store" });
  if (!res.ok) throw new Error("failed to load conversations");
  return (await res.json()) as { conversations: ConversationRow[] };
}

export async function createConversation(input: {
  title?: string;
  presetId?: string;
  modelId?: string;
}) {
  const res = await fetch("/api/conversations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error("failed to create conversation");
  return (await res.json()) as { conversation: ConversationRow };
}

export async function fetchConversation(id: string) {
  const res = await fetch(`/api/conversations/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("failed to load conversation");
  return (await res.json()) as {
    conversation: ConversationRow;
    messages: MessageRow[];
  };
}

export async function patchConversation(
  id: string,
  patch: Partial<{
    title: string;
    systemPrompt: string | null;
    presetId: string | null;
    modelId: string | null;
  }>,
) {
  const res = await fetch(`/api/conversations/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error("failed to patch conversation");
  return (await res.json()) as { conversation: ConversationRow };
}

export async function deleteConversation(id: string) {
  const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("failed to delete conversation");
  return res.json();
}

export async function uploadFile(conversationId: string, file: File) {
  const fd = new FormData();
  fd.append("conversationId", conversationId);
  fd.append("file", file);
  const res = await fetch("/api/files", { method: "POST", body: fd });
  const body = (await res.json()) as { error?: string; attachment?: unknown };
  if (!res.ok) throw new Error(body.error ?? "upload failed");
  return body as { attachment: { id: string; name: string; size: number; mime: string | null } };
}

export async function fetchAttachments(conversationId: string) {
  const res = await fetch(
    `/api/files?conversationId=${encodeURIComponent(conversationId)}`,
    { cache: "no-store" },
  );
  if (!res.ok) throw new Error("failed to load attachments");
  return (await res.json()) as {
    attachments: {
      id: string;
      name: string;
      mime: string | null;
      size: number | null;
      createdAt: number;
    }[];
  };
}

export async function deleteAttachment(id: string) {
  const res = await fetch(`/api/files?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("failed to delete attachment");
  return res.json();
}
