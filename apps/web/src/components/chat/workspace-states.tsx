"use client";

import Link from "next/link";
import { AlertTriangle, MessageSquareDashed, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export function MessageLoadingState({ label = "Preparing workspace response..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-border bg-card p-5 shadow-xs"
    >
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-accent motion-safe:animate-pulse" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <div className="mt-3 space-y-2.5" aria-hidden="true">
        <div className="h-3 w-3/4 rounded bg-muted motion-safe:animate-pulse" />
        <div className="h-3 w-full rounded bg-muted motion-safe:animate-pulse" />
        <div className="h-3 w-2/3 rounded bg-muted motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

interface WorkspaceErrorBannerProps {
  title: string;
  message: string;
  onRetry?: () => void;
  retryDisabled?: boolean;
}

export function WorkspaceErrorBanner({
  title,
  message,
  onRetry,
  retryDisabled = false,
}: WorkspaceErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-destructive/60 bg-card px-4 py-3 text-card-foreground shadow-xs sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-destructive-text"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-destructive-text">{title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{message}</p>
        </div>
      </div>

      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={retryDisabled}
          className="self-start sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      )}
    </div>
  );
}

interface EmptyConversationStateProps {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}

export function EmptyConversationState({
  title,
  description,
  actionHref = "/chat",
  actionLabel = "Return to NOVA Chat",
}: EmptyConversationStateProps) {
  return (
    <div className="mx-auto my-auto flex max-w-md flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center shadow-xs">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary text-warm-accent">
        <MessageSquareDashed className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      <Link
        href={actionHref}
        className="mt-5 inline-flex h-9 items-center justify-center rounded-lg border border-primary-border bg-primary px-4 text-xs font-semibold text-primary-foreground no-underline transition-colors hover:border-accent-border hover:bg-accent hover:text-accent-foreground"
      >
        {actionLabel}
      </Link>
    </div>
  );
}
