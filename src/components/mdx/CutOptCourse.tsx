import React from "react";
import { CutOptLessons } from "@/components/widgets";
import { CUTOPT_LESSONS } from "@/data/cutopt-course";
import { fillLessons } from "@/lib/cutting/course";

/** The CutOpt chapter as a course to click through. */
export function CutOptCourse() {
  return <CutOptLessons lessons={fillLessons(CUTOPT_LESSONS)} />;
}
