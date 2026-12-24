import React from "react";
import { AdvisorViz, FieldMapViz } from "@/components/widgets";
import { getAllChaptersMeta } from "@/lib/content";
import { refText } from "@/lib/numbering.mjs";

/** The numbers and addresses that the chapters have in this edition */
const links = () => Object.fromEntries(getAllChaptersMeta().map(({ id, slug }) => [id, { text: refText(id), href: `/chapters/${slug}` }]));

/** The map of the field */
export function FieldMap() {
  return <FieldMapViz links={links()} />;
}

/** From the features of a decision to a model and a method */
export function Advisor() {
  return <AdvisorViz links={links()} />;
}
