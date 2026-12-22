import React from "react";
import Link from "next/link";
import { EquationBlock } from "./EquationBlock";
import {
  ChapterSummary,
  CommonMistake,
  Definition,
  Exercise,
  ExpandableSolution,
  ImportantNote,
  NumericalSolution,
  Proof,
  Theorem,
  WorkedExample,
} from "./AcademicBlocks";
import { PythonCode } from "./PythonCode";
import { MermaidDiagram } from "./MermaidDiagram";
import { LPFeasibleRegionViz } from "@/components/math-viz/LPFeasibleRegionViz";
import { GradientDescentViz } from "@/components/math-viz/GradientDescentViz";
import { ConvexVsNonconvexViz } from "@/components/math-viz/ConvexVsNonconvexViz";
import { LPRelaxationBranchBoundViz } from "@/components/math-viz/LPRelaxationBranchBoundViz";
import { SimplexVertexViz } from "@/components/math-viz/SimplexVertexViz";
import { KKTViz } from "@/components/math-viz/KKTViz";
import { ConstraintBuilderLab } from "@/components/math-viz/ConstraintBuilderLab";
import { BigMRelaxationGapViz } from "@/components/math-viz/BigMRelaxationGapViz";
import { SensitivityRangeViz } from "@/components/math-viz/SensitivityRangeViz";
import { NewtonVsGradient2D } from "@/components/math-viz/NewtonVsGradient2D";
import { NetworkMinCostFlowViz } from "@/components/math-viz/NetworkMinCostFlowViz";
import { QuickCheck } from "./QuickCheck";
import { StepDerivation } from "./StepDerivation";
import { NumericCheck } from "./NumericCheck";
import { AnnotatedCodeExplorer } from "./AnnotatedCodeExplorer";
import { CaseStudySandbox } from "@/components/interactive/CaseStudySandbox";
import { ProjectExplorer } from "@/components/interactive/ProjectExplorer";
import { SolverGraphSection } from "@/components/interactive/SolverGraphSection";
import { FastApiConsoleSection } from "@/components/interactive/FastApiConsoleSection";
import { DataFlowMatrixSection } from "@/components/interactive/DataFlowMatrixSection";
import { TwelveLessonCourse } from "@/components/interactive/TwelveLessonCourse";
import { LiveLabSimulator } from "@/components/interactive/LiveLabSimulator";
import { slugifyHeading } from "@/lib/content";

function extractText(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(extractText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return extractText(children.props.children);
  }
  return "";
}

export const mdxComponents = {
  EquationBlock,
  Definition,
  Theorem,
  Proof,
  WorkedExample,
  NumericalSolution,
  ImportantNote,
  CommonMistake,
  ChapterSummary,
  Exercise,
  ExpandableSolution,
  PythonCode,
  MermaidDiagram,
  LPFeasibleRegionViz,
  GradientDescentViz,
  ConvexVsNonconvexViz,
  LPRelaxationBranchBoundViz,
  SimplexVertexViz,
  KKTViz,
  ConstraintBuilderLab,
  BigMRelaxationGapViz,
  SensitivityRangeViz,
  NewtonVsGradient2D,
  NetworkMinCostFlowViz,
  QuickCheck,
  StepDerivation,
  NumericCheck,
  AnnotatedCodeExplorer,
  CaseStudySandbox,
  ProjectExplorer,
  SolverGraphSection,
  FastApiConsoleSection,
  DataFlowMatrixSection,
  TwelveLessonCourse,
  LiveLabSimulator,
  h2: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => {
    const id = slugifyHeading(extractText(children));
    return (
      <h2
        id={id}
        className="mt-10 mb-4 scroll-mt-20 border-b border-hairline pb-2 text-2xl font-bold tracking-tight text-ink"
        {...props}
      >
        {children}
      </h2>
    );
  },
  h3: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => {
    const id = slugifyHeading(extractText(children));
    return (
      <h3
        id={id}
        className="mt-7 mb-3 scroll-mt-20 text-xl font-semibold tracking-tight text-ink"
        {...props}
      >
        {children}
      </h3>
    );
  },
  // Prefetch is off because a chapter can link to dozens of others.
  a: ({ href = "", children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) =>
    href.startsWith("/") ? (
      <Link href={href} prefetch={false} {...props}>
        {children}
      </Link>
    ) : (
      <a href={href} {...props}>
        {children}
      </a>
    ),
  table: ({ children, ...props }: React.TableHTMLAttributes<HTMLTableElement>) => (
    <div className="my-6 overflow-x-auto rounded-lg border border-hairline">
      <table className="min-w-full divide-y divide-hairline text-sm" {...props}>
        {children}
      </table>
    </div>
  ),
  th: ({ children, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
    <th
      className="bg-[var(--bg-subtle)] px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-ink"
      {...props}
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
    <td className="border-t border-hairline px-4 py-2.5 text-ink/90" {...props}>
      {children}
    </td>
  ),
};

