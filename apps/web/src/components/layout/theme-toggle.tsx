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
      aria-label={isDark ? "Switch to Warm Ivory Light theme" : "Switch to Espresso Dark theme"}
      aria-pressed={!isDark}
      title={isDark ? "Espresso Dark (switch to Warm Ivory Light)" : "Warm Ivory Light (switch to Espresso Dark)"}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-warm-accent" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-warm-accent" aria-hidden="true" />
      )}
      {showLabel && (
        <span>{isDark ? "Espresso Dark" : "Warm Ivory Light"}</span>
      )}
    </Button>
  );
}
