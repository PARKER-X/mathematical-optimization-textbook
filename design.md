# Design Specification

## 1. Visual Language & Philosophy
- **Aesthetic**: Restrained, high-craft academic publishing meets modern technical documentation. Inspired by university lecture notes, Tufte-style clarity, and clean documentation sites.
- **Principles**:
  - Comfortable whitespace and generous line-height (`1.72` for prose).
  - No gratuitous gradients, neon glows, or cluttered card grids inside reading prose.
  - Clear typographic hierarchy that keeps focus on mathematical arguments.
  - Subtle, purposeful transitions (`150ms–200ms ease`).

## 2. Color Palette
### Light Theme (Paper / Editorial)
- **Background**: `#FAF9F6` (warm archival paper) / `#FFFFFF` (elevated surfaces)
- **Foreground (Primary Text)**: `#18181B` (deep charcoal ink)
- **Muted Text**: `#52525B`
- **Border / Hairline**: `#E4E4E7`
- **Primary Accent**: `#1E3A5F` (Oxford academic navy)
- **Secondary Accent**: `#B45309` (warm amber for highlights, active constraints, warnings)
- **Success / Optimal**: `#15803D` (forest green)

### Dark Theme (Slate Study)
- **Background**: `#0F1117` (deep slate) / `#161922` (elevated surface)
- **Foreground (Primary Text)**: `#F4F4F5`
- **Muted Text**: `#A1A1AA`
- **Border / Hairline**: `#27272A`
- **Primary Accent**: `#60A5FA` (crisp sky blue)
- **Secondary Accent**: `#F59E0B` (amber)
- **Success / Optimal**: `#4ADE80`

## 3. Typography
- **Body Prose**: `Newsreader` or `Source Serif 4` / `Inter` (clean sans-serif UI + highly legible serif or geometric sans for long-form technical reading). We will load `Inter` (UI & headings), `Source Serif 4` (optional/editorial accents), and `JetBrains Mono` (code, solver logs, parameters) via `next/font/google`.
- **Mathematics**: KaTeX Computer Modern (`KaTeX_Main`, `KaTeX_Math`) for authentic textbook typesetting.
- **Measure**: `max-w-[72ch]` for center reading column.
- **Adjustable Font Size**: Small (`15px`), Medium (`17px`, default), Large (`19px`) persisted in `localStorage`.

## 4. Layout & Responsive Behavior
### Homepage
- Clean editorial hero with book metadata, action buttons ("Start Reading", "Download Full PDF"), and a compact progress summary.
- Structured 2-column or centered layout for Topics, Prerequisites, Learning Roadmap, Featured Interactive Preview, and expandable 8-Part Table of Contents.

### Reading Interface (`/chapters/[slug]`)
- **Desktop (`>= 1280px`)**:
  - Sticky Top Bar (`56px` height): Book title, search bar (`Cmd/Ctrl+K`), font size toggle, theme toggle, PDF actions.
  - Left Sidebar (`280px` fixed): Collapsible part/chapter tree, completion checkmarks, progress bar.
  - Center Content (`minmax(0, 1fr)` centered `72ch`): Chapter header, learning objectives, MDX prose, equations, interactive graphs, exercises, prev/next footer.
  - Right Sidebar (`240px` fixed): "On this page" auto-TOC with active section indicator, quick actions (Print, Download Chapter PDF).
- **Tablet (`768px – 1279px`)**: Left sidebar becomes a slide-over drawer; Right TOC either collapses into a top dropdown or drawer.
- **Mobile (`< 768px`)**: Single-column reading with sticky header triggers for Chapter Navigation drawer and On-This-Page drawer. Equations and tables scroll horizontally without breaking page width.

## 5. Pedagogical Callouts & Components
- **Definition / Theorem / Proof**: Left-bordered academic blocks with subtle tint, serif/bold header, and Q.E.D. (`\blacksquare`) marker for proofs.
- **Derivation / Step**: Numbered steps in one card, all visible on screen and on paper, with typeset formulas and the reason for each step in words.
- **EquationBlock**: Centered display math with right-aligned equation number `(1.1)` and hover-reveal "Copy LaTeX" button.
- **WorkedExample & NumericalSolution**: Structured step-by-step container with clear "Problem" and "Solution" separation.
- **Exercise & ExpandableSolution**: Numbered difficulty badge (`Beginner`, `Intermediate`, `Advanced`) with accessible `<details>`-style smooth toggle for solutions.
- **ImportantNote / CommonMistake**: Restrained callout banners with Lucide icons.

