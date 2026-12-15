import type { MetadataRoute } from "next";
import { getAllChaptersMeta } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const chapters = getAllChaptersMeta();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://example.vercel.app";

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...chapters.map((ch) => ({
      url: `${baseUrl}/chapters/${ch.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}

