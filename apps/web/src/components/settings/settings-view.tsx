"use client";

import { Blocks, Cpu, Moon, Palette, Shield, Sun } from "lucide-react";

import { BackendStatusCard } from "@/components/status/backend-status-card";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/context/theme-context";
import { useWorkspacePreferences } from "@/context/workspace-preferences-context";
import { PREVIEW_MODELS } from "@/lib/data/models";
import { NOVA_MODULES } from "@/lib/data/modules";
import { cn } from "@/lib/utils";

export function SettingsView() {
  const { theme, setTheme } = useTheme();
  const { selectedModelId, setSelectedModelId } = useWorkspacePreferences();

  return (
    <div className="nova-scroll min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <header className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Workspace Settings &amp; Diagnostics
            </h2>
            <Badge variant="accent">Phase 2.4 Foundation</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Configure local visual preferences and verify same-origin connectivity to the
            FastAPI backend. Database persistence (Phase 2.5) and authentication (Phase 2.6)
            arrive in upcoming milestones.
          </p>
        </header>

        <section
          aria-labelledby="appearance-heading"
          className="rounded-2xl border border-border bg-card p-6 shadow-xs"
        >
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <Palette className="h-3.5 w-3.5 text-warm-accent" aria-hidden="true" />
            <span>Appearance</span>
          </div>
          <h3 id="appearance-heading" className="mt-1.5 text-base font-semibold text-card-foreground">
            Warm Workspace Theme
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Choose between Espresso Dark (default) and Warm Ivory Light. Preference is stored
            locally in your browser when available.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setTheme("dark")}
              aria-pressed={theme === "dark"}
              className={cn(
                "flex items-center justify-between rounded-xl border p-4 text-left transition-colors",
                theme === "dark"
                  ? "border-primary-border bg-secondary text-foreground shadow-xs"
                  : "border-border bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground",
              )}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-[#241c19] text-[#f4c2c2]">
                  <Moon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Espresso Dark</p>
                  <p className="text-xs text-muted-foreground">Default cocoa &amp; soft pink</p>
                </div>
              </div>
              {theme === "dark" && <Badge variant="primary">Active</Badge>}
            </button>

            <button
              type="button"
              onClick={() => setTheme("light")}
              aria-pressed={theme === "light"}
              className={cn(
                "flex items-center justify-between rounded-xl border p-4 text-left transition-colors",
                theme === "light"
                  ? "border-primary-border bg-secondary text-foreground shadow-xs"
                  : "border-border bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground",
              )}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-[#fff8ee] text-[#6f4c34]">
                  <Sun className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Warm Ivory Light</p>
                  <p className="text-xs text-muted-foreground">High-contrast cream &amp; espresso</p>
                </div>
              </div>
              {theme === "light" && <Badge variant="primary">Active</Badge>}
            </button>
          </div>
        </section>

        <section
          aria-labelledby="default-model-heading"
          className="rounded-2xl border border-border bg-card p-6 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <Cpu className="h-3.5 w-3.5 text-warm-accent" aria-hidden="true" />
              <span>Model Routing Preview</span>
            </div>
            <Badge variant="accent">Phase 3</Badge>
          </div>
          <h3 id="default-model-heading" className="mt-1.5 text-base font-semibold text-card-foreground">
            Preferred Preview Model Selection
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Controls the UI selector badge only. Conversational AI and Multi-LLM routing
            integrate in Phase 3.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {PREVIEW_MODELS.map((model) => {
              const selected = model.id === selectedModelId;
              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => setSelectedModelId(model.id)}
                  aria-pressed={selected}
                  className={cn(
                    "flex flex-col justify-between rounded-xl border p-4 text-left transition-colors",
                    selected
                      ? "border-primary-border bg-secondary text-foreground shadow-xs"
                      : "border-border bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground",
                  )}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {model.name}
                      </span>
                      {selected && <Badge variant="primary">Selected</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{model.providerLabel}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {model.description}
                    </p>
                  </div>
                  <p className="mt-3 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                    {model.availabilityNote}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <BackendStatusCard />

        <section
          aria-labelledby="roadmap-modules-heading"
          className="rounded-2xl border border-border bg-card p-6 shadow-xs"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Blocks className="h-4 w-4 text-warm-accent" aria-hidden="true" />
              <h3 id="roadmap-modules-heading" className="text-base font-semibold text-card-foreground">
                Platform Module Architecture
              </h3>
            </div>
            <span className="text-xs text-muted-foreground">
              Modular monolith roadmap (Phases 2.4–5)
            </span>
          </div>

          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {NOVA_MODULES.map((mod) => (
              <li
                key={mod.id}
                className="flex flex-col justify-between rounded-xl border border-border/70 bg-surface-subtle p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">{mod.name}</span>
                    <Badge
                      variant={mod.status === "active" ? "success" : "outline"}
                      className="px-1.5 py-0 text-[10px]"
                    >
                      {mod.phase}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {mod.summary}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-label="Privacy and foundation boundary"
          className="flex items-start gap-3 rounded-2xl border border-border bg-surface-subtle px-5 py-4 text-xs text-muted-foreground"
        >
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-foreground">Boundary Notice:</strong> Only
            non-sensitive UI preferences (theme, sidebar collapse, preview model choice) are
            stored in browser <code className="font-mono text-code-inline">localStorage</code>.
            User prompts, preview threads, credentials, and authentication tokens are never
            persisted locally.
          </p>
        </section>
      </div>
    </div>
  );
}
