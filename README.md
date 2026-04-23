# Atelier

> A local-first creative AI workspace powered by the Quatarly API.

Atelier is a minimal, modern desktop-class web app that feels like a creative operating system built around the [Quatarly API](https://api.quatarly.cloud) (OpenAI-compatible Claude access). It runs entirely on your machine — no backend services, no cloud database. Conversations, API keys, canvas docs, and files live in a local SQLite file on disk.

- **Streaming chat** with markdown, code blocks, copy buttons
- **Split workspace**: chat on the left, editable canvas on the right (with version history + export)
- **Bring-your-own Quatarly API key** — stored locally, never committed, never exposed to the client
- **Model control**: Haiku / Sonnet / Opus, temperature + max tokens per conversation
- **Model auto-router**: simple explainable heuristic picks a tier based on the prompt
- **Presets**: Default · Writer · Coder · Strategist · Researcher
- **File context**: `.txt`, `.md`, `.pdf`, `.json`, source files — injected automatically
- **Command palette** (⌘K), keyboard shortcuts, dark mode by default
- **V2 architecture scaffolding** in place: multi-agent (writer / critic / planner), tool-use, model router
- **Token + cost meter** per conversation

## Architecture overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Next.js 14 (App Router)                │
│                                                             │
│   app/                   Client UI + server route handlers  │
│     page.tsx             Workspace shell                    │
│     api/chat             Streaming /api/chat (SSE)          │
│     api/conversations    CRUD conversations & messages      │
│     api/canvas           CRUD canvas docs + versions        │
│     api/files            Upload & parse attachments         │
│     api/settings         Local settings + API key           │
│                                                             │
│   components/            React UI (Tailwind, dark theme)    │
│     Workspace.tsx        Shell, hotkeys, boot               │
│     ChatPanel.tsx        Streaming chat UI                  │
│     CanvasPanel.tsx      Editable markdown canvas           │
│     CommandPalette.tsx   ⌘K palette                         │
│     SettingsModal.tsx    API key + defaults                 │
│     ...                                                     │
│                                                             │
│   lib/                   Server + shared code               │
│     db.ts                SQLite (better-sqlite3) + WAL      │
│     repo.ts              Typed repository functions         │
│     llm.ts               Quatarly fetch client              │
│     streaming.ts         SSE framing                        │
│     models.ts            Model registry + pricing           │
│     router.ts            Model auto-router (v2 ready)       │
│     presets.ts           System prompt presets              │
│     tokens.ts            Estimation + formatting            │
│     agents/              Writer / Critic / Planner + orchestrator │
│     tools/               File-analysis (live), web-search & code-exec (stubs)│
│     store.ts             Zustand client store              │
│     hooks/useChat.ts     Streaming chat hook                │
│                                                             │
│   data/atelier.sqlite    Local DB (gitignored)              │
└─────────────────────────────────────────────────────────────┘
```

The Quatarly API key never crosses the browser — the client calls our own Next.js routes, and the server injects the key from local SQLite into outbound `https://api.quatarly.cloud/v1/chat/completions` requests.

## Folder structure

```
atelier/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   └── api/
│       ├── chat/route.ts
│       ├── conversations/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── canvas/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── files/route.ts
│       ├── models/route.ts
│       └── settings/route.ts
├── components/
│   ├── Workspace.tsx
│   ├── Sidebar.tsx
│   ├── ChatPanel.tsx
│   ├── Composer.tsx
│   ├── MessageBubble.tsx
│   ├── MarkdownRenderer.tsx
│   ├── CodeBlock.tsx
│   ├── ModelControls.tsx
│   ├── TokenMeter.tsx
│   ├── CanvasPanel.tsx
│   ├── SettingsModal.tsx
│   ├── CommandPalette.tsx
│   └── ui/{Button,Modal}.tsx
├── lib/
│   ├── db.ts
│   ├── repo.ts
│   ├── api.ts
│   ├── llm.ts
│   ├── streaming.ts
│   ├── models.ts
│   ├── presets.ts
│   ├── router.ts
│   ├── tokens.ts
│   ├── store.ts
│   ├── hooks/
│   │   ├── useChat.ts
│   │   └── useHotkeys.ts
│   ├── agents/
│   │   ├── types.ts
│   │   ├── base.ts
│   │   └── index.ts
│   └── tools/
│       ├── types.ts
│       ├── file-analysis.ts
│       ├── web-search.ts
│       ├── code-exec.ts
│       └── index.ts
├── data/                         (gitignored; SQLite lives here)
├── tailwind.config.ts
├── next.config.mjs
├── tsconfig.json
├── package.json
└── README.md
```

## Setup (step-by-step)

**Requirements:** Node.js ≥ 20, npm ≥ 10. (`better-sqlite3` compiles on first install; Linux users may need `build-essential` / Windows users the VS Build Tools.)

```bash
# 1. Clone
git clone https://github.com/zainbusinessacc1-arch/atelier.git
cd atelier

# 2. Install
npm install

# 3. Run
npm run dev
# → http://localhost:3000
```

On first launch, the Settings modal opens automatically. Paste your Quatarly API key (e.g. `qua_…`) and hit Save. The key is written only to `data/atelier.sqlite` — it is **never** committed, logged, or sent to the browser.

### Production

```bash
npm run build
npm start
```

### Environment variables (all optional)

| Variable             | Purpose                                                                 |
|----------------------|-------------------------------------------------------------------------|
| `QUATARLY_API_KEY`   | Fallback API key when none is stored locally.                            |
| `QUATARLY_BASE_URL`  | Override the API host (default `https://api.quatarly.cloud`).            |
| `ATELIER_DB_PATH`    | Override the SQLite file location. Default: `./data/atelier.sqlite`.     |

## How to use

- **Chat** — type and press **Enter** (Shift+Enter for newline).
- **Split workspace** — press **⌘J** (Ctrl+J on Windows/Linux) to toggle the canvas. Click **"Send to canvas →"** under any assistant reply to drop it into the editor.
- **Canvas** — edit markdown; autosaves. Hit the save icon to create a version snapshot. Use the clock icon to browse & restore versions. Export any doc as `.md`.
- **Attach files** — click the paperclip in the composer, or drop files there. They are parsed locally and prepended to context.
- **Command palette** — **⌘K** for everything: new conversation, switch model, change preset, toggle auto-route, open settings.
- **Shortcuts**
  - `Enter` send · `Shift+Enter` newline
  - `⌘K` command palette · `⌘N` new conversation · `⌘,` settings · `⌘J` toggle canvas · `Esc` close modals

## How to extend

### Add a new preset
`lib/presets.ts` — append to `PRESETS`. Shows up immediately in the dropdown and command palette.

### Register a new model
`lib/models.ts` — append to `MODELS`. Provide the `id`, `tier`, context window, max output, and pricing. The UI, router, and settings all key off this registry.

### Plug in the model router
`lib/router.ts` — the default heuristic uses prompt length, signal keywords, and attachment size. Replace `routeModel` with a small Haiku call that classifies the prompt if you want learned routing. The router is only consulted when the user enables **Auto-route** (toggle in the header or via ⌘K).

### Add a tool
`lib/tools/` — implement `Tool<I, O>` and register it in `lib/tools/index.ts`. The structured schema follows the OpenAI function-calling shape (what Quatarly accepts), so you can drop `toolDefinitions()` straight into the `tools` field of the `/v1/chat/completions` body when you wire tool_use into `app/api/chat/route.ts`.

Example shipped:
- `file_analysis` — lexical search over the current conversation's attachments (live).
- `web_search` — schema defined; plug in a provider (Tavily, Brave, Exa).
- `code_exec` — schema defined; plug in a sandbox runner.

### Add an agent
`lib/agents/` — call `makeAgent({ id, label, preferredTier, systemPrompt })`. The shipped orchestrator `writeAndCritique()` demonstrates agent-to-agent handoff with shared memory. Wire agents to UI triggers (e.g. a canvas "Refine" button, or a `/refine` slash-command) as a next step.

### Where data lives
Everything is in one SQLite file (`data/atelier.sqlite`):

- `settings` (API key, defaults)
- `conversations` + `messages`
- `attachments` (parsed text only; originals aren't kept)
- `canvas_docs` + `canvas_versions`

Back up by copying that file. Delete it to reset.

## Security

- The API key is read server-side only (`lib/llm.ts`). It is never serialized into HTML, never returned to the client, and the `GET /api/settings` endpoint only discloses a boolean `hasApiKey`.
- SQLite uses WAL mode and foreign keys; conversation deletes cascade to messages, attachments, and canvas docs.
- File uploads are capped at 2 MB and parsed to text server-side. Binary files are not kept.
- No outbound calls are made except to `api.quatarly.cloud` (or the host set via `QUATARLY_BASE_URL`).

## Roadmap (v2 architecture ready)

- **Multi-agent orchestration UI** — trigger `writer → critic → planner` pipelines from the canvas (framework in `lib/agents/`).
- **Tool-use loop** — pass `toolDefinitions()` in the `tools` field of the chat completions body and execute returned tool calls (framework in `lib/tools/`).
- **Semantic memory** — swap `file_analysis` from lexical to embedding-backed (sqlite-vec or similar).
- **Command palette actions** — extend with per-conversation actions (rename, fork, summarize).
- **Theming** — a `theme` setting field exists; wire additional palettes beyond dark.
- **Export as PDF** — extend `CanvasPanel.onExport` to render via a headless browser.

## License

MIT.
