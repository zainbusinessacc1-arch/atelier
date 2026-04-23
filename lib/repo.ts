import { nanoid } from "nanoid";
import { db } from "./db";

export interface ConversationRow {
  id: string;
  title: string;
  system_prompt: string | null;
  preset_id: string | null;
  model_id: string | null;
  created_at: number;
  updated_at: number;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  model_id: string | null;
  input_tokens: number;
  output_tokens: number;
  created_at: number;
}

export interface AttachmentRow {
  id: string;
  conversation_id: string | null;
  name: string;
  mime: string | null;
  size: number | null;
  content: string;
  created_at: number;
}

export interface CanvasDocRow {
  id: string;
  conversation_id: string | null;
  title: string;
  content: string;
  created_at: number;
  updated_at: number;
}

export interface CanvasVersionRow {
  id: string;
  doc_id: string;
  content: string;
  label: string | null;
  created_at: number;
}

const now = () => Date.now();

// Conversations -------------------------------------------------------------

export function listConversations(): ConversationRow[] {
  return db()
    .prepare(
      "SELECT * FROM conversations ORDER BY updated_at DESC, created_at DESC",
    )
    .all() as ConversationRow[];
}

export function getConversation(id: string): ConversationRow | null {
  const row = db()
    .prepare("SELECT * FROM conversations WHERE id = ?")
    .get(id) as ConversationRow | undefined;
  return row ?? null;
}

export function createConversation(input: {
  title?: string;
  systemPrompt?: string | null;
  presetId?: string | null;
  modelId?: string | null;
}): ConversationRow {
  const id = nanoid(12);
  const t = now();
  db()
    .prepare(
      `INSERT INTO conversations (id,title,system_prompt,preset_id,model_id,created_at,updated_at)
       VALUES (?,?,?,?,?,?,?)`,
    )
    .run(
      id,
      input.title ?? "New conversation",
      input.systemPrompt ?? null,
      input.presetId ?? null,
      input.modelId ?? null,
      t,
      t,
    );
  return getConversation(id)!;
}

export function updateConversation(
  id: string,
  patch: Partial<
    Pick<ConversationRow, "title" | "system_prompt" | "preset_id" | "model_id">
  >,
): ConversationRow | null {
  const existing = getConversation(id);
  if (!existing) return null;
  const merged = { ...existing, ...patch, updated_at: now() };
  db()
    .prepare(
      `UPDATE conversations SET title=?, system_prompt=?, preset_id=?, model_id=?, updated_at=? WHERE id=?`,
    )
    .run(
      merged.title,
      merged.system_prompt,
      merged.preset_id,
      merged.model_id,
      merged.updated_at,
      id,
    );
  return getConversation(id);
}

export function deleteConversation(id: string): void {
  db().prepare("DELETE FROM conversations WHERE id = ?").run(id);
}

export function touchConversation(id: string): void {
  db()
    .prepare("UPDATE conversations SET updated_at = ? WHERE id = ?")
    .run(now(), id);
}

// Messages ------------------------------------------------------------------

export function listMessages(conversationId: string): MessageRow[] {
  return db()
    .prepare(
      "SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC",
    )
    .all(conversationId) as MessageRow[];
}

export function appendMessage(input: {
  conversationId: string;
  role: MessageRow["role"];
  content: string;
  modelId?: string | null;
  inputTokens?: number;
  outputTokens?: number;
}): MessageRow {
  const id = nanoid(14);
  const t = now();
  db()
    .prepare(
      `INSERT INTO messages (id,conversation_id,role,content,model_id,input_tokens,output_tokens,created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
    )
    .run(
      id,
      input.conversationId,
      input.role,
      input.content,
      input.modelId ?? null,
      input.inputTokens ?? 0,
      input.outputTokens ?? 0,
      t,
    );
  touchConversation(input.conversationId);
  return db()
    .prepare("SELECT * FROM messages WHERE id = ?")
    .get(id) as MessageRow;
}

export function updateMessageTokens(
  id: string,
  inputTokens: number,
  outputTokens: number,
) {
  db()
    .prepare(
      "UPDATE messages SET input_tokens = ?, output_tokens = ? WHERE id = ?",
    )
    .run(inputTokens, outputTokens, id);
}

// Attachments ---------------------------------------------------------------

export function createAttachment(input: {
  conversationId: string | null;
  name: string;
  mime: string | null;
  size: number | null;
  content: string;
}): AttachmentRow {
  const id = nanoid(12);
  const t = now();
  db()
    .prepare(
      `INSERT INTO attachments (id,conversation_id,name,mime,size,content,created_at)
       VALUES (?,?,?,?,?,?,?)`,
    )
    .run(
      id,
      input.conversationId,
      input.name,
      input.mime,
      input.size,
      input.content,
      t,
    );
  return db()
    .prepare("SELECT * FROM attachments WHERE id = ?")
    .get(id) as AttachmentRow;
}

export function listAttachments(conversationId: string): AttachmentRow[] {
  return db()
    .prepare(
      "SELECT * FROM attachments WHERE conversation_id = ? ORDER BY created_at DESC",
    )
    .all(conversationId) as AttachmentRow[];
}

export function deleteAttachment(id: string): void {
  db().prepare("DELETE FROM attachments WHERE id = ?").run(id);
}

// Canvas --------------------------------------------------------------------

export function listCanvasDocs(conversationId?: string): CanvasDocRow[] {
  if (conversationId) {
    return db()
      .prepare(
        "SELECT * FROM canvas_docs WHERE conversation_id = ? ORDER BY updated_at DESC",
      )
      .all(conversationId) as CanvasDocRow[];
  }
  return db()
    .prepare("SELECT * FROM canvas_docs ORDER BY updated_at DESC")
    .all() as CanvasDocRow[];
}

export function getCanvasDoc(id: string): CanvasDocRow | null {
  return (
    (db()
      .prepare("SELECT * FROM canvas_docs WHERE id = ?")
      .get(id) as CanvasDocRow) ?? null
  );
}

export function createCanvasDoc(input: {
  conversationId?: string | null;
  title?: string;
  content?: string;
}): CanvasDocRow {
  const id = nanoid(12);
  const t = now();
  db()
    .prepare(
      `INSERT INTO canvas_docs (id,conversation_id,title,content,created_at,updated_at)
       VALUES (?,?,?,?,?,?)`,
    )
    .run(
      id,
      input.conversationId ?? null,
      input.title ?? "Untitled",
      input.content ?? "",
      t,
      t,
    );
  return getCanvasDoc(id)!;
}

export function updateCanvasDoc(
  id: string,
  patch: Partial<Pick<CanvasDocRow, "title" | "content">>,
  opts: { snapshot?: boolean; label?: string } = {},
): CanvasDocRow | null {
  const existing = getCanvasDoc(id);
  if (!existing) return null;
  const merged = { ...existing, ...patch, updated_at: now() };
  db()
    .prepare(
      "UPDATE canvas_docs SET title = ?, content = ?, updated_at = ? WHERE id = ?",
    )
    .run(merged.title, merged.content, merged.updated_at, id);
  if (opts.snapshot) {
    createCanvasVersion(id, merged.content, opts.label ?? null);
  }
  return getCanvasDoc(id);
}

export function deleteCanvasDoc(id: string): void {
  db().prepare("DELETE FROM canvas_docs WHERE id = ?").run(id);
}

export function createCanvasVersion(
  docId: string,
  content: string,
  label: string | null,
): CanvasVersionRow {
  const id = nanoid(12);
  const t = now();
  db()
    .prepare(
      `INSERT INTO canvas_versions (id,doc_id,content,label,created_at) VALUES (?,?,?,?,?)`,
    )
    .run(id, docId, content, label, t);
  return db()
    .prepare("SELECT * FROM canvas_versions WHERE id = ?")
    .get(id) as CanvasVersionRow;
}

export function listCanvasVersions(docId: string): CanvasVersionRow[] {
  return db()
    .prepare(
      "SELECT * FROM canvas_versions WHERE doc_id = ? ORDER BY created_at DESC",
    )
    .all(docId) as CanvasVersionRow[];
}
