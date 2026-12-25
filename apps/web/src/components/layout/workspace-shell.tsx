"use client";

import { useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { WorkspaceHeader } from "@/components/layout/workspace-header";
import { DialogDrawer } from "@/components/ui/dialog-drawer";
import { useWorkspacePreferences } from "@/context/workspace-preferences-context";
import { findPreviewConversation } from "@/lib/data/preview-conversations";
import { cn } from "@/lib/utils";

function resolveHeaderTitle(pathname: string): string {
  if (pathname === "/settings") {
    return "Workspace Settings";
  }
  if (pathname.startsWith("/chat/")) {
    const id = pathname.slice("/chat/".length).split("/")[0] ?? "";
    const thread = findPreviewConversation(id);
    return thread ? thread.title : "Conversation Preview";
  }
  return "NOVA Chat";
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebarCollapsed } = useWorkspacePreferences();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement | null>(null);

  const headerTitle = resolveHeaderTitle(pathname);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-accent-border focus:bg-accent focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-accent-foreground"
      >
        Skip to main content
      </a>

      <aside
        aria-label="Primary workspace navigation"
        className={cn(
          "hidden shrink-0 border-r border-border bg-card transition-[width] duration-200 lg:block",
          sidebarCollapsed ? "w-[4.25rem]" : "w-[17.5rem]",
        )}
      >
        <AppSidebar
          compact={sidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapsed}
        />
      </aside>

      <DialogDrawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title="NEO NOVA 2.0"
        returnFocusTo={mobileMenuButtonRef}
        className="lg:hidden"
      >
        {mobileDrawerOpen ? (
          <AppSidebar onNavigate={() => setMobileDrawerOpen(false)} />
        ) : null}
      </DialogDrawer>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <WorkspaceHeader
          title={headerTitle}
          sidebarCollapsed={sidebarCollapsed}
          onExpandDesktopSidebar={toggleSidebarCollapsed}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
          mobileMenuButtonRef={mobileMenuButtonRef}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden focus:outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
