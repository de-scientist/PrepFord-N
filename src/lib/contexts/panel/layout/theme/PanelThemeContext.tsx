"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

export type ThemeTarget = "global" | "navbar" | "leftSidebar" | "rightSidebar" | "content" | "footer";
export type ThemeValue = "default" | "light" | "dark" | "custom" | "system";

// Add leftSidebar and rightSidebar to the type
export type CustomColors = {
  navbar: string;
  leftSidebar: string;
  rightSidebar: string;
  content: string;
  footer: string;
  text: string; // Added text color
};

// Default Dashboard Colors (PrepFord N.4 Brand Palette)
export const DEFAULT_THEME_COLORS: CustomColors = {
  navbar: "#FFFFFF",
  leftSidebar: "#F1F6F4",
  rightSidebar: "#F1F6F4",
  content: "#F1F6F4",
  footer: "#FFFFFF",
  text: "#193B42",
};

export const USER_CUSTOM_COLORS_KEY = "userCustomColors";

interface ThemeContextType {
  theme: Record<ThemeTarget, ThemeValue>;
  resolvedTheme: "light" | "dark";
  customColors: CustomColors | null;
  setTheme: (target: ThemeTarget, value: ThemeValue) => void;
  setCustomColors: (colors: Partial<CustomColors>) => void;
  resetCustomColors: () => void;
  toggleTheme: (target?: ThemeTarget) => void;
}

const defaultTheme: Record<ThemeTarget, ThemeValue> = {
  global: "light",
  navbar: "system",
  leftSidebar: "system",
  rightSidebar: "system",
  content: "system",
  footer: "system",
};


const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<Record<ThemeTarget, ThemeValue>>(defaultTheme);
  const [customColors, setCustomColorsState] = useState<CustomColors | null>(null);

  const effectiveColors: CustomColors = customColors ?? DEFAULT_THEME_COLORS;

  // Load persisted settings
  useEffect(() => {
    // Safely parse a stored JSON value, ignoring corrupted / legacy values
    const safeParse = <T,>(raw: string | null): T | null => {
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? (parsed as T) : null;
      } catch {
        return null;
      }
    };

    const storedTheme = safeParse<Partial<Record<ThemeTarget, ThemeValue>>>(
      localStorage.getItem("theme")
    );
    const storedUserColors = safeParse<Partial<CustomColors>>(
      localStorage.getItem(USER_CUSTOM_COLORS_KEY)
    );

    if (storedTheme) {
      // Merge so missing keys fall back to defaults; ignore invalid values
      const merged = { ...defaultTheme };
      (Object.keys(merged) as ThemeTarget[]).forEach((key) => {
        const value = storedTheme[key];
        if (typeof value === "string") merged[key] = value as ThemeValue;
      });
      setThemeState(merged);
    }

    if (storedUserColors) {
      setCustomColorsState({ ...DEFAULT_THEME_COLORS, ...storedUserColors });
    }
  }, []);

  const [systemTheme, setSystemTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const syncSystem = () => setSystemTheme(mq.matches ? "dark" : "light");
    syncSystem();
    mq.addEventListener("change", syncSystem);
    return () => mq.removeEventListener("change", syncSystem);
  }, []);

  const resolvedTheme: "light" | "dark" =
    theme.global === "dark"
      ? "dark"
      : theme.global === "system"
        ? systemTheme
        : "light";

  // Save and apply theme
  useEffect(() => {
    const root = document.documentElement;
    const effectiveTheme: "light" | "dark" = resolvedTheme;

    // Apply global theme classes and color-scheme
    root.classList.remove("light", "dark");
    root.classList.add(effectiveTheme);
    root.style.colorScheme = effectiveTheme;
    document.body.classList.remove("light", "dark");
    document.body.classList.add(effectiveTheme);
    document.body.dataset.theme = effectiveTheme;

    // Define proper fallback light/dark colors for all components (PrepFord N.4)
    const lightColors: Record<keyof CustomColors, string> = {
      navbar: "#FFFFFF",
      leftSidebar: "#F1F6F4",
      rightSidebar: "#F1F6F4",
      content: "#F1F6F4",
      footer: "#FFFFFF",
      text: "#193B42",
    };

    const darkColors: Record<keyof CustomColors, string> = {
      navbar: "#142033",
      leftSidebar: "#0B1220",
      rightSidebar: "#142033",
      content: "#0B1220",
      footer: "#142033",
      text: "#F8FAFC",
    };

    // Apply component-specific background and text colors
    const components: (keyof CustomColors)[] = ["navbar", "leftSidebar", "rightSidebar", "content", "footer"];
    for (const key of components) {
const componentTheme =
  theme.global === "default"
    ? "default"
    : theme[key as ThemeTarget] === "system"
      ? effectiveTheme
      : theme[key as ThemeTarget];

      if (componentTheme === "default") {
        root.style.setProperty(`--${key}-bg`, DEFAULT_THEME_COLORS[key]);
      } else if (componentTheme === "custom") {
      root.style.setProperty(`--${key}-bg`, effectiveColors[key]);
      } else if (componentTheme === "light") {
        root.style.setProperty(`--${key}-bg`, lightColors[key]);
      } else if (componentTheme === "dark") {
        root.style.setProperty(`--${key}-bg`, darkColors[key]);
      }

    }

    
    // Apply global text color
    root.style.setProperty(
      "--text-color",
      theme.global === "custom"
        ? effectiveColors.text
        : theme.global === "default"
          ? DEFAULT_THEME_COLORS.text
          : effectiveTheme === "dark"
            ? "#F8FAFC"
            : "#193B42"
    );

    // Save to localStorage
    localStorage.setItem("theme", JSON.stringify(theme));
  }, [theme, resolvedTheme, customColors, effectiveColors]);

  const setTheme = (target: ThemeTarget, value: ThemeValue) => {
    setThemeState((prev) => {
      if (target === "global" && (value === "light" || value === "dark" || value === "system")) {
        return {
          ...prev,
          global: value,
          navbar: prev.navbar === "custom" ? "custom" : "system",
          leftSidebar: prev.leftSidebar === "custom" ? "custom" : "system",
          rightSidebar: prev.rightSidebar === "custom" ? "custom" : "system",
          content: prev.content === "custom" ? "custom" : "system",
          footer: prev.footer === "custom" ? "custom" : "system",
        };
      }
      return { ...prev, [target]: value };
    });
  };

  const setCustomColors = (colors: Partial<CustomColors>) => {
  setCustomColorsState((prev) => {
    const updated = { ...(prev ?? DEFAULT_THEME_COLORS), ...colors };
    localStorage.setItem(USER_CUSTOM_COLORS_KEY, JSON.stringify(updated));
    return updated;
  });
};


const resetCustomColors = () => {
  localStorage.removeItem(USER_CUSTOM_COLORS_KEY);
  setCustomColorsState(null);
};


  const toggleTheme = (target: ThemeTarget = "global") => {
    const current = theme[target];
    const isDark = current === "dark";
    const next: ThemeValue = isDark ? "light" : "dark";
    setTheme(target, next);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        customColors,
        setTheme,
        setCustomColors,
        resetCustomColors,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useThemeContext = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useThemeContext must be used within ThemeProvider");
  return context;
};
