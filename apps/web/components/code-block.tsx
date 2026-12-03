"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CodeBlockProps {
  code: string;
  language?: string;
  compact?: boolean;
}

function highlight(code: string) {
  return code.split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:true|false|null)\b|\b\d+\b)/g).map((part, index) => {
    const isString = part.startsWith('"') || part.startsWith("'");
    const isLiteral = part === "true" || part === "false" || part === "null";
    const color = isString ? "text-emerald-300" : isLiteral ? "text-amber-300" : "text-blue-300";
    return isString || isLiteral ? <span key={index} className={color}>{part}</span> : part;
  });
}

export function CodeBlock({ code, language = "bash", compact = false }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setCopyError("");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setCopyError("Clipboard unavailable. Select and copy the code manually.");
    }
  }

  return (
    <div className={`nx-code relative overflow-hidden rounded-xl ${compact ? "" : "mt-5"}`}>
      <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-2.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">{language}</span>
        <button type="button" onClick={copyCode} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Copy code">
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="nx-scrollbar overflow-x-auto p-4 font-mono text-xs leading-6 text-[var(--nx-text-primary)] sm:p-5"><code>{highlight(code)}</code></pre>
      {copyError && <p role="status" className="border-t border-slate-200/70 px-4 py-2 text-xs text-amber-300">{copyError}</p>}
      {copied && <span role="status" className="sr-only">Code copied to clipboard.</span>}
    </div>
  );
}
