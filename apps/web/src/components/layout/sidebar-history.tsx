"use client";

import { useId } from "react";
import { MessageSquareDashed, Search } from "lucide-react";

interface SidebarHistoryProps {
  showSearchOnly?: boolean;
  showHistoryOnly?: boolean;
}

export function SidebarSearchInput() {
  const searchInputId = useId();

  return (
    <div className="px-3">
      <label htmlFor={searchInputId} className="sr-only">
        Search chats
      </label>
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground/70"
          aria-hidden="true"
        />
        <input
          id={searchInputId}
          type="search"
          disabled
          aria-disabled="true"
          placeholder="Search chats"
          title="Search activates once conversation history is connected"
          className="h-8 w-full cursor-not-allowed rounded-lg border border-border/80 bg-surface-subtle pl-8 pr-3 text-xs text-muted-foreground placeholder:text-muted-foreground/75 opacity-75"
        />
      </div>
    </div>
  );
}

export function SidebarHistory({
  showSearchOnly = false,
  showHistoryOnly = false,
}: SidebarHistoryProps) {
  if (showSearchOnly) {
    return <SidebarSearchInput />;
  }

  return (
    <div className="flex flex-col gap-2.5 px-3">
      {!showHistoryOnly && <SidebarSearchInput />}

      <p className="px-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        Chat History
      </p>

      <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-border/80 bg-surface-subtle px-3 py-3 text-xs text-muted-foreground">
        <MessageSquareDashed
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="leading-relaxed">No saved conversations yet.</p>
      </div>
    </div>
  );
}
