import {
  Activity,
  AlertCircle,
  BarChart3,
  Coins,
  Cpu,
  Layers,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";

import {
  USAGE_BREAKDOWN_DIMENSIONS,
  USAGE_KPI_METRICS,
  USAGE_SERVICE_CATEGORIES,
} from "@/lib/data/usage-foundation";
import { cn } from "@/lib/utils";
import type { UsageKpiMetric, UsageKpiTone } from "@/types/usage";

const KPI_ICONS: Record<UsageKpiMetric["id"], LucideIcon> = {
  total_cost: Coins,
  total_requests: Activity,
  total_tokens: Cpu,
  avg_cost_per_request: BarChart3,
};

const TONE_CLASSES: Record<UsageKpiTone, string> = {
  gold: "text-gold-accent",
  pink: "text-pink-accent",
  sage: "text-success",
  terracotta: "text-destructive-text",
};

export function UsageDashboard() {
  return (
    <div className="nova-scroll min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <header className="border-b border-border/70 pb-4">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Usage &amp; Costs
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Centralized AI expenditure, token consumption, and budget guardrails.
          </p>
        </header>

        <section aria-labelledby="usage-kpis-heading">
          <h3 id="usage-kpis-heading" className="sr-only">
            Primary Usage Metrics
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {USAGE_KPI_METRICS.map((metric) => {
              const Icon = KPI_ICONS[metric.id];
              return (
                <article
                  key={metric.id}
                  className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {metric.label}
                    </span>
                    <Icon
                      className={cn("h-4 w-4 shrink-0", TONE_CLASSES[metric.tone])}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-3 font-mono text-2xl font-semibold tracking-tight text-foreground">
                    {metric.value}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {metric.statusText}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="usage-overview-heading"
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-dashed border-border bg-surface-subtle p-6"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-gold-accent"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3
                id="usage-overview-heading"
                className="text-sm font-semibold text-foreground"
              >
                Usage Overview
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                No usage data available. Usage will appear once AI services are connected.
              </p>
              <p className="text-[11px] text-muted-foreground">
                Usage records will be user-scoped, with platform-wide cost visibility
                restricted to administrators.
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section
            aria-labelledby="cost-breakdown-heading"
            className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Layers className="h-3.5 w-3.5 text-pink-accent" aria-hidden="true" />
              <span>Attribution</span>
            </div>
            <h3
              id="cost-breakdown-heading"
              className="mt-1 text-base font-semibold text-card-foreground"
            >
              Cost Breakdown
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              No spend records to break down yet.
            </p>

            <div className="mt-4 space-y-3 border-t border-border/70 pt-4 text-xs">
              <div>
                <p className="font-medium text-foreground">Planned Dimensions</p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {USAGE_BREAKDOWN_DIMENSIONS.map((d) => d.label).join(" · ")}
                </p>
              </div>
              <div>
                <p className="font-medium text-foreground">Tracked API Services</p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {USAGE_SERVICE_CATEGORIES.map((s) => s.label).join(" · ")}
                </p>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="budget-limits-heading"
            className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <ShieldAlert
                  className="h-3.5 w-3.5 text-destructive-text"
                  aria-hidden="true"
                />
                <span>Spending Guardrails</span>
              </div>
              <span className="text-[11px] font-medium text-destructive-text">
                Not configured
              </span>
            </div>

            <h3
              id="budget-limits-heading"
              className="mt-1 text-base font-semibold text-card-foreground"
            >
              Budget &amp; Limits
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Budget caps and usage alerts activate once database persistence and LLM
              telemetry are enabled.
            </p>

            <ul className="mt-4 space-y-1.5 border-t border-border/70 pt-4 text-xs text-muted-foreground">
              <li>• Daily, monthly, and provider-specific expenditure caps</li>
              <li>• Per-user quotas and bounded agent execution budgets</li>
              <li>• Soft warning thresholds and automated enforcement policies</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
