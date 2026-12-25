"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, Plus, Settings, UserRound } from "lucide-react";

import { BrandMark } from "@/components/branding/brand-mark";
import { ModuleNav } from "@/components/layout/module-nav";
import { SidebarHistory } from "@/components/layout/sidebar-history";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AppSidebarProps {
  compact?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}

export function AppSidebar({
  compact = false,
  onToggleCollapse,
  onNavigate,
}: AppSidebarProps) {
  const pathname = usePathname();
  const isSettings = pathname === "/settings";

  return (
    <div className="nova-scroll flex h-full min-h-0 flex-col overflow-y-auto bg-card text-card-foreground">
      <div
        className={cn(
          "flex shrink-0 items-center border-b border-border px-3 py-3",
          compact ? "justify-center" : "justify-between gap-2",
        )}
      >
        <Link
          href="/chat"
          onClick={onNavigate}
          aria-label="NEO NOVA 2.0 Home"
          className="min-w-0 no-underline"
        >
          <BrandMark compact={compact} />
        </Link>

        {!compact && onToggleCollapse && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </Button>
        )}
      </div>

      <div className="shrink-0 p-3">
        <Link
          href="/chat"
          onClick={onNavigate}
          aria-label={compact ? "New Chat" : undefined}
          title={compact ? "New Chat" : undefined}
          className={cn(
            "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary-border bg-primary font-semibold text-primary-foreground shadow-xs transition-colors no-underline",
            "hover:border-accent-border hover:bg-accent hover:text-accent-foreground",
            compact ? "h-9 px-0" : "h-9 px-3 text-xs",
          )}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!compact && <span>New Chat</span>}
        </Link>
      </div>

      {!compact ? (
        <div className="nova-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-3">
          <SidebarHistory onNavigate={onNavigate} />
          <div className="border-t border-border pt-3">
            <ModuleNav onNavigate={onNavigate} />
          </div>
        </div>
      ) : (
        <div className="nova-scroll min-h-0 flex-1 overflow-y-auto py-2">
          <ModuleNav compact onNavigate={onNavigate} />
        </div>
      )}

      <div className="mt-auto shrink-0 space-y-2 border-t border-border p-3">
        <Link
          href="/settings"
          onClick={onNavigate}
          aria-label={compact ? "Workspace Settings and Diagnostics" : undefined}
          title={compact ? "Workspace Settings" : undefined}
          aria-current={isSettings ? "page" : undefined}
          className={cn(
            "flex items-center rounded-lg px-2.5 py-2 text-xs font-medium transition-colors no-underline",
            compact ? "justify-center" : "gap-2.5",
            isSettings
              ? "border border-border bg-secondary text-foreground"
              : "text-foreground hover:bg-surface-hover hover:text-foreground",
          )}
        >
          <Settings className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {!compact && <span>Settings &amp; Diagnostics</span>}
        </Link>

        <div
          title={compact ? "Guest Workspace — Auth arrives in Phase 2.6" : undefined}
          className={cn(
            "flex items-center rounded-lg border border-border/70 bg-surface-subtle px-2.5 py-2",
            compact ? "justify-center" : "gap-2.5",
          )}
        >
          <div
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-foreground"
          >
            <UserRound className="h-3.5 w-3.5" />
          </div>
          {!compact && (
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">
                Guest Workspace
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                Auth arrives in Phase 2.6
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
