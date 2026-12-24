import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import katex from "katex";
import { ArrowLeft, Target } from "lucide-react";
import {
  getAdjacentChapters,
  getAllChaptersMeta,
  getChapterBySlug,
  getPartsGrouped,
} from "@/lib/content";
import { remarkHeadingIds } from "@/lib/headings.mjs";
import { SHARE_IMAGE } from "@/lib/site";
import { ReadingShell } from "@/components/layout/ReadingShell";
import { CompleteAndNextButton } from "@/components/layout/CompleteAndNextButton";
import { mdxComponents } from "@/components/mdx/MDXComponents";

interface ChapterPageProps {
  params: Promise<{ slug: string }>;
}

/** Every chapter is built ahead, so any other address is a page that does not exist. */
export const dynamicParams = false;

export async function generateStaticParams() {
  const chapters = getAllChaptersMeta();
  return chapters.map((ch) => ({ slug: ch.slug }));
}

export async function generateMetadata({
  params,
}: ChapterPageProps): Promise<Metadata> {
  const { slug } = await params;
  const chapter = getChapterBySlug(slug);
  if (!chapter) return { title: "Chapter Not Found" };
  const title = `Ch. ${chapter.chapterNumber}: ${chapter.title}`;
  const url = `/chapters/${slug}`;
  return {
    title,
    description: chapter.description,
    alternates: { canonical: url },
    openGraph: { title, description: chapter.description, url, type: "article", images: [SHARE_IMAGE] },
  };
}

/** A heading with its $formulas$ typeset, for the list beside the chapter. */
function typeset(heading: string): React.ReactNode {
  const pieces = heading.split(/\$([^$]+)\$/);
  if (pieces.length === 1) return heading;
  return pieces.map((piece, i) =>
    i % 2 === 0 ? piece : <span key={i} dangerouslySetInnerHTML={{ __html: katex.renderToString(piece, { throwOnError: false }) }} />
  );
}

export default async function ChapterPage({ params }: ChapterPageProps) {
  const { slug } = await params;
  const chapter = getChapterBySlug(slug);
  if (!chapter) notFound();

  const parts = getPartsGrouped();
  const { prev, next } = getAdjacentChapters(slug);

  return (
    <ReadingShell
      parts={parts}
      currentSlug={slug}
      headings={chapter.headings.map(({ id, level, text }) => ({ id, level, label: typeset(text) }))}
    >
      {/* Chapter Header */}
      <header className="mb-8 border-b-[1.5px] border-[var(--border-color)] pb-6">
        <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">
          <span className="rounded border border-[var(--border-color)] bg-[#5eead4] px-2 py-0.5 text-slate-950">
            CH. {String(chapter.chapterNumber).padStart(2, "0")}
          </span>
          <span>{chapter.partTitle}</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
          {chapter.title}
        </h1>

        {chapter.description && (
          <p className="mt-3 text-base sm:text-lg text-muted leading-relaxed">
            {chapter.description}
          </p>
        )}

        {chapter.learningObjectives.length > 0 && (
          <div className="brutal-card mt-5 p-4">
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
              <Target className="h-3.5 w-3.5" />
              <span>Learning Objectives</span>
            </div>
            <ul className="space-y-1 text-sm text-ink/90 list-disc pl-5">
              {chapter.learningObjectives.map((obj, i) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
            {chapter.prerequisites.length > 0 && (
              <div className="mt-3 border-t border-hairline pt-2 font-mono text-[11px] text-muted">
                <strong className="text-ink">PREREQUISITES:</strong>{" "}
                {chapter.prerequisites.join(" · ")}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main MDX Body */}
      <div className="prose prose-zinc dark:prose-invert max-w-none prose-headings:font-serif prose-headings:font-bold prose-p:leading-[1.75] prose-a:text-ink prose-a:underline prose-pre:bg-transparent prose-pre:p-0">
        <MDXRemote
          source={chapter.content}
          components={mdxComponents}
          options={{
            blockJS: false,
            blockDangerousJS: true,
            mdxOptions: {
              remarkPlugins: [remarkGfm, remarkMath, remarkHeadingIds],
              rehypePlugins: [rehypeKatex],
            },
          }}
        />
      </div>

      {/* Previous / Next Navigation */}
      <nav
        aria-label="Chapter pagination"
        className="no-print mt-14 grid gap-4 border-t-[1.5px] border-[var(--border-color)] pt-8 sm:grid-cols-2"
      >
        {prev ? (
          <Link
            href={`/chapters/${prev.slug}`}
            className="brutal-btn group flex flex-col rounded-lg bg-surface p-4"
          >
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-muted">
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              Previous Chapter
            </span>
            <span className="mt-1 font-serif font-bold text-sm text-ink">
              {prev.chapterNumber}. {prev.title}
            </span>
          </Link>
        ) : (
          <div />
        )}

        {next && (
          <CompleteAndNextButton
            currentSlug={chapter.slug}
            nextSlug={next.slug}
            nextNumber={next.chapterNumber}
            nextTitle={next.title}
          />
        )}
      </nav>
    </ReadingShell>
  );
}
