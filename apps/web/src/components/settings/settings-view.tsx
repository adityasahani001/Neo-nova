"use client";

import { useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Cpu, FileCode2, Moon, Palette, Sun } from "lucide-react";

import { BackendStatusCard } from "@/components/status/backend-status-card";
import { useTheme } from "@/context/theme-context";
import { useWorkspacePreferences } from "@/context/workspace-preferences-context";
import { PREVIEW_MODELS } from "@/lib/data/models";
import { PREVIEW_CONVERSATIONS } from "@/lib/data/preview-conversations";
import { cn } from "@/lib/utils";

export type SettingsTabId = "general" | "diagnostics";

interface SettingsViewProps {
  initialTab?: SettingsTabId;
}

const TABS: ReadonlyArray<{ id: SettingsTabId; label: string }> = [
  { id: "general", label: "General" },
  { id: "diagnostics", label: "Diagnostics" },
];

export function SettingsView({ initialTab = "general" }: SettingsViewProps) {
  const { theme, setTheme } = useTheme();
  const { selectedModelId, setSelectedModelId } = useWorkspacePreferences();
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const tabRefs = useRef<Record<SettingsTabId, HTMLButtonElement | null>>({
    general: null,
    diagnostics: null,
  });
  const baseId = useId();

  const handleTabKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const nextIndex =
        event.key === "ArrowRight"
          ? (currentIndex + 1) % TABS.length
          : (currentIndex - 1 + TABS.length) % TABS.length;
      const nextTab = TABS[nextIndex];
      if (nextTab) {
        setActiveTab(nextTab.id);
        tabRefs.current[nextTab.id]?.focus();
      }
    }
  };

  return (
    <div className="nova-scroll min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <header className="flex flex-col gap-4 border-b border-border/70 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Settings
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Manage workspace preferences and check API health diagnostics.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Settings sections"
            className="inline-flex w-fit rounded-xl border border-border/80 bg-surface-subtle p-1"
          >
            {TABS.map((tab, index) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  id={`${baseId}-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`${baseId}-panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={cn(
                    "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors",
                    isSelected
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </header>

        {activeTab === "general" && (
          <div
            id={`${baseId}-panel-general`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-general`}
            className="space-y-6"
          >
            <section
              aria-labelledby="appearance-heading"
              className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Palette className="h-3.5 w-3.5 text-pink-accent" aria-hidden="true" />
                <span>Appearance</span>
              </div>
              <h3
                id="appearance-heading"
                className="mt-1 text-base font-semibold text-card-foreground"
              >
                Theme Preference
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Stored locally in this browser.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  aria-pressed={theme === "dark"}
                  className={cn(
                    "flex items-center justify-between rounded-xl border p-4 text-left transition-colors",
                    theme === "dark"
                      ? "border-primary-border bg-nav-active text-foreground"
                      : "border-border/80 bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#433a35] bg-[#191817] text-[#f2b8c6]">
                      <Moon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">Dark</p>
                      <p className="text-xs text-muted-foreground">
                        Charcoal, espresso &amp; pastel pink
                      </p>
                    </div>
                  </div>
                  {theme === "dark" && (
                    <span className="text-xs font-medium text-pink-accent">Active</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  aria-pressed={theme === "light"}
                  className={cn(
                    "flex items-center justify-between rounded-xl border p-4 text-left transition-colors",
                    theme === "light"
                      ? "border-primary-border bg-nav-active text-foreground"
                      : "border-border/80 bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#ddd1c4] bg-[#faf7f2] text-[#9e475d]">
                      <Sun className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">Light</p>
                      <p className="text-xs text-muted-foreground">
                        Warm ivory, beige &amp; charcoal
                      </p>
                    </div>
                  </div>
                  {theme === "light" && (
                    <span className="text-xs font-medium text-pink-accent">Active</span>
                  )}
                </button>
              </div>
            </section>

            <section
              aria-labelledby="default-model-heading"
              className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Cpu className="h-3.5 w-3.5 text-gold-accent" aria-hidden="true" />
                <span>Model Preference</span>
              </div>
              <h3
                id="default-model-heading"
                className="mt-1 text-base font-semibold text-card-foreground"
              >
                Default Model
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Preview selector preference. Live AI providers connect in an upcoming release.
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
                        "flex min-w-0 flex-col justify-between rounded-xl border p-4 text-left transition-colors",
                        selected
                          ? "border-primary-border bg-nav-active text-foreground"
                          : "border-border/80 bg-surface-subtle text-muted-foreground hover:bg-surface-hover hover:text-foreground",
                      )}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {model.name}
                          </span>
                          {selected && (
                            <span className="text-[11px] font-medium text-pink-accent">
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{model.providerLabel}</p>
                        <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
                          {model.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === "diagnostics" && (
          <div
            id={`${baseId}-panel-diagnostics`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-diagnostics`}
            className="space-y-6"
          >
            <BackendStatusCard />

            <section
              aria-labelledby="preview-fixtures-heading"
              className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <FileCode2 className="h-3.5 w-3.5 text-gold-accent" aria-hidden="true" />
                <span>UI Verification</span>
              </div>
              <h3
                id="preview-fixtures-heading"
                className="mt-1 text-base font-semibold text-card-foreground"
              >
                Preview Fixtures
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Static sample threads for verifying Markdown rendering, GFM tables, code
                blocks, and sanitization controls.
              </p>

              <ul className="mt-4 divide-y divide-border/70 rounded-xl border border-border/70 bg-surface-subtle">
                {PREVIEW_CONVERSATIONS.map((fixture) => (
                  <li
                    key={fixture.id}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {fixture.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {fixture.summary}
                      </p>
                    </div>
                    <Link
                      href={`/chat/${fixture.id}`}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium no-underline hover:underline"
                    >
                      <span>Open fixture</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
