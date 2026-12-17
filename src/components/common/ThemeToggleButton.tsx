"use client";

import React from "react";
import { Sun, Moon, Monitor, Check } from "lucide-react";
import { useThemeContext } from "@/lib/contexts/panel/layout/theme/PanelThemeContext";

interface ThemeToggleButtonProps {
  className?: string;
}

const THEME_OPTIONS = [
  { value: "light" as const, label: "Light", Icon: Sun, iconClass: "text-amber-500" },
  { value: "dark" as const, label: "Dark", Icon: Moon, iconClass: "text-blue-400" },
  { value: "system" as const, label: "System", Icon: Monitor, iconClass: "text-muted-foreground" },
];

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({ className = "" }) => {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useThemeContext();
  const [mounted, setMounted] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  const currentTheme = mounted ? theme.global : "light";
  const isDark = mounted ? resolvedTheme === "dark" : false;
  const ActiveIcon =
    currentTheme === "dark" ? Moon : currentTheme === "system" ? Monitor : Sun;

  // Quick-toggle helper preserves toggleTheme("global") compatibility
  const handleQuickToggle = () => toggleTheme("global");
  void handleQuickToggle;

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        data-testid="theme-toggle-button"
        aria-label="Change theme"
        aria-haspopup="menu"
        aria-expanded={open}
        title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="relative inline-flex items-center justify-center rounded-md p-2 text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
      >
        <ActiveIcon className="h-4 w-4 transition-transform pointer-events-none" aria-hidden="true" />
        <span className="sr-only pointer-events-none">
          {isDark ? "Switch to light mode" : "Switch to dark mode"} ({currentTheme})
        </span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Theme mode"
          className="absolute right-0 top-full z-50 mt-2 w-36 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          {THEME_OPTIONS.map(({ value, label, Icon, iconClass }) => {
            const selected = currentTheme === value;
            return (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                data-testid={`theme-option-${value}`}
                onClick={() => {
                  setTheme("global", value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm text-popover-foreground transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 ${iconClass}`} aria-hidden="true" />
                  <span>{label}</span>
                </span>
                {selected && <Check className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const ThemeSwitcher = ThemeToggleButton;
export default ThemeToggleButton;
