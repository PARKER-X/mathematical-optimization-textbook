"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { FontSizeOption } from "@/types/book";
import { loadProgress, setFontSizePreference } from "@/lib/progress";

interface ThemeContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  fontSize: FontSizeOption;
  setFontSize: (size: FontSizeOption) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  fontSize: "lg",
  setFontSize: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [fontSize, setFontSizeState] = useState<FontSizeOption>("lg");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("math-opt-theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const initial =
      savedTheme === "dark" || savedTheme === "light"
        ? savedTheme
        : prefersDark
          ? "dark"
          : "light";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");

    const progress = loadProgress();
    setFontSizeState(progress.fontSize);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      window.localStorage.setItem("math-opt-theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  };

  const setFontSize = (size: FontSizeOption) => {
    setFontSizeState(size);
    setFontSizePreference(size);
  };

  return (
    <ThemeContext.Provider
      value={{ theme, toggleTheme, fontSize, setFontSize }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

