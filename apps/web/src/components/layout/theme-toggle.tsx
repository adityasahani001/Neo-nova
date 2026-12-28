"use client";

import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTheme } from "@/context/theme-context";

interface ThemeToggleProps {
  showLabel?: boolean;
}

export function ThemeToggle({ showLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <Button
      variant="outline"
      size={showLabel ? "sm" : "icon"}
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
      aria-pressed={!isDark}
      title={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
      className="border-border/80 bg-surface-subtle hover:bg-surface-hover"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-gold-accent" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-pink-accent" aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? "Dark" : "Light"}</span>}
    </Button>
  );
}
