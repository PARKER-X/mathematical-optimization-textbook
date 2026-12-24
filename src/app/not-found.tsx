import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page Not Found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <h1 className="font-serif text-4xl font-extrabold tracking-tight text-ink">This page does not exist</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        The address may have a typing mistake, or the link that brought you here is old. Every chapter is in the table of
        contents.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/#curriculum"
          className="brutal-btn rounded-lg bg-[#5eead4] px-5 py-2.5 text-sm font-bold text-slate-950"
        >
          Table of contents
        </Link>
        <Link href="/" className="brutal-btn rounded-lg bg-surface px-5 py-2.5 text-sm font-bold text-ink">
          Start page
        </Link>
      </div>
    </main>
  );
}
