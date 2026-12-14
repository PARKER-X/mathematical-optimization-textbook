import React from "react";
import { getAllChaptersMeta, getPartsGrouped } from "@/lib/content";
import { HomeClient } from "@/components/home/HomeClient";

export default function HomePage() {
  const parts = getPartsGrouped();
  const chapters = getAllChaptersMeta();
  const firstSlug = chapters[0]?.slug ?? "mathematics-of-decision-making";

  return <HomeClient parts={parts} firstSlug={firstSlug} />;
}

