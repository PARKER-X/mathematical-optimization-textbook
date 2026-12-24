import type { MetadataRoute } from "next";
import { getAllChaptersMeta } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const chapters = getAllChaptersMeta();

  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...chapters.map((ch) => ({
      url: `${SITE_URL}/chapters/${ch.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}

