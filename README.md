# Mathematical Optimization — Interactive Textbook

**First Principles of Linear, Integer, Mixed-Integer and Nonlinear Programming — From Mathematical Foundations to Real-World Optimization SaaS**

## Architecture & Stack
- **Next.js (App Router)** with static generation (`generateStaticParams`)
- **TypeScript** & **Tailwind CSS**
- **MDX** (`next-mdx-remote/rsc`, `remark-math`, `remark-gfm`, `rehype-katex`)
- **KaTeX** for LaTeX mathematical typesetting
- **Shiki** for server-side Python syntax highlighting
- **Mermaid** + custom interactive SVG mathematical visualizations
- **HiGHS** as WebAssembly and **Pyodide** (Python for browsers), so readers can solve models and run listings on the page
- A search of every section and a PDF of the whole book, both made from the chapters without another package

## Local Development
Needs Node 22.18 or newer.

```bash
npm install
npm run generate-assets
npm run dev
```

## Adding a New Chapter
1. Create a new `.mdx` file in a `content/part-XX-.../` directory with frontmatter (`id`, `title`, `slug`, `description`, `learningObjectives`, `prerequisites`).
2. Add its `id` to `src/data/book-order.mjs` at the position where it belongs. That list alone sets the order and the numbers; file and folder names do not.
3. Write `verify/<slug>.py` and run `npm run verify` until every number is accounted for.
4. Run `npm run check-content` and fix what it reports.
5. Run `npm run build`. It also makes the search index. The book PDF is made separately, as described under "The Book PDF".

## Numbers and References
Never type a chapter, part, equation, theorem, definition, figure or example number. They are worked out from `src/data/book-order.mjs` and from the order of blocks on the page.

Give a block a label when something refers to it: `<EquationBlock label="net-profit" tex="..." />`. Then refer to it:

| Write | Reader sees |
| :--- | :--- |
| `<Ref to="LP-08" />` | Chapter 13, as a link |
| `<Ref to="LP-08" as="short" />` | Ch. 13 (`as` can be `short`, `long`, `number` or `title`) |
| `<Ref to="#net-profit" />` | Eq. (45.1), a block in the same chapter |
| `<Ref to="CASE-01#net-profit" />` | Eq. (45.1), a block in another chapter |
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
3. Run `npm run code`. It runs the files that changed and saves what each one printed beside it, as `workshop.py.out`. Then it tries them in the browser's Python, see [Running in the Browser](#running-in-the-browser). Commit the files, their outputs and `src/data/browser-runs.json`.

`npm run code -- --all` runs every file again and marks any output that is no longer the same as `CHANGED`. Use it after changing a package version.

The build stops if a file or its saved output was changed without running it again, and if a file is missing, prints nothing or is shown nowhere. Reading and building the book needs no Python, because the outputs are saved in the repository.

- **A file that only defines functions** prints nothing, so put a small demo beside it that imports it and prints a result.
- **Code that cannot be run here,** such as SQL or anything that needs a commercial solver, says so on its first line, where readers see it: `# Not run: needs Gurobi, a commercial solver with its own licence.` Use `--` or `//` where the language needs it.
- **A whole application** is a folder with a `pyproject.toml`, such as `cutopt/` in the last chapter. Its files import each other by folder, so they are not run one by one. `npm run code` runs its tests with pytest and its programs `scripts/show_*.py`, whose output the page shows. `npm test` runs its `*.test.ts` files. The page lists all its files with `<FileTree>`, and the build stops if one is missing in the list.
- **No numbers of chapters or examples** in code files. Describe the example in words.

## Running in the Browser
Readers can solve a model of their own and run the Python listings without installing anything. Both happen in a web worker on their own computer, so nothing they type is sent anywhere and the page never freezes.

**A model to change and solve.** `SolverLab` opens on the model in the chapter, already solved, and readers can change it:

```mdx
<SolverLab model="max 40x1 + 50x2; machining: 2x1 + x2 <= 100; assembly: x1 + 2x2 <= 80" />
```

Limits can have names, and a line such as `whole x1, x2`, `yesno y` or `free z` says what kind of variable something is. The solver is HiGHS, the same version that `code/requirements.txt` has for Python. The files in `src/lib/solver/` read the text, solve it, and work out what a solver alone does not say plainly: which limits contradict each other, in which direction a model is unbounded, and how far a stopped search may be from the best value. `npm test` compares it with the saved answers of `npm run trusted`.

**A Run button under a listing.** It appears by itself when `npm run code` could run the listing in Pyodide, the Python for browsers. If the listing needs a package that is not there, the page says so. What the button does was therefore tried before, and the page tells readers whether their run printed the same as the book.

- **Packages:** NumPy, SciPy, CVXPY, highspy and PuLP. PuLP hands its models to the page's own HiGHS, because its usual solver CBC does not run in a browser. OR-Tools and Pyomo are not in Pyodide. To allow another package that Pyodide has, add it to `PACKAGES` in `scripts/browser-python.mjs` and its download size to `src/lib/python/download.ts`.
- **SciPy's optimizer and highspy in one listing** crash Pyodide 314.0.8. Use one of them, or put them in two listings.
- **Downloads:** nothing until a reader presses a button. HiGHS (1.4 MB) comes from this site. Python and its packages (6 to 24 MB) come from the public service cdn.jsdelivr.net, and the button says so.
- **On your computer** the first `npm run code` downloads the same packages, about 18 MB, into `node_modules/.cache/pyodide`.

The workers are not bundled, because Next.js makes workers of an old kind in which Python does not run. `scripts/build-workers.mjs` puts them in `public/workers/` before `npm run dev` and `npm run build`. After changing one, run it again: `node scripts/build-workers.mjs`.

After changing `src/lib/solver/highs.ts`, `src/lib/python/` or the version of Pyodide or HiGHS, run `npm run code`: it tries every listing again, and the build stops until it has. The version of Pyodide is in `package.json` and in `src/lib/python/session.ts`, and a test checks that they agree.

**Licences.** HiGHS and PuLP are under the MIT licence. Their texts are published with them, in `public/workers/highs/` and inside `public/python/pulp-3.3.2.zip`. Pyodide (MPL 2.0) and its packages are not part of this site: readers get them from the public service.

## Checking the Numbers
Every number printed in a rebuilt chapter is worked out by `verify/<chapter slug>.py`, which also says where the number stands on the page:

```python
from book import given, same, says

says("a profit of # USD", 40 * x1 + 30 * x2)              # each # is a number on the page
given("In 1947", "from the source diet-history")            # copied, not worked out
same([x1, x2], solver.x)                                    # two ways of working it out agree
```

`npm run verify` runs the scripts of the chapters that changed. It fails if a number is wrong or badly rounded, and also if there is any number on the page that no line of the script accounts for. It names the file and line each time. `npm run verify -- --all` runs all of them. Both use the same `.venv` as the code listings.

The build stops if a rebuilt chapter has no script, or if the chapter or its script was changed without checking again. Like the listings, the results are saved in the repository, so building needs no Python.

`verify/simplex-algorithm-first-principles.py` is a complete example. The comment at the top of `verify/book.py` has all the rules and lists what is not covered: numbers written as words, subscripts, exponents, and what interactives show. Read those by eye.

## Citing Sources
Every fact about the world, such as a date, a saving or a licence, says where it comes from. Put `<Cite>` right after the claim, before the full stop:

```mdx
Nine clerks needed about 120 working days<Cite source="diet-history" />.
Kuhn's method was later made faster<Cite source="edmonds-karp-1972, tomizawa-1971" />.
```

The page numbers the sources in the order of their first mention and adds a list of references at its end, with links in both directions. The search and the PDF have the same list. Do not type a number or write a "References" section yourself.

To add a source, open it, then add it to `src/data/bibliography.mjs`:

```js
"kuhn-1955": { by: "H. W. Kuhn", title: "The Hungarian method for the assignment problem", in: "Naval Research Logistics Quarterly 2(1–2), 83–97", year: 1955, doi: "10.1002/nav.3800020109", read: "abstract" },
```

`read` says how much of it you read: `record`, `abstract`, `text`, or `page` for a web page, which also needs the day in `seen`. A claim may not go further than what was read. If you only saw the publisher's record, you may say that Kuhn published the method in 1955, but not how fast it is.

The build stops if a source is unknown, incomplete, listed twice or cited nowhere, and if a paragraph or table row names a year or a licence without a source. It cannot see that a sentence about savings or speed needs one, so check those yourself.

## The OR Engine
The interactives do not contain answers. They compute them with the algorithms in `src/lib/or/`, most of them in exact fractions, so the page shows 20/3 where the text says 20/3.

| File | What it does |
| :--- | :--- |
| `fraction.ts` | Exact fractions of any size |
| `simplex.ts` | Linear programs in two phases, with every tableau, the shadow prices, and a proof for each answer: optimal, unbounded or infeasible |
| `basis.ts` | One step of the simplex method as equations and with matrices, and how far a variable can grow before another runs out |
| `standard-form.ts` | Any problem as equations in variables of zero or more, one rule at a time, with the way back, and the point of every basis |
| `dual-simplex.ts` | From the old best basis to the new one after right-hand sides have changed |
| `central-path.ts` | The way of an interior-point method through a region, one point for each size of the barrier |
| `presolve.ts` | A smaller problem with the same best value, one reduction at a time |
| `elimination.ts` | The entries that appear when a sparse matrix is eliminated in a given order |
| `penalty.ts` | The big-M problem of a problem, and its best plan for every size of the penalty |
| `closest.ts` | The point of a polygon that is closest to a given point |
| `contour.ts` | Lines of equal value of a function of two variables, for drawing |
| `cost-curve.ts` | The best plan and value of a problem as one cost, or a mix of costs, changes |
| `value-curve.ts` | How the best value changes with one right-hand side, and over which range a shadow price holds |
| `dual.ts` | The dual of any problem, also with variables that may be negative, and which parts make up the gap between a plan and prices |
| `plane.ts` | Corners and region of a problem with two variables |
| `polyhedron.ts` | Corners, edges and faces of a region in space, in ordinary decimals |
| `branch-and-bound.ts` | Whole-number problems, with the full search tree |
| `classic-models.ts` | Small knapsack, covering, packing, facility and lot sizing problems, with their best plans and bounds |
| `cuts.ts` | Cuts for whole numbers from a mix of limits, rounded down |
| `curve-models.ts` | Five models with switches for a cost curve of four straight pieces |
| `min-cost-flow.ts` | Cheapest flow through a network with capacities |
| `smooth.ts` | Gradient descent with several step rules, momentum, Newton's method and the closest point under a linear limit, in ordinary decimals |
| `curvature.ts` | Reads a formula and finds by rules whether it is convex, as CVXPY does |
| `forces.ts` | Which walls push back against a pull in a plane, and the force that is left |
| `valleys.ts` | The lowest point of a wavy curve with proof: bowls below it, box by box |
| `walls.ts` | Four ways to minimize a bowl behind a round wall: penalty, learned price, barrier, straight models |
| `advisor.ts` | From the features of a decision to a class of model, a method and what it can promise |
| `push-flow.ts` | Pushing flow by hand: open routes, routes that take flow back, and the cut at the end |
| `turns.ts` | Customers who share a few workers, with three rules for who is next |
| `detective.ts` | The smallest conflict, soft limits, a box and a check in words for a broken model |
| `slope-error.ts` | The error of a slope that is guessed from two values, for every step |
| `stop-rules.ts` | A search over depot sites that stops at a proof, a gap or a number of steps |
| `five-ways.ts` | One model in five libraries, line by line, for the figure that compares them |
| `tools.ts` | From the facts of a project to a modeling language and an engine |
| `tours.ts` | A round tour through 40 stops, made shorter by three simple methods |
| `rivals.ts` | Two players with two moves each, and plans with two goals |
| `chain.ts` | Chains of chance, and the best decisions in them |
| `stages.ts` | A box with limited room and a van that gets older, solved from one stage to the next |
| `decompose.ts` | Cutting patterns found one at a time by their prices, and a later cost learned line by line |
| `futures.ts` | Machines bought today for a demand that shows tomorrow: the best plan over several futures |
| `schedule.ts` | Jobs one after the other on one machine: four goals, and the rule that is best for each |
| `stock.ts` | A shop that orders again when its stock is low, run day by day with random customers and trucks |
| `queue.ts` | Queues with random arrivals: the long run from balance equations, and the same queue run event by event |
| `workshop.ts` | The Apex workshop problem, with prices and ranges for its hours |
| `notation.ts`, `explain.ts` | Read a problem as the reader types it, and say in words why each step was taken |

The pictures of an optimization service compute in `src/lib/service/`. Its job table follows the rules of `jobs.py` in the listings of that chapter, and a test sends the same events through both.

It is made for teaching: variables are zero or more, and problems are small. Later chapters add their own algorithms here.

These interactives take any problem, so a chapter can open them on its own example:

```mdx
<SimplexVertexViz problem="max 40x1 + 30x2; 2x1 + x2 <= 10; x1 + 2x2 <= 11" />
<EdgeWalkViz problem="max 40x1 + 30x2; 2x1 + x2 <= 10; x1 + 2x2 <= 11" />
<LPRelaxationBranchBoundViz problem="max 5x1 + 4x2; x1 + x2 <= 4.5; 2x1 + x2 <= 7.2" />
```

`npm test` compares the engine with trusted solvers on more than 1,000 saved problems and takes a few seconds. `npm run build` runs it too. The saved answers come from `tests/or/trusted.py`, which uses HiGHS, OR-Tools, CVXPY and NumPy. When you add an algorithm, add problems for it there, run `npm run trusted` (it uses the same `.venv` as the code listings), and commit `trusted.py.out` with it.

## The Interactives
Interactives are in `src/components/math-viz/`, those of the case studies in `src/components/case-study/`, and a few others in `src/components/interactive/`. They compute with the engine, or for a case study with what its file in `src/lib/cases/studies/` says, and are built from the parts in `src/components/kit/`, so that all of them look and work alike:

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

`npm run build` ends with `scripts/check-pages.mjs`, which stops if a page downloads an interactive it does not show. An interactive that chapters use under another name goes into `SHOWN_BY` there. That happens when something every page uses imports one directly.

- **On paper** the kit leaves out what can only be clicked, keeps the chosen values and lists every step. Printing is always in light colours. Give your own buttons the class `print:hidden`, and look at the print preview.
- **Do not use `useId`** in an interactive. React gives other ids in the browser than on the server when a part of the page loads later.
- **The interactives of the case studies** must give the same answers as the Python listings beside them. `npm test` compares them.

Not built from the kit yet: the sections that the end-to-end product chapter shows, which change when that chapter is rebuilt.

## Search
The search finds sections, not just chapters, and a result opens at its heading. It knows words in the text, headings, formulas, listings and references. `simplex`, `M/M/1`, `theorem 13.1`, `lambda` and `linprog` all work. It leaves out quizzes and what a listing printed.

`npm run generate-assets` makes the index in `public/search/`, which is not committed. `npm run dev` and `npm run build` do that first. The index is many small files, so that a search stays fast however long the book gets:

| File | When a browser loads it |
| :--- | :--- |
| `index.json` | When the reader opens the search: the headings of every section |
| `words/si.json` | When a query has a word that starts with "si": the sections with each such word |
| `text/<slug>.json` | When a section of that chapter is among the results: its text, for the lines below the heading |

Measured on the 52 chapters, opening the search loads 13 KB and a query 40 to 90 KB. With ten times the text these are 120 KB and 60 to 150 KB, and an answer still takes less than 25 milliseconds.

The code is in `src/lib/search/`: `sections.mjs` cuts a chapter into sections, `build.mjs` gives each word its points, and `find.mjs` ranks the results in the browser. A new component whose attributes hold text for readers belongs in `SHOWN` in `sections.mjs`.

## The Book PDF
`npm run pdf` builds the site and prints its pages, so formulas, figures and code look as they do online. It takes a few minutes and needs Chrome or Edge on your computer. If it does not find one, put the path in the variable `CHROME_PATH`. Set `NEXT_PUBLIC_SITE_URL` to have the address of the site on the title page.

It writes `public/mathematical-optimization-textbook.pdf`, and `src/data/book-pdf.json` with the size and page count that the download buttons show. Commit both together. Each new PDF makes the repository several megabytes bigger for good, so make one when a group of chapters is finished, not after every edit. `npm run build` says when the chapters have changed since.

- Chapters are printed one at a time and joined by `scripts/pdf/join.mjs`, which keeps fonts they share only once, turns links between chapters into links inside the PDF, and adds bookmarks for every section.
- It stops if a formula or table is wider than the paper. Give such a formula several lines with `\begin{aligned}`. Readers on a phone then scroll sideways less, too.
- Screen readers get every formula as text, from `src/lib/formula-text.mjs`, which the bookmarks and the search use too.
- How a page looks on paper is set under `@media print` in `src/app/globals.css`, also for readers who print a single chapter. Quizzes are not printed.

## Checking the Content
`npm run check-content` takes a few seconds and names the file and line of every problem. `npm run build` runs it first, then the engine tests, and stops if either finds a problem. It checks:

- **Frontmatter:** every field is present and valid, and there are no others.
- **Formulas:** every formula can be typeset, and no dollar sign, TeX command or `|x|` in a table has slipped out of one.
- **Diagrams:** every Mermaid diagram can be drawn.
- **Links:** every link to a chapter, a place on a page or a file leads somewhere, and no two headings share a link target.
- **Code:** every listing was run since it last changed, also in the browser's Python, and every line guide points at lines that exist.
- **Numbers:** every rebuilt chapter had its numbers checked since it last changed.
- **Derivations:** a `<Derivation>` holds two or more `<Step>` blocks, and every formula in it is typeset.
- **Sources:** every source is complete and cited, and no year or licence stands without one. Exercises are left out.
- **Quizzes and exercises:** exercises only in the chapters listed under `WITH_EXERCISES` in `scripts/check-content.mjs`, for the reasons in `case-studies-prompt.md`. No quizzes; of those chapters, the ones under `NOT_REBUILT` may keep theirs until they are rebuilt.
- **Interface:** no typed chapter numbers or unknown chapter slugs in `src/`, and no typed numbers in `code/`.

`npm run check-links` does the same and also opens every external link and every source, so it needs the internet. For a paper it asks the DOI registry, because many publishers turn scripts away. The build does not run it.

## Deploying to Vercel
1. Push this repository to GitHub.
2. In the [Vercel Dashboard](https://vercel.com/new), import the GitHub repository.
3. Keep the default Next.js build command (`npm run build`), which automatically checks the content, tests the engine, makes the search index and all chapter pages, and checks what each page downloads. The book PDF is not made there, because that needs Chrome: the site offers the one in the repository.
4. Click **Deploy**.

