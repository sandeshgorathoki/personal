// Theme + colors based on the design guidelines.
// Dual theme with dark default; expose hook to read/toggle.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { storage } from "@/src/utils/storage";

export type ThemeName = "dark" | "light";

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceGlass: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  border: string;
  skeleton: string;
  overlay: string;
}

const DARK: ThemeColors = {
  background: "#050505",
  surface: "#121212",
  surfaceGlass: "rgba(18, 18, 18, 0.6)",
  textPrimary: "#FFFFFF",
  textSecondary: "#A0A0A0",
  accent: "#FFFFFF",
  border: "rgba(255, 255, 255, 0.12)",
  skeleton: "#1a1a1a",
  overlay: "rgba(0,0,0,0.4)",
};

const LIGHT: ThemeColors = {
  background: "#FAFAFA",
  surface: "#FFFFFF",
  surfaceGlass: "rgba(255, 255, 255, 0.7)",
  textPrimary: "#050505",
  textSecondary: "#666666",
  accent: "#000000",
  border: "rgba(0, 0, 0, 0.08)",
  skeleton: "#eeeeee",
  overlay: "rgba(0,0,0,0.25)",
};

interface ThemeContextValue {
  name: ThemeName;
  colors: ThemeColors;
  toggle: () => void;
  setTheme: (n: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "wallpaper.theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [name, setName] = useState<ThemeName>("dark");

  useEffect(() => {
    (async () => {
      const stored = await storage.getItem<string>(STORAGE_KEY, "dark");
      if (stored === "light" || stored === "dark") setName(stored);
    })();
  }, []);

  const setTheme = useCallback((n: ThemeName) => {
    setName(n);
    storage.setItem(STORAGE_KEY, n);
  }, []);

  const toggle = useCallback(() => {
    setName((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      storage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ name, colors: name === "dark" ? DARK : LIGHT, toggle, setTheme }),
    [name, toggle, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
