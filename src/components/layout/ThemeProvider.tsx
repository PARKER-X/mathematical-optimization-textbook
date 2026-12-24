"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { FontSizeOption } from "@/types/book";
import { loadProgress, saveTextSize } from "@/lib/progress";

interface ThemeContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  textSize: FontSizeOption;
  setTextSize: (size: FontSizeOption) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  textSize: "md",
  setTextSize: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [textSize, setTextSizeState] = useState<FontSizeOption>("md");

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
    setTextSizeState(progress.textSize);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      window.localStorage.setItem("math-opt-theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  };

  const setTextSize = (size: FontSizeOption) => {
    setTextSizeState(size);
    saveTextSize(size);
  };

  return (
    <ThemeContext.Provider
      value={{ theme, toggleTheme, textSize, setTextSize }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

