"use client";

import { useState, type RefObject } from "react";
import { Code2, Compass, GraduationCap, PenLine, type LucideIcon } from "lucide-react";

import { BrandMark } from "@/components/branding/brand-mark";
import { ChatComposer } from "@/components/chat/chat-composer";
import { Button } from "@/components/ui/button";
import { SUGGESTED_PROMPTS } from "@/lib/data/preview-conversations";
import { cn } from "@/lib/utils";
import type { SuggestedPrompt } from "@/types/chat";

interface WelcomeScreenProps {
  draft: string;
  onDraftChange: (value: string) => void;
  selectedModelId: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  sessionVersion: number;
}

const PROMPT_ICONS: Record<string, { icon: LucideIcon; colorClass: string }> = {
  write: { icon: PenLine, colorClass: "text-pink-accent" },
  research: { icon: Compass, colorClass: "text-gold-accent" },
  code: { icon: Code2, colorClass: "text-success" },
  learn: { icon: GraduationCap, colorClass: "text-destructive-text" },
};

export function WelcomeScreen({
  draft,
  onDraftChange,
  selectedModelId,
  textareaRef,
  sessionVersion,
}: WelcomeScreenProps) {
  const [pendingReplace, setPendingReplace] = useState<{
    version: number;
    item: SuggestedPrompt;
  } | null>(null);

  const activePending =
    pendingReplace && pendingReplace.version === sessionVersion
      ? pendingReplace.item
      : null;

  const applyPrompt = (promptText: string) => {
    setPendingReplace(null);
    onDraftChange(promptText);
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const handleChipClick = (item: SuggestedPrompt) => {
    const trimmed = draft.trim();
    if (trimmed.length > 0 && trimmed !== item.prompt.trim()) {
      setPendingReplace({ version: sessionVersion, item });
      return;
    }
    applyPrompt(item.prompt);
  };

  return (
    <div className="nova-scroll flex min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto my-auto flex w-full max-w-2xl flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandMark centered size="lg" />
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            What can I help you with?
          </h1>
        </div>

        <ChatComposer
          variant="centered"
          draft={draft}
          onDraftChange={(next) => {
            if (pendingReplace) {
              setPendingReplace(null);
            }
            onDraftChange(next);
          }}
          selectedModelId={selectedModelId}
          textareaRef={textareaRef}
          sessionVersion={sessionVersion}
        />

        <div
          aria-label="Prompt categories"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {SUGGESTED_PROMPTS.map((item) => {
            const meta = PROMPT_ICONS[item.id] ?? {
              icon: PenLine,
              colorClass: "text-pink-accent",
            };
            const Icon = meta.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleChipClick(item)}
                title={`${item.futurePhaseNote} — inserts draft without sending`}
                aria-label={`Insert ${item.title} prompt draft`}
                className="inline-flex min-w-0 items-center gap-2 rounded-full border border-border/80 bg-card px-3.5 py-1.5 text-xs font-medium text-card-foreground shadow-xs transition-colors hover:border-primary-border hover:bg-surface-hover"
              >
                <Icon className={cn("h-3.5 w-3.5 shrink-0", meta.colorClass)} aria-hidden="true" />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>

        {activePending && (
          <div
            role="region"
            aria-label="Confirm replacing current draft"
            className="flex w-full flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs text-card-foreground shadow-xs sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="leading-relaxed text-muted-foreground">
              Replace your existing draft with the{" "}
              <strong className="font-medium text-foreground">{activePending.title}</strong>{" "}
              starter prompt?
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setPendingReplace(null);
                  textareaRef.current?.focus();
                }}
              >
                Keep draft
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => applyPrompt(activePending.prompt)}
              >
                Replace
              </Button>
            </div>
          </div>
        )}

        <p className="pt-2 text-center text-xs tracking-wide text-muted-foreground">
          Reason. Retrieve. Remember. Act.
        </p>
      </div>
    </div>
  );
}
