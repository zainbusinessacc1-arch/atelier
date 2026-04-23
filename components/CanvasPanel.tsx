"use client";

import {
  Clock,
  Download,
  FileText,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface CanvasDoc {
  id: string;
  conversation_id: string | null;
  title: string;
  content: string;
  updated_at: number;
}

interface Version {
  id: string;
  label: string | null;
  content: string;
  created_at: number;
}

export interface CanvasHandle {
  sendFromChat: (content: string) => Promise<void>;
}

interface Props {
  innerRef?: React.MutableRefObject<CanvasHandle | null>;
}

export function CanvasPanel({ innerRef }: Props) {
  const activeId = useStore((s) => s.activeConversationId);
  const [docs, setDocs] = useState<CanvasDoc[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [versions, setVersions] = useState<Version[]>([]);
  const [preview, setPreview] = useState<"split" | "preview" | "edit">("split");
  const [dirty, setDirty] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const loadDocs = useCallback(async () => {
    if (!activeId) {
      setDocs([]);
      setActiveDocId(null);
      return;
    }
    const res = await fetch(
      `/api/canvas?conversationId=${encodeURIComponent(activeId)}`,
      { cache: "no-store" },
    );
    const data = (await res.json()) as { docs: CanvasDoc[] };
    setDocs(data.docs);
    if (!activeDocId && data.docs.length) setActiveDocId(data.docs[0].id);
    else if (activeDocId && !data.docs.find((d) => d.id === activeDocId))
      setActiveDocId(data.docs[0]?.id ?? null);
  }, [activeId, activeDocId]);

  const loadDoc = useCallback(async (id: string) => {
    const res = await fetch(`/api/canvas/${id}`, { cache: "no-store" });
    const data = (await res.json()) as { doc: CanvasDoc; versions: Version[] };
    setTitle(data.doc.title);
    setContent(data.doc.content);
    setVersions(data.versions);
    setDirty(false);
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  useEffect(() => {
    if (activeDocId) loadDoc(activeDocId);
    else {
      setTitle("");
      setContent("");
      setVersions([]);
    }
  }, [activeDocId, loadDoc]);

  // Debounced autosave.
  useEffect(() => {
    if (!activeDocId || !dirty) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      await fetch(`/api/canvas/${activeDocId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      setDirty(false);
      await loadDocs();
    }, 500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [activeDocId, title, content, dirty, loadDocs]);

  const onNew = async () => {
    const res = await fetch("/api/canvas", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        conversationId: activeId,
        title: "Untitled",
      }),
    });
    const data = (await res.json()) as { doc: CanvasDoc };
    await loadDocs();
    setActiveDocId(data.doc.id);
  };

  const onDelete = async () => {
    if (!activeDocId) return;
    if (!confirm("Delete this canvas doc?")) return;
    await fetch(`/api/canvas/${activeDocId}`, { method: "DELETE" });
    setActiveDocId(null);
    await loadDocs();
  };

  const onSnapshot = async () => {
    if (!activeDocId) return;
    await fetch(`/api/canvas/${activeDocId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content, snapshot: true, label: "manual snapshot" }),
    });
    await loadDoc(activeDocId);
  };

  const onRestore = async (v: Version) => {
    if (!activeDocId) return;
    setContent(v.content);
    setDirty(true);
    await fetch(`/api/canvas/${activeDocId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        content: v.content,
        snapshot: true,
        label: `restore → ${new Date(v.created_at).toLocaleString()}`,
      }),
    });
    await loadDoc(activeDocId);
  };

  const onExport = () => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "atelier").replace(/[^a-z0-9-_]+/gi, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!innerRef) return;
    innerRef.current = {
      async sendFromChat(chunk: string) {
        // Create a doc if none exists for this conversation.
        let docId = activeDocId;
        if (!docId) {
          const res = await fetch("/api/canvas", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              conversationId: activeId,
              title: "From chat",
              content: chunk,
            }),
          });
          const data = (await res.json()) as { doc: CanvasDoc };
          await loadDocs();
          setActiveDocId(data.doc.id);
          docId = data.doc.id;
          return;
        }
        const next = (content ? content + "\n\n---\n\n" : "") + chunk;
        setContent(next);
        setDirty(true);
      },
    };
  }, [innerRef, activeDocId, activeId, content, loadDocs]);

  const activeVersion = useMemo(
    () => versions[0],
    [versions],
  );

  return (
    <aside className="flex h-full w-[46%] min-w-[380px] max-w-[720px] flex-col border-l border-border-soft bg-bg-soft">
      <header className="flex items-center gap-2 border-b border-border-soft px-3 py-2">
        <FileText className="h-3.5 w-3.5 text-fg-muted" />
        <select
          value={activeDocId ?? ""}
          onChange={(e) => setActiveDocId(e.target.value || null)}
          className="h-7 flex-1 rounded-md border border-border bg-bg-panel px-2 text-[12px] text-fg focus:border-accent/50 focus:outline-none"
        >
          <option value="">— no doc —</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </select>
        <button
          onClick={onNew}
          className="rounded-md p-1 text-fg-muted hover:bg-bg-hover hover:text-fg"
          title="New doc"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={onExport}
          disabled={!activeDocId}
          className="rounded-md p-1 text-fg-muted hover:bg-bg-hover hover:text-fg disabled:opacity-40"
          title="Export as Markdown"
        >
          <Download className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => setShowHistory((v) => !v)}
          disabled={!activeDocId}
          className={`rounded-md p-1 hover:bg-bg-hover disabled:opacity-40 ${
            showHistory ? "text-accent-ring" : "text-fg-muted hover:text-fg"
          }`}
          title="Version history"
        >
          <Clock className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={onSnapshot}
          disabled={!activeDocId}
          className="rounded-md p-1 text-fg-muted hover:bg-bg-hover hover:text-fg disabled:opacity-40"
          title="Snapshot current"
        >
          <Save className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={onDelete}
          disabled={!activeDocId}
          className="rounded-md p-1 text-fg-muted hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
          title="Delete doc"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </header>

      {activeDocId ? (
        <>
          <div className="border-b border-border-soft px-3 py-2">
            <input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              placeholder="Untitled"
              className="w-full bg-transparent text-[14px] font-medium text-fg focus:outline-none"
            />
            <div className="mt-0.5 flex items-center gap-2 text-[10px] text-fg-dim">
              <button
                onClick={() => setPreview("edit")}
                className={preview === "edit" ? "text-accent-ring" : ""}
              >
                edit
              </button>
              <span>·</span>
              <button
                onClick={() => setPreview("split")}
                className={preview === "split" ? "text-accent-ring" : ""}
              >
                split
              </button>
              <span>·</span>
              <button
                onClick={() => setPreview("preview")}
                className={preview === "preview" ? "text-accent-ring" : ""}
              >
                preview
              </button>
              <span className="ml-auto text-fg-dim">
                {dirty ? "saving…" : activeVersion ? "saved" : "new"}
              </span>
            </div>
          </div>

          <div className="flex min-h-0 flex-1">
            {preview !== "preview" && (
              <textarea
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setDirty(true);
                }}
                spellCheck={false}
                placeholder="Write freely. Paste from chat via the ‘Send to canvas’ button on any Claude reply."
                className={`h-full min-h-0 flex-1 resize-none bg-bg px-4 py-4 font-mono text-[13px] leading-relaxed text-fg placeholder:text-fg-dim focus:outline-none ${
                  preview === "split" ? "border-r border-border-soft" : ""
                }`}
              />
            )}
            {preview !== "edit" && (
              <div className="h-full min-h-0 flex-1 overflow-y-auto px-5 py-4">
                {content ? (
                  <MarkdownRenderer content={content} />
                ) : (
                  <div className="text-[12px] text-fg-dim italic">Nothing to preview.</div>
                )}
              </div>
            )}
          </div>

          {showHistory && (
            <div className="max-h-[40%] overflow-y-auto border-t border-border-soft bg-bg-panel">
              <div className="px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-fg-dim">
                Version history
              </div>
              {versions.length === 0 && (
                <div className="px-4 pb-3 text-[12px] text-fg-dim">
                  No snapshots yet. Hit the save icon to snapshot.
                </div>
              )}
              <ul className="divide-y divide-border-soft">
                {versions.map((v) => (
                  <li key={v.id} className="flex items-center gap-2 px-3 py-2 text-[12px]">
                    <div className="flex-1 truncate">
                      <div className="text-fg">
                        {v.label ?? "snapshot"}
                      </div>
                      <div className="text-[10px] text-fg-dim">
                        {new Date(v.created_at).toLocaleString()}
                      </div>
                    </div>
                    <button
                      onClick={() => onRestore(v)}
                      className="rounded-md border border-border bg-bg-raised px-2 py-0.5 text-[11px] text-fg-muted hover:text-fg"
                    >
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-center px-8">
          <FileText className="h-6 w-6 text-fg-dim" />
          <div className="text-[13px] text-fg-muted">
            Canvas is your editable workspace.
          </div>
          <div className="text-[11px] text-fg-dim">
            Click <Plus className="inline h-3 w-3" /> to start a doc, or send a
            Claude reply here via "Send to canvas".
          </div>
          <button
            onClick={onNew}
            className="rounded-md border border-border bg-bg-raised px-3 py-1.5 text-[12px] text-fg hover:bg-bg-hover"
            disabled={!activeId}
          >
            New doc
          </button>
        </div>
      )}
    </aside>
  );
}
