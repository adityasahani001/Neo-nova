"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { WorkspaceHeader } from "@/components/layout/workspace-header";
import { Button } from "@/components/ui/button";
import { DialogDrawer } from "@/components/ui/dialog-drawer";
import { useChatDraft } from "@/context/chat-draft-context";
import { useWorkspacePreferences } from "@/context/workspace-preferences-context";
import { cn } from "@/lib/utils";

function resolveHeaderContext(pathname: string): {
  title: string | null;
  showModelSelector: boolean;
} {
  if (pathname === "/usage") {
    return { title: "Usage & Costs", showModelSelector: false };
  }
  if (pathname === "/settings") {
    return { title: "Settings", showModelSelector: false };
  }
  return { title: null, showModelSelector: true };
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarCollapsed, toggleSidebarCollapsed } = useWorkspacePreferences();
  const { draft, resetSession } = useChatDraft();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement | null>(null);
  const confirmDialogRef = useRef<HTMLDialogElement | null>(null);

  const headerContext = resolveHeaderContext(pathname);

  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return undefined;
    if (confirmDiscardOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      return undefined;
    }
    if (dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [confirmDiscardOpen]);

  const startCleanChat = () => {
    resetSession();
    setConfirmDiscardOpen(false);
    if (pathname !== "/chat") {
      router.push("/chat");
    }
  };

  const handleNewChat = () => {
    if (draft.trim().length > 0) {
      setConfirmDiscardOpen(true);
      return;
    }
    startCleanChat();
  };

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
          "hidden shrink-0 border-r border-border/80 bg-sidebar transition-[width] duration-200 lg:block",
          sidebarCollapsed ? "w-[4.25rem]" : "w-[17rem]",
        )}
      >
        <AppSidebar
          compact={sidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapsed}
          onNewChat={handleNewChat}
        />
      </aside>

      <DialogDrawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title="NEO NOVA"
        returnFocusTo={mobileMenuButtonRef}
        className="lg:hidden"
      >
        {mobileDrawerOpen ? (
          <AppSidebar
            onNavigate={() => setMobileDrawerOpen(false)}
            onNewChat={handleNewChat}
          />
        ) : null}
      </DialogDrawer>

      <dialog
        ref={confirmDialogRef}
        aria-labelledby="discard-draft-heading"
        onCancel={(event) => {
          event.preventDefault();
          setConfirmDiscardOpen(false);
        }}
        onClose={() => {
          if (confirmDiscardOpen) {
            setConfirmDiscardOpen(false);
          }
        }}
        onClick={(event) => {
          if (event.target === confirmDialogRef.current) {
            setConfirmDiscardOpen(false);
          }
        }}
        className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-xl"
      >
        <h2 id="discard-draft-heading" className="text-base font-semibold text-foreground">
          Start a new chat?
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          You have an unsent draft in the composer. Choose whether to keep editing your
          current draft or discard it and open a fresh chat.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmDiscardOpen(false)}
          >
            Keep draft
          </Button>
          <Button variant="primary" size="sm" onClick={startCleanChat}>
            Discard &amp; New Chat
          </Button>
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <WorkspaceHeader
          title={headerContext.title}
          showModelSelector={headerContext.showModelSelector}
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
