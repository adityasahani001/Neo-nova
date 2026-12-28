"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coins, PanelLeftClose, Plus, Settings, UserRound } from "lucide-react";

import { BrandMark } from "@/components/branding/brand-mark";
import { ModuleNav } from "@/components/layout/module-nav";
import { SidebarHistory } from "@/components/layout/sidebar-history";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AppSidebarProps {
  compact?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  onNewChat?: () => void;
}

export function AppSidebar({
  compact = false,
  onToggleCollapse,
  onNavigate,
  onNewChat,
}: AppSidebarProps) {
  const pathname = usePathname();
  const isUsage = pathname === "/usage";
  const isSettings = pathname === "/settings";

  return (
    <div className="nova-scroll flex h-full min-h-0 flex-col overflow-y-auto bg-sidebar text-sidebar-foreground">
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-border/70 px-3",
          compact ? "justify-center" : "justify-between gap-2",
        )}
      >
        <Link
          href="/chat"
          onClick={onNavigate}
          aria-label="NEO NOVA Home"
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

      <div className="shrink-0 space-y-2.5 p-3">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            onNewChat?.();
          }}
          aria-label={compact ? "New Chat" : undefined}
          title={compact ? "New Chat" : undefined}
          className={cn(
            "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary-border bg-primary font-semibold text-primary-foreground shadow-xs transition-colors",
            "hover:border-accent-border hover:bg-accent hover:text-accent-foreground",
            compact ? "h-9 px-0" : "h-9 px-3 text-xs",
          )}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!compact && <span>New Chat</span>}
        </button>

        {!compact && (
          <div className="-mx-3">
            <SidebarHistory showSearchOnly />
          </div>
        )}
      </div>

      {!compact ? (
        <div className="nova-scroll flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto py-1">
          <ModuleNav onNavigate={onNavigate} />
          <SidebarHistory showHistoryOnly />
        </div>
      ) : (
        <div className="nova-scroll min-h-0 flex-1 overflow-y-auto py-2">
          <ModuleNav compact onNavigate={onNavigate} />
        </div>
      )}

      <div className="mt-auto shrink-0 space-y-1.5 border-t border-border/70 p-3">
        <Link
          href="/usage"
          onClick={onNavigate}
          aria-label={compact ? "Usage and Costs" : undefined}
          title={compact ? "Usage & Costs" : undefined}
          aria-current={isUsage ? "page" : undefined}
          className={cn(
            "flex items-center rounded-lg px-2.5 py-2 text-xs font-medium transition-colors no-underline",
            compact ? "justify-center" : "gap-2.5",
            isUsage
              ? "bg-nav-active text-nav-active-foreground"
              : "text-sidebar-foreground hover:bg-surface-hover hover:text-sidebar-foreground",
          )}
        >
          <Coins
            className={cn(
              "h-4 w-4 shrink-0",
              isUsage ? "text-gold-accent" : "text-muted-foreground",
            )}
            aria-hidden="true"
          />
          {!compact && <span>Usage &amp; Costs</span>}
        </Link>

        <Link
          href="/settings"
          onClick={onNavigate}
          aria-label={compact ? "Settings" : undefined}
          title={compact ? "Settings" : undefined}
          aria-current={isSettings ? "page" : undefined}
          className={cn(
            "flex items-center rounded-lg px-2.5 py-2 text-xs font-medium transition-colors no-underline",
            compact ? "justify-center" : "gap-2.5",
            isSettings
              ? "bg-nav-active text-nav-active-foreground"
              : "text-sidebar-foreground hover:bg-surface-hover hover:text-sidebar-foreground",
          )}
        >
          <Settings
            className={cn(
              "h-4 w-4 shrink-0",
              isSettings ? "text-pink-accent" : "text-muted-foreground",
            )}
            aria-hidden="true"
          />
          {!compact && <span>Settings</span>}
        </Link>

        <div
          title={compact ? "Guest — Local session" : undefined}
          className={cn(
            "mt-1 flex items-center rounded-lg border border-border/60 bg-surface-subtle px-2.5 py-2",
            compact ? "justify-center" : "gap-2.5",
          )}
        >
          <div
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground"
          >
            <UserRound className="h-3.5 w-3.5" />
          </div>
          {!compact && (
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-sidebar-foreground">Guest</p>
              <p className="truncate text-[11px] text-muted-foreground">Local session</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
