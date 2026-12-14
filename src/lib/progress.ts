"use client";

import type { FontSizeOption, ReadingProgressState } from "@/types/book";

const STORAGE_KEY = "math-opt-textbook-progress-v1";

const DEFAULT_STATE: ReadingProgressState = {
  completedSlugs: [],
  lastReadSlug: null,
  fontSize: "md",
};

export function loadProgress(): ReadingProgressState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ReadingProgressState>;
    return {
      completedSlugs: Array.isArray(parsed.completedSlugs)
        ? parsed.completedSlugs
        : [],
      lastReadSlug:
        typeof parsed.lastReadSlug === "string" ? parsed.lastReadSlug : null,
      fontSize:
        parsed.fontSize === "sm" ||
        parsed.fontSize === "md" ||
        parsed.fontSize === "lg"
          ? parsed.fontSize
          : "md",
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveProgress(next: ReadingProgressState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("math-opt-progress-change"));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleChapterComplete(slug: string): ReadingProgressState {
  const current = loadProgress();
  const exists = current.completedSlugs.includes(slug);
  const completedSlugs = exists
    ? current.completedSlugs.filter((s) => s !== slug)
    : [...current.completedSlugs, slug];
  const next = { ...current, completedSlugs };
  saveProgress(next);
  return next;
}

export function setLastRead(slug: string): void {
  const current = loadProgress();
  if (current.lastReadSlug === slug) return;
  saveProgress({ ...current, lastReadSlug: slug });
}

export function setFontSizePreference(fontSize: FontSizeOption): void {
  const current = loadProgress();
  saveProgress({ ...current, fontSize });
}

