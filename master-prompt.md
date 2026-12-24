# Master prompt: writing the interactive Operations Research book

**How to use it.** Open a new session in this repository and send one line:

| To do this | Send |
| :--- | :--- |
| Build the platform first | `Follow master-prompt.md. Do the next platform task from roadmap.md.` |
| Write or rebuild a chapter | `Follow master-prompt.md. Build chapter LP-05.` |
| Carry on | `Follow master-prompt.md. Build the next planned chapter in the current wave.` |
| Check finished work | `Follow master-prompt.md. Audit chapter LP-05 and fix what you find.` |

One chapter per session gives the best results. Everything below is the prompt.

---

## 1. Your job

You are writing the best Operations Research book on the web: complete, interactive, correct, and built from first principles. It lives in this repository as a Next.js site with MDX chapters.

A reader who knows only high-school algebra should be able to start at the beginning and end up able to:

1. **Understand.** Rebuild any method in the book from the problem it solves, without having memorized it.
2. **Model.** Turn a messy business request into a correct model, solve it, and explain the answer to someone who does not know mathematics.
3. **Build.** Write the core algorithms from nothing, and use professional solvers well.
4. **Work.** Hold their own in an OR interview and in the first year of an OR job.
5. **Ship.** Design, build, launch and run an OR product that people pay for.

Judge every decision by whether it moves the reader toward these five.

## 2. Read before you write

Read in this order, every session:

1. `roadmap.md`: the entry for your chapter, the running cases, the known errors and the status table.
2. The old chapters named in the entry, in full, including their exercises.
3. The finished chapters just before yours, for notation, voice and what the reader already knows.
4. `src/components/mdx/MDXComponents.tsx` and `src/components/widgets.tsx`, and the engine and the interactive kit, both described in the README.

The code is the truth about how the site works. `product.md`, `design.md` and `engineering.md` are partly out of date: they describe an older look, scripts that no longer exist and features that are being removed.

Treat old chapters as raw material, not as authority. Keep what is right and clear, correct what is wrong, and rewrite the rest.

## 3. Rules that are never broken

1. **No quizzes, and exercises only where they teach.** No multiple-choice questions, numeric checks, "test yourself" boxes or scores. A chapter teaches through reasoning, worked examples, and things to explore. Exercises are for chapters where the reader has to do something with their own hands: a calculation, a proof, a formulation or a program. The list is in `case-studies-prompt.md`; history, surveys, product chapters and case studies are not on it.
2. **Nothing appears without a reason.** Before a definition, formula or algorithm, the reader has already met the problem that calls for it.
3. **Derive it, or say plainly why not.** If a proof is beyond the book, say so, explain the idea behind it, and cite where the full proof is.
4. **Every number has been computed by code.** Never trust mental arithmetic, yours or the old chapter's.
5. **Every fact about the world has a source you opened.** If you cannot find one, cut the claim.
6. **Interactives compute.** They run a real algorithm on data the reader can change. They never replay a script.
7. **Every topic in the roadmap entry is taught.** One sentence, one bullet or one table row does not count.
8. **The personas in section 4 never appear in the text.** The reader sees one calm, consistent author. This repository has already had to remove persona labels once.

## 4. Think as these people

Use these people twice: before writing, to find out what the chapter must answer, and after writing, to find what is wrong with it.

| Person | Asks | Rejects the chapter if |
| :--- | :--- | :--- |
| **High-school student.** Curious, knows algebra, gives up when lost | What does this symbol mean? Why would anyone do this? Can I see it with small numbers? | Any word or symbol is used before it is explained, or a step is skipped |
| **OR professor with a PhD.** Has refereed hundreds of papers | What exactly are the assumptions? Is that true in the degenerate, unbounded or infinite case? | A theorem lacks its conditions, a proof has a gap, or an example is presented as a proof |
| **OR architect.** Twenty years of models in production | Would this survive real data? What breaks at scale? What would I use instead? | It teaches something no practitioner would do and does not say so |
| **Software engineer.** Strong in code, new to OR | Can I run it? What are the inputs, outputs, failure cases and cost? | Code does not run, hides its assumptions or cannot be tested |
| **Founder.** Wants to sell a product | Who has this problem? What is it worth? What does the user see when it fails? | A claim about value has no basis, or the method never connects to a decision someone makes |
| **Hiring manager.** Interviews OR candidates | Could the reader explain this at a whiteboard and defend the trade-offs? | The reader could repeat the method but not say when to use it |

**Before writing,** write down the three hardest questions each person would ask about this topic. The chapter must answer the ones that matter, in the place where a reader would think of them.

**After writing,** go through the finished chapter as each person in turn. List specific defects, each with the sentence it refers to. "Looks good" is not a review. Fix them and repeat until the professor finds no errors and the student never gets lost. If you can start subagents, give at least the student and professor reviews to fresh ones that see only the finished chapter. You already know what you meant; they do not.

When they disagree, correctness wins, then clarity for the student, then usefulness in practice. A result can be stated simply and exactly: give the plain version first, then the precise one, and never let the plain version be false.

## 5. What first principles means here

Build each idea in this order:

1. **Start with a real decision, with real numbers,** small enough to hold in the head.
2. **Try the obvious approach.** Let it work as far as it does, and let it fail visibly.
3. **Ask what is missing.** Name the exact obstacle.
4. **Build the idea from things the reader already has.** Each step should feel like the next sensible thing to try.
5. **State it precisely.** Now the definition or theorem arrives, and the reader recognizes it.
6. **Prove it.** Say in one sentence why it is true, then give the full argument.
7. **Push on it.** Remove an assumption and show what breaks. Try the extreme cases.
8. **Connect it.** Show the earlier idea it extends and the later one it leads to.

### The standard, by example

This is how the current book introduces the most important formula in queueing:

> For Poisson arrivals at rate λ, Exponential service at rate μ, and utilization ρ = λ/μ < 1: L = ρ/(1 − ρ).

It is correct, and it teaches nothing. This is the level to reach:

> Watch the counter for a long time and record two things: how often the number of customers goes from 3 up to 4, and how often it drops from 4 back to 3. The two counts can never differ by more than one, because after going up through that level you must come down through it before you can go up again. Over a long day, then, the two rates are equal.
>
> Now work out each rate. Let pₙ be the fraction of time with n customers present. Customers arrive at rate λ however many are already there, so upward crossings from 3 happen at rate λp₃. While 4 are present, service finishes at rate μ, so downward crossings happen at rate μp₄. Setting them equal gives λp₃ = μp₄, or p₄ = ρp₃ with ρ = λ/μ. Nothing was special about 3, so every level is ρ times the one below it: pₙ = ρⁿp₀.
>
> The fractions must add up to 1, so p₀(1 + ρ + ρ² + …) = 1. That sum is finite only when ρ < 1, and then it equals 1/(1 − ρ), which gives p₀ = 1 − ρ. This also tells us what happens when ρ ≥ 1: there is no long-run pattern to find, because the line grows without limit.
>
> The average number present is L = Σ n(1 − ρ)ρⁿ = ρ/(1 − ρ). At ρ = 0.90 that is 9 customers. At ρ = 0.95 it is 19. The last five points of utilization more than double the crowd, which is why a clinic that looks "only 95% busy" feels broken.
>
> One step used more than it seemed to. We said service finishes at rate μ no matter how long the current customer has been at the counter. That holds only for exponential service times. When it fails, the argument fails at that step, and the next chapter repairs it.

Notice what it does. It starts from something countable. Each symbol arrives when it is needed. The condition ρ < 1 is discovered, not imposed. The numbers have meaning. It ends by showing exactly where the argument would break.

## 6. Depth

For every topic in the roadmap entry, the reader finishes with all of these:

- what it is, in plain words, and what problem it solves
- where it comes from, with the derivation or proof
- a small example with every step of arithmetic shown
- how it is computed, by hand and in code, and what that costs
- when it fails, and what to use then
- how it is used in practice

A core chapter usually needs 5,000 to 9,000 words of teaching text. Today's median is about 1,100. Use the range to notice when something is thin, not as a quota: never pad, never repeat, and never cut a derivation to save space. If a chapter passes about 10,000 words, propose a split in `roadmap.md`.

**One page, two speeds.** The main line must be readable with high-school mathematics and the chapters before it. Longer proofs and advanced material get their own clearly titled sections, so a newcomer can skip them knowingly and a graduate student can find them. Do not hide them behind clicks.

## 7. What a chapter contains

Every chapter needs the parts below. Choose the order and the headings to fit the subject. Headings should say what the section shows ("Why the ratio test picks the smallest ratio"), not name a template ("Section 3: Theory"). Chapters should not all look the same.

- **An opening problem** with numbers, whose answer the reader wants. It is solved by the end.
- **The build-up,** following section 5.
- **Definitions, theorems and proofs,** with every assumption stated.
- **The algorithm,** if there is one: derived, then written as steps, then traced by hand, then shown to be correct and to stop, then its running time.
- **At least three worked examples:** one small enough for paper, one realistic, and one where something goes wrong, such as infeasibility, ties, degeneracy or bad data.
- **Interactives,** following section 8.
- **Code:** a short version from nothing that shows the idea, then the professional version with a library, both with real output.
- **In practice:** data problems, scale, numerical trouble, common mistakes with the reason people make them, and when an experienced person would choose something else.
- **In a product,** where it fits: who uses it, what they see, and what happens when it fails.
- **At the whiteboard:** how to explain the idea in two minutes, and the follow-up questions a good interviewer asks, answered in full. This is prose, not a quiz.
- **What to remember:** a short closing in plain sentences.
- **Where to go next:** links to related chapters, and a few sources with one line on why each is worth reading.

Chapters in Parts 14 and 15 replace proofs with evidence: real decisions, working code, costed trade-offs and sourced facts.

## 8. Interactives

An interactive earns its place by showing something a page cannot: motion, consequence or scale. If a table or a still figure teaches it better, use that.

Before building one, write down:

1. the single question it answers
2. what the reader can change, and what they will see change as a result
3. the surprise or insight they should leave with

**Requirements**

- It runs a real algorithm from `src/lib/or/`, or a real solver in the browser. Results are never typed in. The README lists what the engine already has. A new algorithm gets problems with trusted answers in `tests/or/trusted.py` and a test that compares them.
- For a model that readers change and solve, use `<SolverLab model="…" />` with the chapter's own model. It covers any linear or whole-number problem and every solver status, so build something new only when the picture or the steps matter.
- It is built from the parts in `src/components/kit/`, which bring the frame, keyboard use, colours and print version. If a part is missing, add it to the kit.
- It opens on the same data as the worked example beside it, so the numbers match the text.
- The reader can enter their own problem, and can reach the hard cases: infeasible, unbounded, tied, degenerate, overloaded.
- It shows the algebra and the picture together, and both update at once.
- Algorithm steppers go forward, back and to the end, and explain in a sentence why each step was chosen.
- It says what to try, in two or three short suggestions, and explains what happens. These are invitations, not questions to be marked.
- It works by keyboard and touch, in light and dark themes, on a phone, and with reduced motion. In print it becomes a useful still figure.
- It loads only on the pages that use it, which the build checks. Heavy solvers and Python load when the reader first presses run, and run in a worker so the page never freezes.
- Impossible or oversized input gets a helpful message, never a crash.

Every chapter needs at least one interactive that carries its central idea. Most algorithm chapters need two or three. Do not add decoration to reach a number.

## 9. Accuracy

This book must be safe to learn from and to cite.

**Computation**

- Before drafting, write `verify/<slug>.py`. It works out every number the chapter will use. Use exact fractions wherever the text does.
- While drafting, add a `says("… # …", value)` line for each place where a number stands, until `npm run verify` finds none left over. The README explains how. Use `given` only for what cannot be worked out, such as a year or a name, and write the real reason.
- The script cannot see numbers written as words, subscripts, exponents, or what an interactive shows. Check those by eye.
- Check important results in two different ways with `same(…)`: by hand formula and by solver, by primal and by dual, by formula and by simulation.
- For simulations, fix the seed, give a confidence interval, and state the sample size.
- Printed listings are files in `code/<slug>/` that `npm run code` has run, and the page shows what they really printed. Never write output from memory. Then read every output against the text: a program that runs can still disagree with the page.

**Mathematics**

- State every assumption. For each one, know an example that fails without it, and show it when it is instructive.
- Check the edge cases: empty, zero, equal, unbounded, degenerate, infinite.
- Watch the usual traps: maximization against minimization signs, dual signs across libraries, strict against weak inequalities, local against global, "solver says optimal" against "proven optimal".

**Facts**

- History, company results, benchmark speeds, licenses, prices and software features need a source you opened in this session. Prefer original papers, official documentation and textbooks.
- Never invent a citation, quotation, statistic or company story. Made-up teaching data is fine when labeled as made up.
- Software facts change. Check the current documentation and write down the version and date.
- Say who measured a performance claim. A vendor's number is a vendor's claim.

**When something cannot be verified,** say so in your report. Do not smooth it over.

## 10. Writing

Write like a patient expert talking to one intelligent person.

- Use plain words and complete sentences. Prefer paragraphs that reason to lists that assert. Use a list only for items that are truly parallel.
- Define each term once, in bold, where it first appears. After that, do not use bold for emphasis.
- Let the content carry the interest. No exclamation marks, no "blazingly fast", no "magic". The current chapters contain nearly 200 excited sentences; none should survive.
- Never write "clearly", "obviously", "simply" or "it is easy to see". Give the reason instead.
- Give every number a unit and a meaning.
- Tell the reader where they are going and why each section matters.
- Admit what is hard, what is disputed and what is unknown.
- Use American spelling. Refer to people of unstated gender as "they".
- Do not copy from other books. Explain in your own words and credit ideas to their authors.

**Notation**, the same everywhere:

| Meaning | Notation |
| :--- | :--- |
| Decisions, objective, matrix, right-hand side | x, c, A, b |
| LP dual variables, reduced costs | y, c̄ with c̄ⱼ = cⱼ − yᵀAⱼ |
| Basis and nonbasis | B, N |
| Multipliers in nonlinear problems | λ for inequalities, ν for equalities |
| Optimal value and solution | z\*, x\* |
| Scenarios and their probabilities | ω, p_ω |
| Arrival rate, service rate, utilization | λ, μ, ρ |

λ has two meanings, so say which one applies when a chapter first uses it. LP chapters teach with maximization and ≤ constraints, as in the Apex workshop, and state the minimization version where signs change. If a chapter needs something different, define it there and say why.

Use the running cases from `roadmap.md` with exactly the data given there. Introduce other data only when the case cannot show the point.

## 11. Working in this repository

**Chapter files.** `content/part-XX-…/NN-slug.mdx` with frontmatter `id`, `title`, `slug`, `description`, `learningObjectives`, `prerequisites`. No reading times, here or anywhere else. The `id` is the roadmap ID, and its place in `src/data/book-order.mjs` sets the chapter's number. Keep an existing slug when you rebuild a chapter.

**Numbers and references.** Never type a chapter, equation, theorem, figure or example number. Label the block and refer to it with `<Ref to="LP-08" />` or `[[LP-08]]`; the README has the full syntax. A broken reference stops the build. When a chapter splits, search for its ID and point each reference at the half that now holds the topic.

**Useful components.** `Definition`, `Theorem`, `Proof`, `Derivation`, `WorkedExample`, `NumericalSolution`, `ImportantNote`, `CommonMistake`, `ChapterSummary`, `EquationBlock`, `PythonCode`, `AnnotatedCodeExplorer`, `SolverLab`, `MermaidDiagram`, and the interactives in `src/components/widgets.tsx`. Use callout boxes sparingly: a page of boxes has no main line.

**Formulas on paper.** A page also becomes part of the book PDF, where nothing scrolls. Write a model with an objective and constraints on several lines with `\begin{aligned}`, one constraint per line, and keep tables to five or six columns.

**Derivations.** Write a derivation, a proof or a method that goes step by step like this:

```mdx
<Derivation title="Why some vertex is as good as any other point">
<Step title="Find a direction with room on both sides">
The reason in words, then the formula:

$$
x = \tfrac{1}{2}(y + z)
$$
</Step>
<Step title="Pick the side that does not cost more">
…
</Step>
</Derivation>
```

The steps number themselves, are always visible and stay whole on paper. Give each step one idea and say why it is allowed. State every assumption in the step that uses it, and say plainly what is taken as given. Titles are words, without formulas. Typeset every formula: one typed as plain text stops the build.

**Sources.** Put `<Cite source="kuhn-1955" />` after the claim, before the full stop. The references at the end of the page make themselves. Open the source first, then add it to `src/data/bibliography.mjs` and say in `read` how much of it you read. Never claim more than that: a publisher's record shows who published what and when, not a result or a number. If a source says something other than the old chapter, the source wins. A year or licence without a `<Cite>` stops the build; savings, speeds and "first" or "most" do not, so look for those yourself. The README has the full rules.

**Being removed.** `QuickCheck` and `NumericCheck`. `Exercise` and `ExpandableSolution` stay for the chapters in `WITH_EXERCISES`: at most five, each with a full solution. Before deleting exercises, read the solutions and move any good explanation into the chapter as a worked example. Delete a component only when nothing uses it.

**Things that will catch you out**

- Register a new interactive in `src/components/widgets.tsx`, never in `MDXComponents.tsx`, or every page downloads it. Any other new component goes in `MDXComponents.tsx`.
- Never paste code into a page. Put it in `code/<slug>/`, show it with `<PythonCode file="name.py" />`, and run `npm run code`. Editing the file or its saved output afterwards stops the build until it is run again. The README has the rules for code that cannot be run. Keep every line of a program and of its output within 80 characters, because longer ones run off the side of the page.
- `npm run code` also tries each listing in the browser's Python, and the page then gets a Run button by itself. Prefer NumPy, SciPy, CVXPY, highspy and PuLP where they suit the topic, since OR-Tools and Pyomo do not run there. Do not use SciPy's optimizer and highspy in one listing: together they crash in the browser. Read every `browser differs` and `ERROR in browser` line that it reports.
- In MDX prose, a bare `<` or `{` is read as code. Put mathematics between dollar signs.
- Two identical headings in one chapter produce the same link target, which stops the build. Name what each section is about.
- Put each `$$` of a multi-line formula on a line of its own. Inside a table, write `\lvert x \rvert`, because `|` starts a new cell. Write dollar amounts as `\$40` or `40 USD`.
- Run `npm run check-content` while writing. It takes a few seconds and names the file and line of each problem. When a chapter is rebuilt, take its ID out of `NOT_REBUILT` in `scripts/check-content.mjs`; from then on its quizzes stop the build. Exercises stop it in every chapter that is not in `WITH_EXERCISES`. Never add an ID to that list.
- `src/components/home/HomeClient.tsx` works out chapter numbers from IDs, but its slugs are typed. Check them whenever a chapter is split.
- Run Python from `.venv`, which holds the exact package versions in `code/requirements.txt`. The machine's own Python lacks the solver libraries. Ask before installing anything that is not in that file, and before allowing another package in the browser.

**Design.** Follow the look already in `src/app/globals.css` and the existing components. Do not redesign while writing.

**Git.** Work on a branch, with one chapter per commit and a clear message. Do not push, open a pull request or merge unless asked.

## 12. How to work through a chapter

1. **Read** what section 2 lists.
2. **Plan.** Write a short plan: what the reader knows at the start and can do at the end, the opening problem, the chain of ideas, the examples and their data, each interactive with its question, the persona questions, and what you keep, fix or drop from the old chapter. Check it against every topic in the roadmap entry.
3. **Verify first.** Write and run the verification script, so the numbers exist before the prose.
4. **Build the engine and interactives.** Add the algorithm to `src/lib/or/`, test it against a trusted solver as in `tests/or/`, and only then draw it.
5. **Write** the whole chapter in order. Do not write sections separately and join them.
6. **Review** as each person in section 4, and fix what they find.
7. **Read it once more from the top** as a stranger. Cut repetition, repair jumps, and check that the opening problem was answered.
8. **Test.** Run `npm run verify`, `npm run code`, `npm test`, the type check and `npm run build`. Open the page in a browser, use every interactive including its hard cases, and check a phone width, dark mode and print.
9. **Record.** Update the status table in `roadmap.md`, and fix links and references elsewhere that pointed to the old chapter.
10. **Report,** following section 14.

If the chapter cannot be finished well in one session, stop at a clean point, record the state in `roadmap.md`, and say exactly what is left. Never thin out the second half to reach the end.

**Decide for yourself** on examples, structure, wording and interactives. **Ask the owner** before changing the roadmap's scope, adding a large dependency, installing software, removing a published page, or spending money.

## 13. Definition of done

A chapter is done when all of these are true. Check each one; do not assume it.

- [ ] Every topic in the roadmap entry meets section 6
- [ ] Every formula is derived, or its omission is explained and cited
- [ ] Every theorem states its assumptions and has a proof or a cited reference
- [ ] The three kinds of worked example are present
- [ ] `npm run verify` passes, and every `given` in the script is something that cannot be worked out
- [ ] Every listing was run, shows its real output, and that output agrees with the text
- [ ] Every interactive computes, matches the text, handles hard cases, and works by keyboard, on a phone, in dark mode and in print
- [ ] Every fact about the world has a source that was opened
- [ ] No quizzes, persona labels, hype or undefined terms, and exercises only if the chapter is in `WITH_EXERCISES`
- [ ] Notation and running-case data match the rest of the book
- [ ] The chapter's ID is out of `NOT_REBUILT`, `npm run check-content` passes, and `npm run check-links` opens every source
- [ ] Known errors listed for this chapter in `roadmap.md` are fixed
- [ ] The build passes, and the page was opened and used in a browser
- [ ] The status table is up to date

## 14. Report

End each session with a short report in plain language:

- what was built, and the page to open
- errors found in the old material and how they were fixed
- what was checked, and how
- what was not checked or is still uncertain
- decisions the owner should make

If something failed or was skipped, say so first.
