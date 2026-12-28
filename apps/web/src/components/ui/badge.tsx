import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "primary"
  | "accent"
  | "success"
  | "warning"
  | "destructive"
  | "outline";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "border-border bg-secondary text-secondary-foreground",
  primary: "border-primary-border bg-primary text-primary-foreground",
  accent: "border-accent-border bg-accent text-accent-foreground",
  success: "border-success/50 bg-muted text-success",
  warning: "border-warning/50 bg-muted text-warning",
  destructive: "border-destructive/60 bg-muted text-destructive-text",
  outline: "border-border bg-transparent text-muted-foreground",
};

export function Badge({
  variant = "default",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
