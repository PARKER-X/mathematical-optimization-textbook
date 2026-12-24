import React from "react";
import Link from "next/link";
import { EquationBlock } from "./EquationBlock";
import {
  ChapterSummary,
  CommonMistake,
  Definition,
  Derivation,
  Exercise,
  ImportantNote,
  NumericalSolution,
  Proof,
  Step,
  Theorem,
  WorkedExample,
} from "./AcademicBlocks";
import { Cite, References } from "./Citations";
import { CutOptMap } from "@/components/service/CutOptMap";
import { CutOptScreen } from "./CutOpt";
import { Advisor, FieldMap } from "./FieldMap";
import { CutOptCourse } from "./CutOptCourse";
import { FileTree } from "./FileTree";
import { PythonCode } from "./PythonCode";
import { CaseChallenges, CaseMessage, CaseModel, CaseNames, CasePlan, CaseSort } from "./CaseStudy";
import { CableMap } from "@/components/case-study/CableMap";
import { SolverLab } from "./SolverLab";
import { MermaidDiagram } from "./MermaidDiagram";
import * as widgets from "@/components/widgets";

export const mdxComponents = {
  EquationBlock,
  Definition,
  Theorem,
  Proof,
  Derivation,
  Step,
  WorkedExample,
  NumericalSolution,
  ImportantNote,
  CommonMistake,
  ChapterSummary,
  Exercise,
  Cite,
  References,
  PythonCode,
  FileTree,
  CutOptScreen,
  Advisor,
  FieldMap,
  CutOptCourse,
  CutOptMap,
  SolverLab,
  CaseMessage,
  CaseSort,
  CableMap,
  CaseNames,
  CaseModel,
  CasePlan,
  CaseChallenges,
  MermaidDiagram,
  ...widgets,
  h2: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      className="mt-10 mb-4 scroll-mt-20 border-b border-hairline pb-2 text-2xl font-bold tracking-tight text-ink"
      {...props}
    >
      {children}
    </h2>
  ),
  h3: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      className="mt-7 mb-3 scroll-mt-20 text-xl font-semibold tracking-tight text-ink"
      {...props}
    >
      {children}
    </h3>
  ),
  // A command or a few lines without a file name. PythonCode shows whole listings.
  pre: ({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) => (
    <pre
      className="not-prose my-5 overflow-x-auto rounded-lg border border-hairline bg-[var(--code-bg)] px-4 py-3 font-mono text-sm leading-6 text-ink"
      {...props}
    >
      {children}
    </pre>
  ),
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

