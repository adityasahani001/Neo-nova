"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, Sparkles, UserRound } from "lucide-react";

import { MarkdownContent } from "@/components/chat/markdown-content";
import { Badge } from "@/components/ui/badge";
import { cn, copyTextToClipboard, formatShortDate } from "@/lib/utils";
import type { ChatMessage } from "@/types/chat";

interface MessageItemProps {
  message: ChatMessage;
}

type CopyStatus = "idle" | "copied" | "error";

export function MessageItem({ message }: MessageItemProps) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isUser = message.role === "user";

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(message.content);
    setCopyStatus(ok ? "copied" : "error");
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setCopyStatus("idle");
    }, 2200);
  };

  return (
    <article
      aria-label={isUser ? "User preview message" : "Assistant preview message"}
      className={cn("flex min-w-0 flex-col gap-2", isUser ? "items-end" : "items-start")}
    >
      <div
        className={cn(
          "flex w-full min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs text-muted-foreground",
          isUser && "max-w-full flex-row-reverse sm:max-w-2xl",
        )}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-border",
              isUser
                ? "bg-user-bubble text-user-bubble-foreground"
                : "bg-secondary text-warm-accent",
            )}
          >
            {isUser ? (
              <UserRound className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
          </span>

          <span className="font-medium text-foreground">
            {isUser ? "You" : "NEO NOVA"}
          </span>

          {message.modelLabel && (
            <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
              {message.modelLabel}
            </Badge>
          )}

          {message.isPreview && (
            <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
              Preview Data
            </Badge>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <time dateTime={message.createdAt} className="font-mono text-[11px]">
            {formatShortDate(message.createdAt)}
          </time>
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={
              copyStatus === "copied"
                ? "Message copied to clipboard"
                : copyStatus === "error"
                  ? "Unable to copy message"
                  : "Copy message text"
            }
            className={cn(
              "inline-flex items-center gap-1 rounded-md border border-transparent px-1.5 py-0.5 text-[11px] transition-colors",
              copyStatus === "error"
                ? "border-destructive/50 text-destructive-text"
                : "text-muted-foreground hover:border-border hover:bg-surface-hover hover:text-foreground",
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
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div
        className={cn(
          "min-w-0 rounded-2xl border px-4 py-3.5 shadow-xs",
          isUser
            ? "max-w-full border-border bg-user-bubble text-user-bubble-foreground sm:max-w-2xl"
            : "w-full border-border bg-card text-card-foreground",
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-relaxed">
            {message.content}
          </p>
        ) : (
          <MarkdownContent content={message.content} />
        )}
      </div>

      <span className="sr-only" aria-live="polite">
        {copyStatus === "copied"
          ? "Message copied to clipboard."
          : copyStatus === "error"
            ? "Unable to copy message to clipboard."
            : ""}
      </span>
    </article>
  );
}
