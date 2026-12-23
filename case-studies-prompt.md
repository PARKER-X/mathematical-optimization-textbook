# Prompt: case studies you work through, and exercises only where they help

This adds to `master-prompt.md`, which still applies. Use it for the part *Case Studies* and whenever you decide whether a chapter has exercises.

> Follow master-prompt.md and case-studies-prompt.md. Build case study CASE-02.

---

## 1. The task

Turn the five case-study chapters into work that the reader does. Today they state a finished model and explain it. A reader who has finished them has seen ten models and has built none.

A case study should feel like the first weeks of a real project. Someone sends a messy message. The reader finds the decision in it, names things, writes the model line by line, has it tested, meets trouble, reads the answer, and explains it to the person who asked.

Go through all chapters as well, and take the exercises out wherever they do not teach anything that the text cannot.

## 2. The nine stages of a case

Every case goes through these stages, in this order. Give each stage a heading that says what happens in *this* case.

| Stage | What the reader does | What the chapter must give |
| :--- | :--- | :--- |
| 1. The message | Reads what a manager wrote, with facts that matter and facts that do not | A message in ordinary words. The words "variable" and "constraint" do not appear in it |
| 2. Find the problem | Sorts each sentence: decision, goal, limit, data, not needed | Why each sentence belongs where it does, and the question in one sentence |
| 3. Name things | Chooses sets, data and variables, each with its unit | Bad choices too, and what cannot be written with them |
| 4. Build the model | Adds one line at a time | For each line: the sentence it comes from, the formula, and the absurd plan that gets through without it |
| 5. Write it yourself | Types the model and has it tested | A test that solves the reader's model, says in the words of the case what is wrong, and accepts every correct formulation, not only the one in the book |
| 6. Beat the solver | Makes a plan by hand | Live totals, broken limits, and the distance to the best plan |
| 7. Read the answer | Finds out what holds the plan back | What is used up, what one more unit is worth, and a check by hand |
| 8. The challenges | Changes the situation: a machine fails, demand grows, a new rule arrives | Solved again each time, with the reason why the plan moved or stayed |
| 9. What goes wrong | Sees the mistake that people make in this kind of model | A model that runs, looks right and is wrong, with its numbers |

Then the code, how the case becomes a product, how to explain it at a whiteboard, what to remember, and where to go next.

## 3. The interactives

1. **Sort the message.** The reader picks a role for each sentence. Every choice gets an explanation, also a wrong one. No score, no marks, no "correct!".
2. **Test my model.** The reader writes the model as text. The test is exact: for every limit of the case it asks a solver whether the reader's model lets a plan through that breaks the limit, and for every line of the reader whether it forbids a plan that the case allows. If neither happens, the two models allow the same plans. Then it compares the two bounds without whole numbers, because equal models can be stronger or weaker.
3. **Plan by hand.** The reader changes the plan and sees each limit fill up.
4. **Challenges.** Each one changes the data and solves the case again. Before and after stand side by side.

Two cases have a curved goal, the advertising budget and the portfolio. The model editor reads straight lines only, so stage 5 is a derivation there, and the curve itself can be explored. Where a picture says more than bars, the hand plan has one: a map for the vans and a map for the cables.

They follow section 8 of the master prompt: real algorithms, keyboard, phone, dark mode, print.

## 4. Accuracy

- Everything about a case, its message, data, model, hints and challenges, stands in one file in `src/lib/cases/studies/`. The page, the interactives and the tests read it there.
- The Python listing solves the same case. A test compares the two answers.
- The people and companies in the messages are made up, and the chapter says so.
- Portfolio models are for teaching. They are never investment advice.

## 5. Which chapters have exercises

An exercise stays only if the answer to this question is yes: *is there something here that the reader has to do with their own hands before they can do it, such as a calculation, a proof, a model or a program?*

History, surveys, comparisons of tools, and chapters about running a product fail the test. So do case studies, because the whole case is practice.

| Chapters | Exercises | Reason |
| :--- | :--- | :--- |
| START-01 History | none | Dates and names are read, not practiced |
| LP-10 How LP solvers work | none | It describes what software does |
| IP-01, NLP-01 Why whole numbers, why curves | none | Short introductions. The method comes in the chapters after them |
| BIG-09 Choosing a model | none | It is a guide for looking things up |
| SOL-01 The tools, SOL-08 Solver trouble | none | A survey and a troubleshooting guide |
| CASE-01 to CASE-05 Case studies | none | The stages above take their place |
| PROD-03, PROD-05, PROD-09 Products | none | Decisions and working code, not problems with one answer |
| PROD-14 End-to-end project | stay, with the quizzes | The owner wanted the first version of PROD-03 back exactly as it was |
| LP-05, STO-03 | none | Already rebuilt, with worked examples and interactives in their place |
| All other chapters | stay | Each teaches a calculation, a proof, a formulation or a program |

Rules for the exercises that stay:

- Never a multiple-choice question or a box that marks a number. Those go when the chapter is rebuilt.
- At most five, each about something the chapter has taught, each with a full solution.
- Before an exercise is deleted, its solution is read. An explanation that the chapter lacks moves into the text as a worked example.

`scripts/check-content.mjs` holds this list as `WITH_EXERCISES` and stops the build if an exercise appears anywhere else.

## 6. Done means

- [ ] All nine stages are there for each case, and a reader can do stages 2, 5, 6 and 8 on the page
- [ ] The test in stage 5 accepts at least two different correct models and explains at least four different mistakes
- [ ] Every number comes from `npm run verify` or from a test
- [ ] The definition of done in `master-prompt.md` holds as well
