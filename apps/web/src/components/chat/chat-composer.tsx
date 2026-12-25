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
import { ArrowUp, Info, Paperclip, Square, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { findPreviewModel } from "@/lib/data/models";

interface ChatComposerProps {
  draft: string;
  onDraftChange: (value: string) => void;
  selectedModelId: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

export function ChatComposer({
  draft,
  onDraftChange,
  selectedModelId,
  textareaRef,
}: ChatComposerProps) {
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [previewSubmitNotice, setPreviewSubmitNotice] = useState<string | null>(null);
  const isComposingRef = useRef(false);
  const inputId = useId();
  const hintId = useId();

  const selectedModel = findPreviewModel(selectedModelId);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const clampedHeight = Math.min(el.scrollHeight, 180);
    el.style.height = `${Math.max(clampedHeight, 44)}px`;
  }, [draft, textareaRef]);

  const submitDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setValidationMessage("Enter a message before submitting.");
      setPreviewSubmitNotice(null);
      textareaRef.current?.focus();
      return;
    }

    setValidationMessage(null);
    setPreviewSubmitNotice(
      `Live AI inference (${selectedModel.name}) will be enabled in Phase 3. Your draft has been preserved locally without sending or simulating a response.`,
    );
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

  return (
    <div className="shrink-0 border-t border-border bg-background/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="mx-auto w-full max-w-3xl space-y-2.5">
        {previewSubmitNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start justify-between gap-3 rounded-xl border border-accent-border bg-card px-3.5 py-2.5 text-xs text-card-foreground shadow-xs"
          >
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-warm-accent" aria-hidden="true" />
              <p className="leading-relaxed">{previewSubmitNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewSubmitNotice(null)}
              aria-label="Dismiss inference preview notice"
              className="rounded p-0.5 text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {validationMessage && (
          <p role="alert" className="px-1 text-xs font-medium text-destructive-text">
            {validationMessage}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-border bg-card p-2.5 shadow-sm focus-within:border-ring"
        >
          <label htmlFor={inputId} className="sr-only">
            Message NEO NOVA (preview composer)
          </label>

          <textarea
            ref={textareaRef}
            id={inputId}
            rows={1}
            value={draft}
            aria-describedby={hintId}
            placeholder="Compose a draft prompt for NEO NOVA..."
            onChange={(event) => {
              const nextValue = event.target.value;
              onDraftChange(nextValue);
              if (validationMessage && nextValue.trim().length > 0) {
                setValidationMessage(null);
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

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                disabled
                aria-disabled="true"
                title="Document attachments unlock in Phase 4 (NOVA Knowledge)"
                className="h-8 px-2.5 text-xs text-muted-foreground"
              >
                <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Attach (Phase 4)</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                disabled
                aria-disabled="true"
                title="Stop generation activates with Phase 3 SSE streaming"
                className="h-8 px-2.5 text-xs text-muted-foreground"
              >
                <Square className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Stop (Phase 3)</span>
              </Button>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                id={hintId}
                className="hidden text-[11px] text-muted-foreground sm:inline"
              >
                Enter to preview · Shift+Enter for newline
              </span>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                aria-label="Submit prompt draft"
                className="h-8 px-3"
              >
                <span>Send</span>
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
