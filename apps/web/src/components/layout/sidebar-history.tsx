"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquareText, Search, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PREVIEW_CONVERSATIONS } from "@/lib/data/preview-conversations";
import { cn } from "@/lib/utils";
import type { PreviewConversation, PreviewConversationGroup } from "@/types/chat";

interface SidebarHistoryProps {
  onNavigate?: () => void;
}

const GROUP_ORDER: readonly PreviewConversationGroup[] = [
  "Recent Previews",
  "Architecture & Security",
];

export function SidebarHistory({ onNavigate }: SidebarHistoryProps) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const searchInputId = useId();

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return PREVIEW_CONVERSATIONS;
    return PREVIEW_CONVERSATIONS.filter(
      (item) =>
        item.title.toLowerCase().includes(normalized) ||
        item.summary.toLowerCase().includes(normalized),
    );
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map<PreviewConversationGroup, PreviewConversation[]>();
    for (const groupName of GROUP_ORDER) {
      map.set(groupName, []);
    }
    for (const thread of filtered) {
      const bucket = map.get(thread.group) ?? [];
      bucket.push(thread);
      map.set(thread.group, bucket);
    }
    return map;
  }, [filtered]);

  return (
    <div className="flex flex-col gap-3">
      <div className="px-3">
        <label htmlFor={searchInputId} className="sr-only">
          Search preview conversations
        </label>
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id={searchInputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search preview threads..."
            className="h-8 w-full rounded-lg border border-border bg-muted pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear conversation search"
              className="absolute right-1.5 inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between px-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Conversations
        </span>
        <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
          Preview Data
        </Badge>
      </div>

      <div className="space-y-4 px-2">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-surface-subtle px-3 py-4 text-center text-xs text-muted-foreground">
            No preview conversations match &ldquo;{query.trim()}&rdquo;.
          </div>
        ) : (
          GROUP_ORDER.map((groupName) => {
            const threads = grouped.get(groupName) ?? [];
            if (threads.length === 0) return null;

            return (
              <div key={groupName} className="space-y-1">
                <p className="px-2 text-[11px] font-medium text-muted-foreground">
                  {groupName}
                </p>
                <ul className="space-y-1">
                  {threads.map((thread) => {
                    const href = `/chat/${thread.id}`;
                    const isActive = pathname === href;

                    return (
                      <li key={thread.id}>
                        <Link
                          href={href}
                          onClick={onNavigate}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "group flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors no-underline",
                            isActive
                              ? "border border-primary-border bg-primary font-medium text-primary-foreground shadow-xs"
                              : "border border-transparent text-foreground hover:bg-surface-hover hover:text-foreground",
                          )}
                        >
                          <MessageSquareText
                            className={cn(
                              "mt-0.5 h-3.5 w-3.5 shrink-0",
                              isActive
                                ? "text-primary-foreground"
                                : "text-muted-foreground group-hover:text-foreground",
                            )}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate leading-snug">{thread.title}</p>
                            <p
                              className={cn(
                                "mt-0.5 truncate text-[11px]",
                                isActive
                                  ? "text-primary-foreground/80"
                                  : "text-muted-foreground",
                              )}
                            >
                              {thread.summary}
                            </p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
