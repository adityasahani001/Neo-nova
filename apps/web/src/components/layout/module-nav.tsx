"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  Bot,
  Brain,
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
  memory: Brain,
  connect: Plug,
  playground: FlaskConical,
  analytics: Activity,
};

export function ModuleNav({ compact = false, onNavigate }: ModuleNavProps) {
  const pathname = usePathname();
  const isChatRoute = pathname === "/chat" || pathname.startsWith("/chat/");

  return (
    <div className="space-y-1.5 px-2">
      {!compact && (
        <div className="flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Modules
          </span>
          <span className="text-[10px] text-muted-foreground">Roadmap</span>
        </div>
      )}

      <ul className="space-y-1" aria-label="Workspace modules">
        {NOVA_MODULES.map((mod) => {
          const Icon = MODULE_ICONS[mod.id];
          const isActive = mod.status === "active" && isChatRoute;

          if (mod.status === "active" && mod.href) {
            return (
              <li key={mod.id}>
                <Link
                  href={mod.href}
                  onClick={onNavigate}
                  aria-label={compact ? `${mod.name} (Active)` : undefined}
                  title={compact ? `${mod.name} (Active)` : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center rounded-lg px-2.5 py-2 text-xs font-medium transition-colors no-underline",
                    compact ? "justify-center" : "justify-between gap-2",
                    isActive
                      ? "border border-border bg-secondary text-foreground shadow-xs"
                      : "text-foreground hover:bg-surface-hover hover:text-foreground",
                  )}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0 text-link" aria-hidden="true" />
                    {!compact && <span className="truncate">{mod.name}</span>}
                  </span>
                  {!compact && (
                    <span className="rounded-full border border-success/50 bg-muted px-1.5 py-0.5 text-[10px] font-medium text-success">
                      Active
                    </span>
                  )}
                </Link>
              </li>
            );
          }

          return (
            <li key={mod.id}>
              <button
                type="button"
                disabled
                aria-disabled="true"
                aria-label={compact ? `${mod.name} (${mod.phase}, planned)` : undefined}
                title={`${mod.name} — ${mod.summary} (${mod.phase}, planned)`}
                className={cn(
                  "flex w-full cursor-not-allowed items-center rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground/80 opacity-75",
                  compact ? "justify-center" : "justify-between gap-2",
                )}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {!compact && <span className="truncate">{mod.name}</span>}
                </span>
                {!compact && (
                  <span className="shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    {mod.phase}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
