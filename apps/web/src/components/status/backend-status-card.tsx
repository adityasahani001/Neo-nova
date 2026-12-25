"use client";

import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Server } from "lucide-react";

import { useBackendHealth } from "@/context/health-context";
import { cn, formatClockTime } from "@/lib/utils";

export function BackendStatusCard() {
  const { state, backend, errorMessage, checkedAt, refresh } = useBackendHealth();

  const statusMeta = {
    connecting: {
      label: "Connecting",
      badgeClass: "border-warning/50 bg-muted text-warning",
      description: "Checking FastAPI liveness endpoint via same-origin proxy...",
    },
    connected: {
      label: "Connected",
      badgeClass: "border-success/50 bg-muted text-success",
      description:
        "Backend liveness API is reachable and responding normally (AI inference arrives in Phase 3).",
    },
    unavailable: {
      label: "Backend unavailable",
      badgeClass: "border-destructive/60 bg-muted text-destructive-text",
      description: errorMessage ?? "Backend service is currently unreachable.",
    },
  }[state];

  return (
    <section
      aria-labelledby="platform-status-heading"
      className="rounded-2xl border border-border bg-card p-6 shadow-xs"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <Server className="h-3.5 w-3.5 text-warm-accent" aria-hidden="true" />
            <span>Platform Status</span>
          </div>
          <h2 id="platform-status-heading" className="text-lg font-semibold text-card-foreground">
            Backend Service Connectivity
          </h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {statusMeta.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            role="status"
            aria-live="polite"
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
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
              "inline-flex items-center gap-2 rounded-lg border border-primary-border px-3.5 py-2 text-xs font-semibold transition-colors",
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

      <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-3">
        <div className="rounded-xl border border-border/70 bg-muted/60 px-4 py-3">
          <dt className="text-xs font-medium text-muted-foreground">Backend Service</dt>
          <dd className="mt-1 font-mono text-sm text-foreground">
            {backend?.service ?? (state === "connecting" ? "Checking..." : "Unavailable")}
          </dd>
        </div>

        <div className="rounded-xl border border-border/70 bg-muted/60 px-4 py-3">
          <dt className="text-xs font-medium text-muted-foreground">API Version</dt>
          <dd className="mt-1 font-mono text-sm text-foreground">
            {backend?.version ?? (state === "connecting" ? "Checking..." : "N/A")}
          </dd>
        </div>

        <div className="rounded-xl border border-border/70 bg-muted/60 px-4 py-3">
          <dt className="text-xs font-medium text-muted-foreground">Last Checked</dt>
          <dd className="mt-1 font-mono text-sm text-foreground">
            {formatClockTime(checkedAt)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
