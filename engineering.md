# Engineering Specification

## 1. Technology Stack
- **Framework**: Next.js (App Router, Static Site Generation via `generateStaticParams`).
- **Language**: TypeScript (strict mode).
- **Styling**: Tailwind CSS + CSS custom properties for light/dark themes and `@media print`.
- **Content Engine**: Modular `.mdx` files parsed at build time with `gray-matter` and compiled with `next-mdx-remote/rsc` + `remark-math` + `rehype-katex` + `remark-gfm`.
- **Mathematics**: `katex` (server-rendered HTML + CSS, zero client-side math flicker).
- **Code Highlighting**: `shiki` (build-time server-side syntax highlighting for Python, JSON, SQL, Bash).
- **Diagrams**: `mermaid` (client-side SVG rendering synchronized with active theme) + custom interactive SVG/Canvas mathematical components.
- **Icons**: `lucide-react`.
- **PDF Generation**: Build-time Python/ReportLab or Node script generating `public/mathematical-optimization-textbook.pdf`, plus per-chapter print/PDF stylesheets.

## 2. Folder Structure
```text
├── content/
│   ├── part-01-foundations/
│   ├── part-02-linear-programming/
│   ├── part-03-integer-programming/
│   ├── part-04-nonlinear-programming/
│   ├── part-05-advanced-or/
│   ├── part-06-python-solvers/
│   ├── part-07-case-studies/
│   └── part-08-optimization-saas/
├── public/
│   └── mathematical-optimization-textbook.pdf
├── scripts/
│   ├── generate-pdf.mjs          # Build-time static PDF generator
│   └── generate-search-index.mjs # Build-time JSON search index
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx              # Homepage
│   │   ├── chapters/[slug]/page.tsx
│   │   ├── sitemap.ts
│   │   └── robots.ts
│   ├── components/
│   │   ├── layout/               # Header, Sidebars, MobileDrawers, ThemeProvider
│   │   ├── mdx/                  # Theorem, Definition, Proof, EquationBlock, Exercise, PythonCode
│   │   ├── math-viz/             # Interactive LP, Simplex, GradientDescent, BranchAndBound, Convexity, KKT
│   │   └── search/               # SearchModal (Ctrl+K)
│   ├── lib/
│   │   ├── content.ts            # Chapter loader, TOC extractor, Part metadata
│   │   └── progress.ts           # localStorage progress & preferences helpers
│   └── types/
│       └── book.ts               # TypeScript interfaces for chapters, parts, search
├── product.md
├── design.md
└── engineering.md
```

## 3. MDX Content Strategy
Each chapter `.mdx` file contains YAML frontmatter:
```yaml
id: START-02
title: "The Mathematics of Decision Making"
slug: "mathematics-of-decision-making"
description: "..."
learningObjectives:
  - "..."
prerequisites:
  - "..."
readingTime: "20 min"
```
To add a chapter, put its `.mdx` file in a `content/part-XX-.../` folder, add its ID to `src/data/book-order.mjs`, and run `npm run build` (which regenerates static routes, search index, and the complete book PDF). Part, chapter, equation and figure numbers are worked out from that order; the README explains how to refer to them.

## 4. PDF Generation Strategy
- **Complete Book PDF**: Generated during `prebuild` / `npm run generate-pdf` into `public/mathematical-optimization-textbook.pdf`. Uses a clean academic layout with cover page, table of contents, page numbers, chapter headings, equations, and code blocks.
- **Current Chapter PDF / Print**: Dedicated `@media print` CSS hides navigation chrome, expands all solutions/details if desired, formats equations and code cleanly, and triggers `window.print()` (allowing instant "Save as PDF" or physical printing).

## 5. Quality Assurance & Deployment
- Static generation (`next build`) verified with zero TypeScript or ESLint errors.
- Deployed seamlessly to **Vercel** via GitHub integration (`next build` outputs static pages + `public/` assets).
- No hardcoded `localhost` URLs or server-side secrets required.

