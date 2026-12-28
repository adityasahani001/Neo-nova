import { cn } from "@/lib/utils";

interface BrandMarkProps {
  compact?: boolean;
  centered?: boolean;
  size?: "sm" | "lg";
  className?: string;
}

export function BrandMark({
  compact = false,
  centered = false,
  size = "sm",
  className,
}: BrandMarkProps) {
  const isLarge = size === "lg";

  return (
    <div
      className={cn(
        "flex items-center gap-2.5",
        centered && "justify-center",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl border border-border bg-card shadow-xs",
          isLarge ? "h-11 w-11" : "h-8 w-8",
        )}
      >
        <svg
          viewBox="0 0 32 32"
          className={isLarge ? "h-6 w-6" : "h-4.5 w-4.5"}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M8 23V9L16 20L24 9V23"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-pink-accent"
          />
          <circle cx="24" cy="8.5" r="2.25" className="fill-gold-accent" />
        </svg>
      </div>

      {!compact && (
        <span
          className={cn(
            "truncate font-semibold tracking-tight text-foreground",
            isLarge ? "text-xl" : "text-sm",
          )}
        >
          NEO NOVA
        </span>
      )}
    </div>
  );
}
