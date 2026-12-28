"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DialogDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  returnFocusTo?: RefObject<HTMLButtonElement | null>;
  children: ReactNode;
  className?: string;
}

export function DialogDrawer({
  open,
  onClose,
  title,
  returnFocusTo,
  children,
  className,
}: DialogDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (open) {
      if (document.activeElement instanceof HTMLElement) {
        previousFocusRef.current = document.activeElement;
      }
      if (!dialog.open) {
        dialog.showModal();
      }
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previousOverflow;
      };
    }

    if (dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [open]);

  const restoreTriggerFocus = () => {
    const target = returnFocusTo?.current ?? previousFocusRef.current;
    if (target && document.contains(target)) {
      target.focus();
    }
    previousFocusRef.current = null;
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        restoreTriggerFocus();
        if (open) {
          onClose();
        }
      }}
      onClick={handleBackdropClick}
      className={cn(
        "fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(86vw,19.5rem)] max-w-full border-r border-border bg-sidebar p-0 text-sidebar-foreground shadow-xl",
        "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]",
        "open:flex open:flex-col",
        className,
      )}
    >
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {title}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close navigation drawer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
      </div>
    </dialog>
  );
}
