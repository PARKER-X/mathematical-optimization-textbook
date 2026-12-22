import type { Chapter, ChapterMeta, HeadingItem, PartGroup } from "@/types/book";
import { loadBook } from "./book.mjs";

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~()[\]{}]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export function extractHeadings(mdxContent: string): HeadingItem[] {
  const lines = mdxContent.split(/\r?\n/);
  const headings: HeadingItem[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (match) {
      const level = match[1].length as 2 | 3;
      const text = match[2]
        .replace(/`/g, "")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .trim();
      headings.push({
        id: slugifyHeading(text),
        text,
        level,
      });
    }
  }

  return headings;
}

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

