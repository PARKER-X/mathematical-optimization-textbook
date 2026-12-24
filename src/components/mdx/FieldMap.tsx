import React from "react";
import { FieldMapViz } from "@/components/widgets";
import { getAllChaptersMeta } from "@/lib/content";
import { refText } from "@/lib/numbering.mjs";

/** The map of the field, with the numbers and addresses that the chapters have in this edition. */
export function FieldMap() {
  const links = Object.fromEntries(getAllChaptersMeta().map(({ id, slug }) => [id, { text: refText(id), href: `/chapters/${slug}` }]));
  return <FieldMapViz links={links} />;
}
