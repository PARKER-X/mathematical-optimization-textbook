# Mathematical Optimization — Interactive Textbook

**First Principles of Linear, Integer, Mixed-Integer and Nonlinear Programming — From Mathematical Foundations to Real-World Optimization SaaS**

## Architecture & Stack
- **Next.js (App Router)** with static generation (`generateStaticParams`)
- **TypeScript** & **Tailwind CSS**
- **MDX** (`next-mdx-remote/rsc`, `remark-math`, `remark-gfm`, `rehype-katex`)
- **KaTeX** for LaTeX mathematical typesetting
- **Shiki** for server-side Python syntax highlighting
- **Mermaid** + custom interactive SVG mathematical visualizations
- **PDFKit** build-time complete textbook PDF + `@media print` chapter PDF/print

## Local Development
```bash
npm install
npm run generate-assets
npm run dev
```

## Adding a New Chapter
1. Create a new `.mdx` file in the appropriate `content/part-XX-.../` directory with frontmatter (`title`, `slug`, `part`, `partTitle`, `partNumber`, `chapterNumber`, `description`, `learningObjectives`, `prerequisites`, `readingTime`).
2. Run `npm run generate-assets` (or `npm run build`) to regenerate `public/search-index.json` and `public/mathematical-optimization-textbook.pdf`.

## Deploying to Vercel
1. Push this repository to GitHub.
2. In the [Vercel Dashboard](https://vercel.com/new), import the GitHub repository.
3. Keep the default Next.js build command (`npm run build`), which automatically generates the static search index, complete book PDF, and all static chapter routes.
4. Click **Deploy**.

