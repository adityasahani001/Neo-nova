"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, Terminal } from "lucide-react";

import { cn, copyTextToClipboard } from "@/lib/utils";

interface CodeBlockProps {
  code: string;
  language?: string;
}

type CopyStatus = "idle" | "copied" | "error";

function sanitizeLanguageLabel(rawLanguage?: string): string {
  if (!rawLanguage) return "text";
  const match = /^[a-zA-Z0-9_+-]+$/.exec(rawLanguage.trim());
  return match ? rawLanguage.trim().toLowerCase() : "text";
}

export function CodeBlock({ code, language }: CodeBlockProps) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const label = sanitizeLanguageLabel(language);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(code);
    setCopyStatus(ok ? "copied" : "error");
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setCopyStatus("idle");
    }, 2200);
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-surface-subtle shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-3 py-1.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-muted-foreground">
          <Terminal className="h-3 w-3 text-warm-accent" aria-hidden="true" />
          <span>{label}</span>
        </span>

        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={
            copyStatus === "copied"
              ? "Code copied to clipboard"
              : copyStatus === "error"
                ? "Unable to copy code"
                : "Copy code to clipboard"
          }
          className={cn(
            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors",
            copyStatus === "error"
              ? "border-destructive/60 bg-muted text-destructive-text"
              : "border-border bg-secondary text-secondary-foreground hover:bg-surface-hover",
          )}
        >
          {copyStatus === "copied" && (
            <>
              <Check className="h-3 w-3 text-success" aria-hidden="true" />
              <span>Copied</span>
            </>
          )}
          {copyStatus === "error" && (
            <>
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              <span>Copy failed</span>
            </>
          )}
          {copyStatus === "idle" && (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre className="nova-scroll overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-foreground">
        <code>{code}</code>
      </pre>
      <span className="sr-only" aria-live="polite">
        {copyStatus === "copied"
          ? `${label} code copied to clipboard.`
          : copyStatus === "error"
            ? `Unable to copy ${label} code to clipboard.`
            : ""}
      </span>
    </div>
  );
}
