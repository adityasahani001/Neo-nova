"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bot,
  FlaskConical,
  Globe,
  MessageSquare,
  Plug,
  type LucideIcon,
} from "lucide-react";

import { NOVA_MODULES } from "@/lib/data/modules";
import { cn } from "@/lib/utils";
import type { NovaModuleId } from "@/types/workspace";

interface ModuleNavProps {
  compact?: boolean;
  onNavigate?: () => void;
}

const MODULE_ICONS: Record<NovaModuleId, LucideIcon> = {
  chat: MessageSquare,
  knowledge: BookOpen,
  research: Globe,
  agents: Bot,
  memory: MessageSquare,
  connect: Plug,
  playground: FlaskConical,
  analytics: MessageSquare,
};

export function ModuleNav({ compact = false, onNavigate }: ModuleNavProps) {
  const pathname = usePathname();
  const isChatRoute = pathname === "/chat" || pathname.startsWith("/chat/");
  const activeModules = NOVA_MODULES.filter((mod) => mod.status === "active" && mod.href);

  return (
    <div className={cn("space-y-1.5", compact ? "px-2" : "px-3")}>
      {!compact && (
        <p className="px-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Workspace
        </p>
      )}

      <ul className="space-y-1" aria-label="Workspace navigation">
        {activeModules.map((mod) => {
          const Icon = MODULE_ICONS[mod.id];
          const isActive = mod.id === "chat" && isChatRoute;

          return (
            <li key={mod.id}>
              <Link
                href={mod.href ?? "/chat"}
                onClick={onNavigate}
                aria-label={compact ? mod.name : undefined}
                title={compact ? mod.name : undefined}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center rounded-lg px-2.5 py-2 text-xs font-medium transition-colors no-underline",
                  compact ? "justify-center" : "gap-2.5",
                  isActive
                    ? "bg-nav-active text-nav-active-foreground"
                    : "text-sidebar-foreground hover:bg-surface-hover hover:text-sidebar-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-pink-accent" : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                {!compact && <span className="truncate">{mod.name}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
