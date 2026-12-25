import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  compact?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function BrandMark({
  compact = false,
  showTagline = false,
  className,
}: BrandMarkProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary-border bg-secondary shadow-sm"
      >
        <svg
          viewBox="0 0 32 32"
          className="h-5 w-5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M8 23V9L16 20L24 9V23"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-link"
          />
          <circle cx="24" cy="8.5" r="2.25" className="fill-accent" />
        </svg>
      </div>

      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold tracking-tight text-foreground">
              NEO NOVA
            </span>
            <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
              2.0
            </Badge>
          </div>
          {showTagline ? (
            <p className="truncate text-[11px] font-medium text-muted-foreground">
              Reason. Retrieve. Remember. Act.
            </p>
          ) : (
            <p className="truncate text-[11px] text-muted-foreground">
              AI Workspace
            </p>
          )}
        </div>
      )}
    </div>
  );
}
