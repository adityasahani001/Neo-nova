"use client";

import { AlertTriangle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";

import { useBackendHealth } from "@/context/health-context";
import { cn, formatClockTime } from "@/lib/utils";

export function BackendStatusPill() {
  const { state, backend, errorMessage, checkedAt, refresh } = useBackendHealth();

  const meta = {
    connecting: {
      label: "Checking API",
      classes: "border-warning/60 bg-muted text-warning",
    },
    connected: {
      label: "API Connected",
      classes: "border-success/60 bg-muted text-success",
    },
    unavailable: {
      label: "API Unavailable",
      classes: "border-destructive/60 bg-muted text-destructive-text",
    },
  }[state];

  const tooltip =
    state === "connected" && backend
      ? `${backend.service} (${backend.version}) · Checked ${formatClockTime(checkedAt)} · Click to refresh`
      : state === "unavailable"
        ? `${errorMessage ?? "Backend unreachable"} · Click to retry`
        : "Checking FastAPI /api/v1/health via /api/health...";

  return (
    <button
      type="button"
      onClick={refresh}
      disabled={state === "connecting"}
      role="status"
      aria-live="polite"
      title={tooltip}
      aria-label={`${meta.label}. ${state === "unavailable" ? "Retry" : "Refresh"} backend API health check`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
        "hover:bg-surface-hover disabled:cursor-wait disabled:opacity-80",
        meta.classes,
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
      <span className="hidden sm:inline">{meta.label}</span>
      <span className="sm:hidden">
        {state === "connected" ? "API OK" : state === "connecting" ? "API..." : "API Off"}
      </span>
      {state === "unavailable" && (
        <RefreshCw className="h-3 w-3 opacity-85" aria-hidden="true" />
      )}
    </button>
  );
}
