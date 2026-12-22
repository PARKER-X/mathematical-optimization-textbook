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
Needs Node 22.18 or newer.

```bash
npm install
npm run generate-assets
npm run dev
```

## Adding a New Chapter
1. Create a new `.mdx` file in a `content/part-XX-.../` directory with frontmatter (`id`, `title`, `slug`, `description`, `learningObjectives`, `prerequisites`, `readingTime`).
2. Add its `id` to `src/data/book-order.mjs` at the position where it belongs. That list alone sets the order and the numbers; file and folder names do not.
3. Write `verify/<slug>.py` and run `npm run verify` until every number is accounted for.
4. Run `npm run check-content` and fix what it reports.
5. Run `npm run generate-assets` (or `npm run build`) to regenerate `public/search-index.json` and `public/mathematical-optimization-textbook.pdf`.

## Numbers and References
Never type a chapter, part, equation, theorem, definition, figure or example number. They are worked out from `src/data/book-order.mjs` and from the order of blocks on the page.

Give a block a label when something refers to it: `<EquationBlock label="net-profit" tex="..." />`. Then refer to it:

| Write | Reader sees |
| :--- | :--- |
| `<Ref to="LP-08" />` | Chapter 13, as a link |
| `<Ref to="LP-08" as="short" />` | Ch. 13 (`as` can be `short`, `long`, `number` or `title`) |
| `<Ref to="#net-profit" />` | Eq. (45.1), a block in the same chapter |
| `<Ref to="APP-03#net-profit" />` | Eq. (45.1), a block in another chapter |
| `<Ref to="LP-01..LP-10, SOL-02" />` | Chapters 8–15 and 41 |
| `<Ref to="part:linear-programming" />` | Part II |

`<Ref>` works in ordinary text. Inside quoted attributes, diagrams, code and frontmatter, write `[[LP-08]]` or `[[LP-08|short]]`, which gives the same words without a link. In `.ts` and `.tsx` files use `refText("LP-08", "short")` from `src/lib/numbering.mjs`.

An unknown ID or label, a repeated label, or a number typed by hand stops `npm run build` and names the file and line.

## Code Listings
The code a reader sees is a file that was run, shown with what it printed. Each listing is a file in `code/<chapter slug>/`, and the page only names it:

```mdx
<PythonCode file="workshop.py" />
```

To add or change one:

1. Install the Python packages once, into `.venv` in this folder. This needs Python 3.11 and downloads about 130 MB.
   ```bash
   python -m venv .venv
   .venv/Scripts/python -m pip install -r code/requirements.txt    # on macOS and Linux: .venv/bin/python
   ```
2. Write the file and name it in the chapter.
3. Run `npm run code`. It runs the files that changed and saves what each one printed beside it, as `workshop.py.out`. Commit both.

`npm run code -- --all` runs every file again and marks any output that is no longer the same as `CHANGED`. Use it after changing a package version.

The build stops if a file or its saved output was changed without running it again, and if a file is missing, prints nothing or is shown nowhere. Reading and building the book needs no Python, because the outputs are saved in the repository.

- **A file that only defines functions** prints nothing, so put a small demo beside it that imports it and prints a result.
- **Code that cannot be run here,** such as SQL or anything that needs a commercial solver, says so on its first line, where readers see it: `# Not run: needs Gurobi, a commercial solver with its own licence.` Use `--` or `//` where the language needs it.
- **No numbers of chapters or examples** in code files. Describe the example in words.

## Checking the Numbers
Every number printed in a rebuilt chapter is worked out by `verify/<chapter slug>.py`, which also says where the number stands on the page:

```python
from book import given, same, says

says("a profit of # USD", 40 * x1 + 30 * x2)              # each # is a number on the page
given("In 1947", "from Dantzig's own account, see Sources")  # copied, not worked out
same([x1, x2], solver.x)                                    # two ways of working it out agree
```

`npm run verify` runs the scripts of the chapters that changed. It fails if a number is wrong or badly rounded, and also if there is any number on the page that no line of the script accounts for. It names the file and line each time. `npm run verify -- --all` runs all of them. Both use the same `.venv` as the code listings.

The build stops if a rebuilt chapter has no script, or if the chapter or its script was changed without checking again. Like the listings, the results are saved in the repository, so building needs no Python.

`verify/simplex-algorithm-first-principles.py` is a complete example. The comment at the top of `verify/book.py` has all the rules and lists what is not covered: numbers written as words, subscripts, exponents, and what interactives show. Read those by eye.

## The OR Engine
The interactives do not contain answers. They compute them with the algorithms in `src/lib/or/`, most of them in exact fractions, so the page shows 20/3 where the text says 20/3.

| File | What it does |
| :--- | :--- |
| `fraction.ts` | Exact fractions of any size |
| `simplex.ts` | Linear programs in two phases, with every tableau, the shadow prices, and a proof for each answer: optimal, unbounded or infeasible |
| `value-curve.ts` | How the best value changes with one right-hand side, and over which range a shadow price holds |
| `plane.ts` | Corners and region of a problem with two variables |
| `branch-and-bound.ts` | Whole-number problems, with the full search tree |
| `min-cost-flow.ts` | Cheapest flow through a network with capacities |
| `smooth.ts` | Gradient descent, Newton's method and the closest point under a linear limit, in ordinary decimals |
| `workshop.ts` | The Apex workshop problem, in the format of the API lessons |
| `notation.ts`, `explain.ts` | Read a problem as the reader types it, and say in words why each step was taken |

It is made for teaching: variables are zero or more, and problems are small. Later chapters add their own algorithms here.

Two interactives take any problem, so a chapter can open them on its own example:

```mdx
<SimplexVertexViz problem="max 40x1 + 30x2; 2x1 + x2 <= 10; x1 + 2x2 <= 11" />
<LPRelaxationBranchBoundViz problem="max 5x1 + 4x2; x1 + x2 <= 4.5; 2x1 + x2 <= 7.2" />
```

`npm test` compares the engine with trusted solvers on 1,000 saved problems and takes a few seconds. `npm run build` runs it too. The saved answers come from `tests/or/trusted.py`, which uses HiGHS, OR-Tools, CVXPY and NumPy. When you add an algorithm, add problems for it there, run `npm run trusted` (it uses the same `.venv` as the code listings), and commit `trusted.py.out` with it.

## The Interactives
Interactives are in `src/components/math-viz/`, and those of one case study or the product chapters in `src/components/interactive/`. They compute with the engine, or for a case study with its own model in `src/lib/cases/`, and are built from the parts in `src/components/kit/`, so that all of them look and work alike:

| File | What it has |
| :--- | :--- |
| `Widget.tsx` | The frame: title, explanation, main result, and two or three things to try. `Columns` puts a picture beside its controls, `Facts` shows small results, `Remark` says what they mean |
| `Controls.tsx` | `Slider`, `Choice`, `Checkbox`, and `Presets` for ready-made examples |
| `Steps.tsx` | Walks through an algorithm one step at a time. `AtStep` shows the picture that belongs to the step |
| `Plot.tsx` | A picture with two axes, with `Curve`, `Dot`, `Note` and `Key`, and the two colours that colour-blind readers can tell apart |
| `LpPicture.tsx` | The feasible region of a problem with two variables |
| `ProblemEditor.tsx` | Lets readers type their own problem |
| `Bars.tsx` | How much of something is used |

To add one:

1. Write it with these parts, in a file that starts with `"use client"` and exports a component of the same name.
2. Add a line for it to `src/components/widgets.tsx`. Chapters can then use it, and only the pages that show it download it.
3. Use it in a chapter: `<MyInteractive />`.

`npm run build` ends with `scripts/check-pages.mjs`, which stops if a page downloads an interactive it does not show. That happens when something every page uses imports one directly.

- **On paper** the kit leaves out what can only be clicked, keeps the chosen values and lists every step. Printing is always in light colours. Give your own buttons the class `print:hidden`, and look at the print preview.
- **Do not use `useId`** in an interactive. React gives other ids in the browser than on the server when a part of the page loads later.
- **The interactives of the case studies** must give the same answers as the Python listings beside them. `npm test` compares them.

Not built from the kit yet: the sections that the end-to-end product chapter shows, which change when that chapter is rebuilt.

## Checking the Content
`npm run check-content` takes a few seconds and names the file and line of every problem. `npm run build` runs it first, then the engine tests, and stops if either finds a problem. It checks:

- **Frontmatter:** every field is present and valid, and there are no others.
- **Formulas:** every formula can be typeset, and no dollar sign, TeX command or `|x|` in a table has slipped out of one.
- **Diagrams:** every Mermaid diagram can be drawn.
- **Links:** every link to a chapter, a place on a page or a file leads somewhere, and no two headings share a link target.
- **Code:** every listing was run since it last changed, and every line guide points at lines that exist.
- **Numbers:** every rebuilt chapter had its numbers checked since it last changed.
- **Banned components:** no quizzes, exercises or plain-text derivations. Chapters listed under `NOT_REBUILT` in `scripts/check-content.mjs` may keep theirs until they are rebuilt.
- **Interface:** no typed chapter numbers or unknown chapter slugs in `src/`, and no typed numbers in `code/`.

`npm run check-links` does the same and also opens every external link, so it needs the internet. The build does not run it.

## Deploying to Vercel
1. Push this repository to GitHub.
2. In the [Vercel Dashboard](https://vercel.com/new), import the GitHub repository.
3. Keep the default Next.js build command (`npm run build`), which automatically checks the content, tests the engine, generates the static search index, complete book PDF, and all static chapter routes, and checks what each page downloads.
4. Click **Deploy**.

