import React from "react";
import type { Metadata } from "next";
import { getAllChaptersMeta, getPartsGrouped } from "@/lib/content";
import { HomeClient } from "@/components/home/HomeClient";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  const parts = getPartsGrouped();
  const chapters = getAllChaptersMeta();
  const firstSlug = chapters[0]?.slug ?? "mathematics-of-decision-making";

  return <HomeClient parts={parts} firstSlug={firstSlug} />;
}

