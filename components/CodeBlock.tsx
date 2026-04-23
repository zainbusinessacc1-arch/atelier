"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import hljs from "highlight.js/lib/common";

export function CodeBlock({
  code,
  language,
}: {
  code: string;
  language?: string;
}) {
  const [copied, setCopied] = useState(false);

  const html = (() => {
    try {
      if (language && hljs.getLanguage(language)) {
        return hljs.highlight(code, { language, ignoreIllegals: true }).value;
      }
      return hljs.highlightAuto(code).value;
    } catch {
      return escapeHtml(code);
    }
  })();

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="group relative my-3 overflow-hidden rounded-lg border border-border-soft bg-[#0f0f13]">
      <div className="flex items-center justify-between border-b border-border-soft px-3 py-1.5 text-[11px] text-fg-muted">
        <span className="font-mono tracking-wide">{language ?? "text"}</span>
        <button
          onClick={onCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-fg-muted transition-colors hover:bg-bg-hover hover:text-fg"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-accent-ring" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" /> Copy
            </>
          )}
        </button>
      </div>
      <pre className="!m-0 !bg-transparent !p-3 text-[12.5px] leading-relaxed">
        <code
          className={`hljs language-${language ?? "plaintext"}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </pre>
    </div>
  );
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
