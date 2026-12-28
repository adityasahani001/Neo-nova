import type { ComponentPropsWithRef, ReactNode } from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ComponentPropsWithRef<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border border-primary-border bg-primary text-primary-foreground hover:bg-accent hover:text-accent-foreground hover:border-accent-border",
  secondary:
    "border border-border bg-secondary text-secondary-foreground hover:bg-surface-hover",
  outline:
    "border border-border bg-transparent text-foreground hover:bg-surface-hover",
  ghost:
    "border border-transparent bg-transparent text-foreground hover:bg-surface-hover",
  destructive:
    "border border-destructive/60 bg-destructive text-destructive-foreground hover:opacity-90",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-lg",
  md: "h-9 px-4 text-sm rounded-lg",
  lg: "h-10 px-5 text-sm rounded-xl",
  icon: "h-9 w-9 rounded-lg p-0",
};

export function Button({
  variant = "secondary",
  size = "md",
  type = "button",
  className,
  children,
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 font-medium transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-55",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
