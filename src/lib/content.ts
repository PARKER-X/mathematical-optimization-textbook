import fs from "fs";
import path from "path";
import matter from "gray-matter";
import type { Chapter, ChapterMeta, HeadingItem, PartGroup } from "@/types/book";

const CONTENT_DIR = path.join(process.cwd(), "content");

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

function getAllMdxFiles(): string[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  const entries = fs.readdirSync(CONTENT_DIR, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const partDir = path.join(CONTENT_DIR, entry.name);
      const partFiles = fs
        .readdirSync(partDir)
        .filter((f) => f.endsWith(".mdx") || f.endsWith(".md"))
        .map((f) => path.join(partDir, f));
      files.push(...partFiles);
    }
  }

  return files;
}

export function getAllChaptersMeta(): ChapterMeta[] {
  const files = getAllMdxFiles();
  const chapters: ChapterMeta[] = files.map((filePath) => {
    const raw = fs.readFileSync(filePath, "utf-8");
    const { data } = matter(raw);
    return {
      title: String(data.title ?? "Untitled Chapter"),
      slug: String(data.slug ?? path.basename(filePath, path.extname(filePath))),
      part: String(data.part ?? "part-01-foundations"),
      partTitle: String(data.partTitle ?? "Part I"),
      partNumber: Number(data.partNumber ?? 1),
      chapterNumber: Number(data.chapterNumber ?? 1),
      description: String(data.description ?? ""),
      learningObjectives: Array.isArray(data.learningObjectives)
        ? data.learningObjectives.map(String)
        : [],
      prerequisites: Array.isArray(data.prerequisites)
        ? data.prerequisites.map(String)
        : [],
      readingTime: String(data.readingTime ?? "15 min"),
    };
  });

  return chapters.sort((a, b) => {
    if (a.partNumber !== b.partNumber) return a.partNumber - b.partNumber;
    return a.chapterNumber - b.chapterNumber;
  });
}

export function getPartsGrouped(): PartGroup[] {
  const chapters = getAllChaptersMeta();
  const map = new Map<string, PartGroup>();

  for (const ch of chapters) {
    const existing = map.get(ch.part);
    if (existing) {
      existing.chapters.push(ch);
    } else {
      map.set(ch.part, {
        part: ch.part,
        partTitle: ch.partTitle,
        partNumber: ch.partNumber,
        chapters: [ch],
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.partNumber - b.partNumber);
}

export function getChapterBySlug(slug: string): Chapter | null {
  const files = getAllMdxFiles();
  for (const filePath of files) {
    const raw = fs.readFileSync(filePath, "utf-8");
    const { data, content } = matter(raw);
    const fileSlug = String(
      data.slug ?? path.basename(filePath, path.extname(filePath))
    );
    if (fileSlug === slug) {
      return {
        title: String(data.title ?? "Untitled Chapter"),
        slug: fileSlug,
        part: String(data.part ?? "part-01-foundations"),
        partTitle: String(data.partTitle ?? "Part I"),
        partNumber: Number(data.partNumber ?? 1),
        chapterNumber: Number(data.chapterNumber ?? 1),
        description: String(data.description ?? ""),
        learningObjectives: Array.isArray(data.learningObjectives)
          ? data.learningObjectives.map(String)
          : [],
        prerequisites: Array.isArray(data.prerequisites)
          ? data.prerequisites.map(String)
          : [],
        readingTime: String(data.readingTime ?? "15 min"),
        content,
        headings: extractHeadings(content),
      };
    }
  }
  return null;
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

