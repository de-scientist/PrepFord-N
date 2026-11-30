"use client";

import React from "react";
import { Sun, Moon } from "lucide-react";
import { useThemeContext } from "@/lib/contexts/panel/layout/theme/PanelThemeContext";

interface ThemeToggleButtonProps {
  className?: string;
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({ className = "" }) => {
  const { theme, toggleTheme } = useThemeContext();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? theme.global === "dark" : false;

  return (
    <button
      type="button"
      data-testid="theme-toggle-button"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleTheme("global");
      }}
      className={`relative inline-flex items-center justify-center p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400 transition-transform rotate-0 scale-100 pointer-events-none" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-slate-600 dark:text-slate-300 transition-transform rotate-0 scale-100 pointer-events-none" aria-hidden="true" />
      )}
      <span className="sr-only pointer-events-none">
        {isDark ? "Current theme: Dark. Click to switch to light mode." : "Current theme: Light. Click to switch to dark mode."}
      </span>
    </button>
  );
};

export default ThemeToggleButton;
