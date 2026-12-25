"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, ChevronDown, Cpu } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useWorkspacePreferences } from "@/context/workspace-preferences-context";
import { findPreviewModel, PREVIEW_MODELS } from "@/lib/data/models";
import { cn } from "@/lib/utils";

export function ModelSelector() {
  const { selectedModelId, setSelectedModelId } = useWorkspacePreferences();
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = useId();

  const currentModel = findPreviewModel(selectedModelId);
  const selectedIndex = Math.max(
    0,
    PREVIEW_MODELS.findIndex((model) => model.id === currentModel.id),
  );

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  const openMenuAt = (index: number) => {
    const clamped = Math.max(0, Math.min(PREVIEW_MODELS.length - 1, index));
    setFocusedIndex(clamped);
    setOpen(true);
    requestAnimationFrame(() => {
      optionRefs.current[clamped]?.focus();
    });
  };

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openMenuAt(open ? (focusedIndex + 1) % PREVIEW_MODELS.length : selectedIndex);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openMenuAt(
        open
          ? (focusedIndex - 1 + PREVIEW_MODELS.length) % PREVIEW_MODELS.length
          : selectedIndex,
      );
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  const handleListboxKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const count = PREVIEW_MODELS.length;
    if (count === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = (focusedIndex + 1) % count;
      setFocusedIndex(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = (focusedIndex - 1 + count) % count;
      setFocusedIndex(prev);
      optionRefs.current[prev]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      setFocusedIndex(0);
      optionRefs.current[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      const last = count - 1;
      setFocusedIndex(last);
      optionRefs.current[last]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            openMenuAt(selectedIndex);
          }
        }}
        onKeyDown={handleTriggerKeyDown}
        className="inline-flex h-8 max-w-[11.5rem] items-center gap-2 rounded-lg border border-border bg-secondary px-2.5 text-xs font-medium text-secondary-foreground transition-colors hover:bg-surface-hover sm:max-w-xs"
      >
        <Cpu className="h-3.5 w-3.5 shrink-0 text-warm-accent" aria-hidden="true" />
        <span className="truncate">{currentModel.name}</span>
        <span className="hidden rounded border border-accent-border bg-accent px-1.5 py-0 text-[10px] font-semibold text-accent-foreground sm:inline-block">
          UI Preview
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="listbox"
          aria-label="Preview model selection"
          onKeyDown={handleListboxKeyDown}
          className="fixed inset-x-3 top-14 z-30 mt-1 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-lg sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80 sm:max-w-[calc(100vw-2rem)]"
        >
          <div className="mb-1.5 flex items-center justify-between border-b border-border px-2 pb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Model Routing Preview
            </span>
            <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
              Phase 3
            </Badge>
          </div>

          <div className="space-y-1">
            {PREVIEW_MODELS.map((model, index) => {
              const selected = model.id === currentModel.id;
              return (
                <button
                  key={model.id}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  tabIndex={index === focusedIndex ? 0 : -1}
                  onFocus={() => setFocusedIndex(index)}
                  onClick={() => {
                    setSelectedModelId(model.id);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={cn(
                    "flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                    selected
                      ? "border border-border bg-secondary text-foreground"
                      : "border border-transparent hover:bg-surface-hover",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-semibold text-foreground">
                        {model.name}
                      </span>
                      <span className="rounded border border-border bg-muted px-1.5 py-0 text-[10px] text-muted-foreground">
                        {model.providerLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                      {model.description}
                    </p>
                  </div>
                  {selected && (
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warm-accent"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-2 border-t border-border px-2 pt-2 text-[11px] text-muted-foreground">
            Selection is stored as a local UI preference. Conversational AI and Multi-LLM
            routing activate in Phase 3.
          </p>
        </div>
      )}
    </div>
  );
}
