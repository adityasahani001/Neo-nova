"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { ArrowUp, Info, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { findPreviewModel } from "@/lib/data/models";
import { cn } from "@/lib/utils";

interface ChatComposerProps {
  draft: string;
  onDraftChange: (value: string) => void;
  selectedModelId: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  sessionVersion: number;
  variant?: "centered" | "docked";
}

interface VersionedMessage {
  version: number;
  text: string;
}

export function ChatComposer({
  draft,
  onDraftChange,
  selectedModelId,
  textareaRef,
  sessionVersion,
  variant = "docked",
}: ChatComposerProps) {
  const [validationError, setValidationError] = useState<VersionedMessage | null>(null);
  const [submitNotice, setSubmitNotice] = useState<VersionedMessage | null>(null);
  const isComposingRef = useRef(false);
  const inputId = useId();
  const hintId = useId();

  const selectedModel = findPreviewModel(selectedModelId);
  const activeValidation =
    validationError && validationError.version === sessionVersion
      ? validationError.text
      : null;
  const activeNotice =
    submitNotice && submitNotice.version === sessionVersion ? submitNotice.text : null;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxHeight = variant === "centered" ? 160 : 180;
    const clampedHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(clampedHeight, 44)}px`;
  }, [draft, textareaRef, variant]);

  const submitDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setValidationError({
        version: sessionVersion,
        text: "Enter a message before sending.",
      });
      setSubmitNotice(null);
      textareaRef.current?.focus();
      return;
    }

    setValidationError(null);
    setSubmitNotice({
      version: sessionVersion,
      text: `Preview mode (${selectedModel.name}) — live AI replies are not connected yet. Your draft is preserved.`,
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitDraft();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !isComposingRef.current &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submitDraft();
    }
  };

  const isCentered = variant === "centered";

  return (
    <div
      className={cn(
        isCentered
          ? "w-full"
          : "shrink-0 border-t border-border/70 bg-background/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6",
      )}
    >
      <div className={cn("mx-auto w-full space-y-2.5", isCentered ? "max-w-2xl" : "max-w-3xl")}>
        {activeNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs text-card-foreground shadow-xs"
          >
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-accent" aria-hidden="true" />
              <p className="leading-relaxed text-muted-foreground">{activeNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => setSubmitNotice(null)}
              aria-label="Dismiss preview notice"
              className="rounded p-0.5 text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {activeValidation && (
          <p role="alert" className="px-1 text-xs font-medium text-destructive-text">
            {activeValidation}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-border bg-composer p-2.5 shadow-sm transition-colors focus-within:border-pink-accent"
        >
          <label htmlFor={inputId} className="sr-only">
            Ask NEO NOVA anything
          </label>

          <textarea
            ref={textareaRef}
            id={inputId}
            rows={isCentered ? 2 : 1}
            value={draft}
            aria-describedby={hintId}
            placeholder="Ask NEO NOVA anything..."
            onChange={(event) => {
              const nextValue = event.target.value;
              onDraftChange(nextValue);
              if (activeValidation && nextValue.trim().length > 0) {
                setValidationError(null);
              }
            }}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={() => {
              isComposingRef.current = false;
            }}
            onKeyDown={handleKeyDown}
            className="nova-scroll max-h-[180px] min-h-[44px] w-full resize-none bg-transparent px-2 py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
          />

          <div className="mt-1.5 flex items-center justify-between gap-2 px-1 pt-1">
            <span
              id={hintId}
              className="text-[11px] text-muted-foreground"
            >
              Preview · <span className="hidden sm:inline">Enter to preview · Shift+Enter for newline</span>
              <span className="sm:hidden">Draft stays local</span>
            </span>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              aria-label="Send message"
              className="h-8 rounded-xl px-3"
            >
              <span>Send</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
