"use client";

import React from "react";
import { CUTOPT_TEXT } from "@/data/cutopt-course";
import { type Lesson, LessonCourse } from "./LessonCourse";

/** Gets its lessons from CutOptCourse in ../mdx, which reads the files of the product when the site is built */
export function CutOptLessons({ lessons }: { lessons: Lesson[] }) {
  return <LessonCourse text={CUTOPT_TEXT} lessons={lessons} />;
}
