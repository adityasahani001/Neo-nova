"use client";

import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Server } from "lucide-react";

import { useBackendHealth } from "@/context/health-context";
import { cn, formatClockTime } from "@/lib/utils";

export function BackendStatusCard() {
  const { state, backend, errorMessage, checkedAt, refresh } = useBackendHealth();

  const statusMeta = {
    connecting: {
      label: "Checking",
      badgeClass: "border-warning/50 bg-surface-subtle text-warning",
      description: "Checking FastAPI liveness endpoint via same-origin proxy...",
    },
    connected: {
      label: "Connected",
      badgeClass: "border-success/50 bg-surface-subtle text-success",
      description: "Backend API is reachable and responding normally.",
    },
    unavailable: {
      label: "Unavailable",
      badgeClass: "border-destructive/60 bg-surface-subtle text-destructive-text",
      description: errorMessage ?? "Backend service is currently unreachable.",
    },
  }[state];

  return (
    <section
      aria-labelledby="platform-status-heading"
      className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Server className="h-3.5 w-3.5 text-pink-accent" aria-hidden="true" />
            <span>Backend Connectivity</span>
          </div>
          <h2 id="platform-status-heading" className="text-base font-semibold text-card-foreground">
            API Health &amp; Version
          </h2>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {statusMeta.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            role="status"
            aria-live="polite"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
              statusMeta.badgeClass,
            )}
          >
            {state === "connecting" && (
              <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
            )}
            {state === "connected" && (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {state === "unavailable" && (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{statusMeta.label}</span>
          </span>

          <button
            type="button"
            onClick={refresh}
            disabled={state === "connecting"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border border-primary-border px-3 py-1.5 text-xs font-semibold transition-colors",
              "bg-primary text-primary-foreground hover:border-accent-border hover:bg-accent hover:text-accent-foreground",
              "disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", state === "connecting" && "motion-safe:animate-spin")}
              aria-hidden="true"
            />
            <span>{state === "unavailable" ? "Retry" : "Refresh"}</span>
          </button>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-border/70 pt-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border/70 bg-surface-subtle px-4 py-3">
          <dt className="text-[11px] font-medium text-muted-foreground">Backend Service</dt>
          <dd className="mt-1 font-mono text-xs text-foreground">
            {backend?.service ?? (state === "connecting" ? "Checking..." : "Unavailable")}
          </dd>
        </div>

        <div className="rounded-xl border border-border/70 bg-surface-subtle px-4 py-3">
          <dt className="text-[11px] font-medium text-muted-foreground">Application Version</dt>
          <dd className="mt-1 font-mono text-xs text-foreground">
            {backend?.version ?? (state === "connecting" ? "Checking..." : "N/A")}
          </dd>
        </div>

        <div className="rounded-xl border border-border/70 bg-surface-subtle px-4 py-3">
          <dt className="text-[11px] font-medium text-muted-foreground">Last Health Check</dt>
          <dd className="mt-1 font-mono text-xs text-foreground">
            {formatClockTime(checkedAt)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
