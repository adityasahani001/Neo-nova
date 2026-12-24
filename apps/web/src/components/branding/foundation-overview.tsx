import { Blocks, Compass, ShieldCheck } from "lucide-react";

const PLANNED_MODULES = [
  {
    name: "NOVA Chat",
    summary: "Multi-LLM conversational workspace with streaming responses.",
    phase: "Phase 3",
  },
  {
    name: "NOVA Playground",
    summary: "Model routing controls and prompt experimentation.",
    phase: "Phase 3",
  },
  {
    name: "NOVA Knowledge",
    summary: "Document ingestion, hybrid RAG, and citation-grounded answers.",
    phase: "Phase 4",
  },
  {
    name: "NOVA Research",
    summary: "Real-time web research and multi-source synthesis.",
    phase: "Phase 5",
  },
  {
    name: "NOVA Agents",
    summary: "Stateful LangGraph workflows with bounded tool execution.",
    phase: "Phase 5",
  },
  {
    name: "NOVA Memory",
    summary: "Persistent cross-thread user context and summarization.",
    phase: "Phase 5",
  },
  {
    name: "NOVA Connect",
    summary: "Allowlisted Model Context Protocol (MCP) tool integrations.",
    phase: "Phase 5",
  },
  {
    name: "NOVA Analytics",
    summary: "Token, latency, cost telemetry, and AI evaluation tracking.",
    phase: "Phase 5",
  },
] as const;

export function FoundationOverview() {
  return (
    <div className="space-y-6">
      <section
        aria-labelledby="foundation-architecture-heading"
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        <h2 id="foundation-architecture-heading" className="sr-only">
          Foundation Architecture Overview
        </h2>

        <article className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Integration Pattern</span>
          </div>
          <h3 className="mt-2 text-base font-semibold text-card-foreground">
            Same-Origin API Proxy
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Browser status checks call the Next.js route handler at{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-accent">
              /api/health
            </code>
            , which forwards validated server-side requests to the FastAPI backend liveness
            endpoint.
          </p>
        </article>

        <article className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
            <span>Current Milestone</span>
          </div>
          <h3 className="mt-2 text-base font-semibold text-card-foreground">
            Phase 2.2 — Core Foundation
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Database persistence, authentication, multi-LLM routing, RAG pipelines, and
            agentic workflows remain intentionally deferred to Phases 2.5–5.
          </p>
        </article>
      </section>

      <section
        aria-labelledby="planned-modules-heading"
        className="rounded-xl border border-border bg-card p-6 shadow-sm"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Blocks className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 id="planned-modules-heading" className="text-base font-semibold text-card-foreground">
              Planned Platform Modules
            </h2>
          </div>
          <span className="text-xs text-muted-foreground">
            Modular monolith roadmap (Phases 3–5)
          </span>
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLANNED_MODULES.map((mod) => (
            <li
              key={mod.name}
              className="flex flex-col justify-between rounded-lg border border-border/70 bg-muted/50 p-3.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{mod.name}</span>
                  <span className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    {mod.phase}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {mod.summary}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
