import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

let _db: Database.Database | null = null;

function resolveDbPath(): string {
  const envPath = process.env.ATELIER_DB_PATH;
  if (envPath) return path.resolve(envPath);
  const dir = path.resolve(process.cwd(), "data");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "atelier.sqlite");
}

export function db(): Database.Database {
  if (_db) return _db;
  const dbPath = resolveDbPath();
  const instance = new Database(dbPath);
  instance.pragma("journal_mode = WAL");
  instance.pragma("foreign_keys = ON");
  migrate(instance);
  _db = instance;
  return instance;
}

function migrate(d: Database.Database) {
  d.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id             TEXT PRIMARY KEY,
      title          TEXT NOT NULL DEFAULT 'New conversation',
      system_prompt  TEXT,
      preset_id      TEXT,
      model_id       TEXT,
      created_at     INTEGER NOT NULL,
      updated_at     INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id              TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      role            TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
      content         TEXT NOT NULL,
      model_id        TEXT,
      input_tokens    INTEGER DEFAULT 0,
      output_tokens   INTEGER DEFAULT 0,
      created_at      INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);

    CREATE TABLE IF NOT EXISTS attachments (
      id              TEXT PRIMARY KEY,
      conversation_id TEXT REFERENCES conversations(id) ON DELETE CASCADE,
      name            TEXT NOT NULL,
      mime            TEXT,
      size            INTEGER,
      content         TEXT NOT NULL,
      created_at      INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_attachments_conv ON attachments(conversation_id);

    CREATE TABLE IF NOT EXISTS canvas_docs (
      id              TEXT PRIMARY KEY,
      conversation_id TEXT REFERENCES conversations(id) ON DELETE CASCADE,
      title           TEXT NOT NULL DEFAULT 'Untitled',
      content         TEXT NOT NULL DEFAULT '',
      created_at      INTEGER NOT NULL,
      updated_at      INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_canvas_conv ON canvas_docs(conversation_id);

    CREATE TABLE IF NOT EXISTS canvas_versions (
      id         TEXT PRIMARY KEY,
      doc_id     TEXT NOT NULL REFERENCES canvas_docs(id) ON DELETE CASCADE,
      content    TEXT NOT NULL,
      label      TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_versions_doc ON canvas_versions(doc_id, created_at);
  `);

  // Rename legacy anthropic_api_key -> api_key (one-time, idempotent).
  const legacy = d
    .prepare("SELECT value FROM settings WHERE key = ?")
    .get("anthropic_api_key") as { value: string } | undefined;
  if (legacy) {
    const existing = d
      .prepare("SELECT 1 FROM settings WHERE key = ?")
      .get("api_key");
    if (!existing) {
      d.prepare(
        "INSERT INTO settings(key,value) VALUES(?,?)",
      ).run("api_key", legacy.value);
    }
    d.prepare("DELETE FROM settings WHERE key = ?").run("anthropic_api_key");
  }
}

/** Convenience: read/write a settings key as JSON. */
export function getSetting<T = unknown>(key: string): T | null {
  const row = db()
    .prepare("SELECT value FROM settings WHERE key = ?")
    .get(key) as { value: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export function setSetting(key: string, value: unknown): void {
  const v = JSON.stringify(value);
  db()
    .prepare(
      "INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .run(key, v);
}
