"use client";

import type { RefObject } from "react";
import { Menu, PanelLeftOpen } from "lucide-react";

import { ModelSelector } from "@/components/chat/model-selector";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { BackendStatusPill } from "@/components/status/backend-status-pill";
import { Button } from "@/components/ui/button";

interface WorkspaceHeaderProps {
  title: string;
  sidebarCollapsed: boolean;
  onExpandDesktopSidebar: () => void;
  onOpenMobileDrawer: () => void;
  mobileMenuButtonRef: RefObject<HTMLButtonElement | null>;
}

export function WorkspaceHeader({
  title,
  sidebarCollapsed,
  onExpandDesktopSidebar,
  onOpenMobileDrawer,
  mobileMenuButtonRef,
}: WorkspaceHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-background/95 px-3 backdrop-blur-xs sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          ref={mobileMenuButtonRef}
          variant="ghost"
          size="icon"
          onClick={onOpenMobileDrawer}
          aria-label="Open navigation drawer"
          className="lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </Button>

        {sidebarCollapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onExpandDesktopSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="hidden lg:inline-flex"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}

        <div className="hidden min-w-0 sm:block">
          <h1 className="truncate text-sm font-semibold text-foreground">{title}</h1>
        </div>

        <div className="sm:pl-1">
          <ModelSelector />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <BackendStatusPill />
        <ThemeToggle />
      </div>
    </header>
  );
}
