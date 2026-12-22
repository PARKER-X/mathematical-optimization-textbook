export interface ChapterMeta {
  /** Permanent ID such as LP-05. Numbers change when chapters are inserted; this does not. */
  id: string;
  title: string;
  slug: string;
  part: string;
  partTitle: string;
  partNumber: number;
  chapterNumber: number;
  description: string;
  learningObjectives: string[];
  prerequisites: string[];
  readingTime: string;
}

export interface HeadingItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface Chapter extends ChapterMeta {
  content: string;
  headings: HeadingItem[];
}

export interface PartGroup {
  part: string;
  partTitle: string;
  partNumber: number;
  chapters: ChapterMeta[];
}

export interface SearchDocument {
  slug: string;
  title: string;
  partTitle: string;
  chapterNumber: number;
  description: string;
  excerpt: string;
  bodyText: string;
}

export type FontSizeOption = "sm" | "md" | "lg";

export interface ReadingProgressState {
  completedSlugs: string[];
  lastReadSlug: string | null;
  fontSize: FontSizeOption;
}

