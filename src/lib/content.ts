import type { Chapter, ChapterMeta, PartGroup } from "@/types/book";
import { loadBook } from "./book.mjs";
import { extractHeadings } from "./headings.mjs";

export function getAllChaptersMeta(): ChapterMeta[] {
  return loadBook().map(({ content, plainContent, ...meta }) => meta);
}

export function getPartsGrouped(): PartGroup[] {
  const parts = new Map<string, PartGroup>();
  for (const ch of getAllChaptersMeta()) {
    const { part, partTitle, partNumber } = ch;
    const group = parts.get(part) ?? { part, partTitle, partNumber, chapters: [] };
    group.chapters.push(ch);
    parts.set(part, group);
  }
  return [...parts.values()];
}

export function getChapterBySlug(slug: string): Chapter | null {
  const chapter = loadBook().find((ch) => ch.slug === slug);
  if (!chapter) return null;
  const { plainContent, ...rest } = chapter;
  return { ...rest, headings: extractHeadings(plainContent) };
}

export function getAdjacentChapters(slug: string): {
  prev: ChapterMeta | null;
  next: ChapterMeta | null;
} {
  const chapters = getAllChaptersMeta();
  const idx = chapters.findIndex((c) => c.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? chapters[idx - 1] : null,
    next: idx < chapters.length - 1 ? chapters[idx + 1] : null,
  };
}

