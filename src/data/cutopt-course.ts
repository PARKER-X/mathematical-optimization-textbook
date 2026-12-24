import type { CourseText, Lesson } from "@/components/interactive/LessonCourse";

/**
 * The course at the end of the CutOpt chapter. The code of each lesson is the file itself and the output is what its
 * command printed, see src/components/mdx/CutOptCourse.tsx. A guide names the first and the last line it explains by
 * how they begin, so it stays right when the file changes. The numbers are checked in verify/.
 */
export type CutOptLesson = Omit<Lesson, "id" | "file" | "code" | "files" | "command" | "simulatedOutput" | "lineGuides" | "quiz"> & {
  /** Its entry in cutopt-course-runs.json */
  run: string;
  files: { file: string; guides: { from: string; to: string; title: string; explanation: string }[] }[];
};

export const CUTOPT_TEXT: CourseText = {
  id: "cutopt-course",
  kicker: "CUTOPT / ONE PRODUCT, STEP BY STEP",
  title: "Build CutOpt in 16 lessons",
  intro:
    "Every file of the product, in an order in which each lesson runs with what you have built so far. Each has one problem, something worked out by hand, the real code with its lines explained, and a command whose output tells you that it works.",
  brief: {
    title: "The problem: cut six gates from as few bars as possible",
    note: "16 LESSONS, EVERY FILE OF THE PRODUCT",
    left: [
      "What the customer needs",
      "A shop buys bars of 20 feet for 64 USD each and has three offcuts in the corner. Planned with a pencil, six gates cost 448 USD of new steel. The best plan costs 384 USD, and the program has to prove that none is cheaper.",
    ],
    right: [
      "What you build",
      "A React screen that reads lengths as people write them, a FastAPI backend with accounts and saved lists, and an optimizer in plain Python with HiGHS. They share two shapes, `Job` and `Plan`. SQLite on your computer, PostgreSQL on Vercel, and nothing else to run.",
    ],
  },
  tabs: { math: "1. Problem & Hand Math", code: "2. Code & Step Guide", verify: "3. Run It & Go Further" },
  run: { button: "Show the Output", again: "Output Shown", shown: "WHAT THE COMMAND PRINTED FOR US", passed: "✓ COMPARE WITH YOURS" },
  folder: "cutopt",
  storage: { done: "cutopt-course-done-v1", details: "cutopt-course-details-v1" },
  roomy: true,
};

const PLAN = "#93c5fd";
const BACKEND = "#fcd34d";
const SCREEN = "#fdba74";
const OPTIMIZER = "#86efac";
const DEPLOY = "#c4b5fd";
const TESTS = "#f9a8d4";

export const CUTOPT_LESSONS: CutOptLesson[] = [
  {
    title: "pyproject.toml — Folders, packages and settings",
    badge: "01 Setup",
    badgeColor: PLAN,
    goal: "Make the folders and install the packages, so that every later lesson has a place and a command that works.",
    problemStatement: "A project that starts without order ends with one file of 2,000 lines. Then nobody can test the optimizer without a server, or change the screen without breaking the plan.",
    plainEnglish: "A workshop has a place for the saw, one for the paint and one for the bills. Nobody paints beside the saw. The folders do the same for code: each has one job, and each knows as little as possible about the others.",
    mathBridge: "The arrows point in one direction only. `backend` uses `optimization`, and `optimization` uses nothing of ours. So the optimizer can be built and tested first, without a web page or a database. That is why this course begins with it.",
    handWorkedTrace: `cutopt/
  optimization/   from a job to a plan; knows nothing about the web
  backend/        accounts, saved lists, and the call to the optimizer
  frontend/       what the customer sees
  scripts/        small programs that you start by hand
  docs/           why it is built this way
Who may use whom:
  frontend  ->  backend  ->  optimization`,
    stepByStepWalkthrough: [
      { step: "1. Make the folders", detail: "`cutopt/` with the five folders above. Add an empty file `__init__.py` to `optimization/` and `backend/`, so that Python can import from them." },
      { step: "2. List the packages", detail: "Write `pyproject.toml`. What the server needs stands apart from what only you need for testing." },
      { step: "3. Install them", detail: "Run `uv sync`. It makes the folder `.venv` and writes `uv.lock` with the exact versions." },
      { step: "4. Keep secrets out", detail: "Write `.gitignore` before the first commit. A password that was committed once stays in the history." },
      { step: "5. Write down decisions", detail: "`docs/decisions.md` says what you decided, why, and what would make you change it." },
    ],
    run: "setup",
    checkpoint: "The word ready. If a package is missing, Python names it.",
    saasPlaybook: "Copy these files into your next product and change the name. The decisions are worth reading again each month: when the reason is gone, change the decision.",
    productionEngineering: "Commit `uv.lock` as well. Then the server installs the versions that you have tested, and not those that came out last night.",
    files: [
      {
        file: "pyproject.toml",
        guides: [
          { from: "dependencies", to: "dependencies", title: "What the server needs", explanation: "The web, the solver, the tables of the optimizer, and the database. Pydantic comes with FastAPI." },
          { from: "[dependency-groups]", to: "dev =", title: "What only you need", explanation: "For tests, and to run the app on your computer. The server does not install these." },
          { from: "[tool.vercel]", to: "build =", title: "What Vercel reads", explanation: "Which app to start, and which program builds the screen. We come back to it in the last lesson." },
          { from: "[tool.pytest", to: "addopts", title: "How tests run", explanation: "Tests start in the folder of the project, so that `from optimization.job import Job` works." },
        ],
      },
      {
        file: ".gitignore",
        guides: [
          { from: ".env", to: ".vercel/", title: "Secrets and settings", explanation: "These files belong to one computer. `.env` holds the password of the database." },
          { from: "__pycache__/", to: "frontend/node_modules/", title: "Made again by a command", explanation: "Everything here can be deleted and comes back. It would only fill the history." },
        ],
      },
      {
        file: ".env.example",
        guides: [
          { from: "# Copy", to: "# DATABASE_URL", title: "The secret one", explanation: "Only the shape of the address is here, never a real password. Without it, the app uses a file." },
          { from: "SOLVE_SECONDS", to: "FREE_PLANS", title: "Two numbers you may change", explanation: "How long a solve may take, and how many plans are free in 30 days." },
        ],
      },
      {
        file: "docs/decisions.md",
        guides: [
          { from: "1. ", to: "   no request", title: "Decision, reason, change", explanation: "Each entry has the same three parts. The third one saves long discussions later." },
          { from: "3. ", to: "   *Change it* never.", title: "One that stays", explanation: "Whole steps and whole cents are in every file of this course." },
        ],
      },
    ],
  },
  {
    title: "job.py — What a job and a plan are",
    badge: "02 Optimizer",
    badgeColor: OPTIMIZER,
    goal: "Write down what goes into the optimizer and what comes out, before writing any algorithm.",
    problemStatement:
      "Screen, backend and optimizer will be written separately. If they do not agree on what a cutting list is, every later change breaks two of them. So the first file holds only the words that all of them use.",
    plainEnglish:
      "A job is what the owner says on Saturday: these pieces, these bars, this saw. A plan is what they take to the saw: cut so many bars this way, and so many that way. One way to cut one bar is called a pattern.",
    mathBridge:
      "Lengths are whole steps of 1/64 inch and prices are whole cents, so nothing is ever rounded. The saw turns metal into dust, so each piece takes its length plus one blade. The last piece needs no cut after it, so the bar gets one blade back: that is `takes` and `room`.",
    handWorkedTrace: `One gate from one new bar, in steps of 1/64 inch:
  Post          81     x 64 = 5,184, with the blade of 8 steps: 5,192
  Top rail      54 3/4 x 64 = 3,504, with the blade:            3,512
  Bottom rail   44 1/4 x 64 = 2,832, with the blade:            2,840
  Brace         34 1/4 x 64 = 2,192, with the blade:            2,200
  2 feet        11 1/4 x 64 =   720, with the blade:  2 x 728 = 1,456
  Together                                                     15,200
  Room on a bar of 240 inches: 240 x 64 + 8 =                  15,368
15,200 is not more than 15,368, so a whole gate fits on one bar.`,
    stepByStepWalkthrough: [
      { step: "1. Say it in one sentence", detail: "A job has pieces, bars and the width of a blade. A plan has patterns, and how often to cut each." },
      { step: "2. Write the five shapes", detail: "`Piece`, `Bar`, `Job`, `Pattern` and `Plan`. They are frozen, so no part can change what another part is using." },
      { step: "3. Add the blade", detail: "`room`, `takes` and `most` are the only sums that everybody needs. They stand here once." },
      { step: "4. Let the plan judge itself", detail: "`best` compares the cost with the lowest cost possible. Later the screen shows exactly this." },
    ],
    run: "job",
    checkpoint: "5192 15368 2: a post with its cut, the room on a new bar, and two posts at most on one bar.",
    saasPlaybook:
      "For another product, write this file first as well. For a roster, the job is people, shifts and rules, and the plan says who works when. If you cannot write the two shapes on one page, talk to the customer again.",
    productionEngineering:
      "Whole numbers are the safeguard here. Computers store 54.75 exactly but not 0.1, and with such numbers three pieces that fit exactly may seem too long by almost nothing. The smallest step that the saw can be set to is fine enough.",
    files: [
      {
        file: "optimization/job.py",
        guides: [
          { from: "class Piece", to: "    available", title: "Pieces and bars", explanation: "`available` is None for bars that the shop can buy, and a number for offcuts that are already there." },
          { from: "    def room", to: "        return piece.length", title: "Where the blade is counted", explanation: "Only these two functions know about the saw. Everything after them adds up whole numbers." },
          { from: "class Pattern", to: "    counts", title: "One way to cut one bar", explanation: "Which bar, and how many of each piece. The order of the cuts on the bar does not matter." },
          { from: "class Plan", to: "        return not any", title: "A plan that says how good it is", explanation: "`lowest` is a cost that no plan can go below. If the plan costs exactly that much and nothing is missing, `best` is True." },
        ],
      },
    ],
  },
  {
    title: "by_hand.py — The plan to beat",
    badge: "03 Optimizer",
    badgeColor: OPTIMIZER,
    goal: "Write the plan that a careful person makes with a pencil, so that you can measure what the optimizer saves.",
    problemStatement:
      "Nobody can say what an optimizer is worth without something to compare it with. And if the optimizer ever fails, the customer should still get a plan.",
    plainEnglish:
      "Longest pieces first, each into the first bar that still has room. It is a good rule, and most shops use it. But it never looks ahead: it fills the bars that are open and leaves the awkward pieces for the end.",
    mathBridge:
      "The rule makes one decision for each piece and never takes one back, so it is fast. What it loses is in the pattern: two posts on one bar leave no room for the other parts of a gate.",
    handWorkedTrace: `The six gates, longest first:
  6 posts          2 on each new bar                       3 bars
  6 top rails      3 on these bars, 3 on the offcuts       0 more
  6 bottom rails   5 on a new bar, 1 on another one        2 more
  12 braces        5 beside that one, 6 on a bar, 1 alone  2 more
  12 feet          into the gaps                           0 more
  7 new bars x 64 USD = 448 USD, and a whole bar is opened for one brace.`,
    stepByStepWalkthrough: [
      { step: "1. Sort the pieces", detail: "The longest first, because they are the hardest to place." },
      { step: "2. Sort the bars", detail: "Offcuts cost nothing, so they are used before a new bar is bought." },
      { step: "3. Place each piece", detail: "Walk along the bars that are open and take the first with room. If none has room, open a new one." },
      { step: "4. Tidy up", detail: "`tidy` puts equal bars together and removes pieces that are too many. The optimizer will use it as well." },
    ],
    run: "by_hand",
    checkpoint: "448.0 7: the cost in USD, and the number of new bars.",
    saasPlaybook:
      "For every product, write the rule of the pencil first. It takes a day, it shows you the data, and it is the number that your price is based on.",
    productionEngineering:
      "The rule is also the safety net. It always has an answer within a moment, whatever happens to the solver after it.",
    files: [
      {
        file: "optimization/by_hand.py",
        guides: [
          { from: "def tidy", to: "    )", title: "From cuts to a plan", explanation: "It counts what is too much or missing, puts equal patterns together, and adds up the price." },
          { from: "    order = sorted", to: "    order = sorted", title: "Which bar first", explanation: "Sorted by price for each step of length. A price of zero comes first." },
          { from: "            for at, ", to: "                    break", title: "The first bar with room", explanation: "This is the whole rule. It takes the first bar that fits and not the best one." },
          { from: "                fits = [", to: "                started.append", title: "Opening a new bar", explanation: "If no bar is left, the piece is counted as missing, and the customer is told." },
        ],
      },
    ],
  },
  {
    title: "patterns.py — The most valuable way to fill a bar",
    badge: "04 Optimizer",
    badgeColor: OPTIMIZER,
    goal: "Find the best single pattern when every piece has a value, without trying all of them.",
    problemStatement:
      "Six gates have only 84 full patterns. An order with 30 kinds of pieces can have millions. The optimizer must be able to ask for the best one without making a list of them.",
    plainEnglish:
      "Imagine that each piece on the bar earns you some money. How do you fill the bar so that it earns the most? Begin with a bar of no length, make it longer step by step, and remember the best filling for each length.",
    mathBridge:
      "This is the knapsack problem. `best[r]` is the most that fits into `r` steps of room. For each piece there are two choices: leave it out, or take it and look up what is best in the room that remains.",
    handWorkedTrace: `Tables: rails of 39 inches, legs of 30, bars of 100, blade 1/8 inch.
A rail is worth 1/2 bar and a leg 1/3 of a bar.
  pattern            needs                               is worth
  2 rails            78 + 1/8       = 78 1/8 inches      1
  3 legs             90 + 2/8       = 90 1/4 inches      1
  1 rail, 2 legs     39 + 60 + 2/8  = 99 1/4 inches      1/2 + 2/3 = 7/6
  2 rails, 1 leg     78 + 30        = more than 100      does not fit
The best is one rail with two legs. It is worth more than the bar costs.`,
    stepByStepWalkthrough: [
      { step: "1. Offer bundles", detail: "13 equal pieces are offered as bundles of 1, 2, 4 and 6. Every number up to 13 is a sum of these, so four decisions replace thirteen." },
      { step: "2. Fill the table", detail: "One line of NumPy handles all lengths at once, for one bundle after the other." },
      { step: "3. Walk back", detail: "`taken` remembers each decision. Going back from the full length tells which pieces are on the bar." },
      { step: "4. List them all when there are few", detail: "`full_patterns` lists every pattern without room for one more piece, and gives up if there are too many." },
    ],
    run: "patterns",
    checkpoint: "Three full patterns, and (1, 2) as the most valuable one: one rail with two legs.",
    saasPlaybook:
      "The same question is inside many products. For delivery it is the most valuable tour for one van, and for a roster the most valuable week for one person. Learn to recognize it.",
    productionEngineering:
      "The table grows with the length of the bar in steps and with the number of bundles. The limits from lesson 10 keep it at about 84 MB in the worst case.",
    files: [
      {
        file: "optimization/patterns.py",
        guides: [
          { from: "        self.stride = ", to: "        self.stride = ", title: "Larger steps where possible", explanation: "If every length is a multiple of 8 steps, a table with every 8th entry is enough, and the work is an eighth." },
          { from: "        self.bundles", to: "                size *= 2", title: "Bundles", explanation: "The sizes double, and the last bundle takes the rest. 5,000 equal pieces need only 13 bundles." },
          { from: "        for k, (i, size) in enumerate", to: "                best[takes:]", title: "The table", explanation: "`with_it` is the value if the bundle is taken. The better of the two choices stays." },
          { from: "        for b, room in enumerate", to: "        return found", title: "Reading the pattern", explanation: "One table answers for every kind of bar, because a shorter bar is only an earlier entry." },
        ],
      },
    ],
  },
  {
    title: "columns.py — Only the patterns that help",
    badge: "05 Optimizer",
    badgeColor: OPTIMIZER,
    goal: "Start with a few patterns, let the plan say what each piece is worth, and add only patterns that make it cheaper.",
    problemStatement:
      "There may be millions of patterns, and a good plan uses a handful. We need to find these few, and we need a number that no plan can go below, so that we may say \"proven\".",
    plainEnglish:
      "Ask the plan you have: what would you pay for one more rail? With these prices, look for a pattern that is worth more than its bar costs. If there is one, add it and ask again. If there is none, no pattern in the world can help.",
    mathBridge:
      "The prices are the shadow prices of a linear program. It allows fractions of bars, so its cost is a floor: no plan with whole bars can be cheaper. This is column generation, and lesson 4 does the search in it.",
    handWorkedTrace: `50 tables need 100 rails and 200 legs. Count the cost in bars.
Round 1, with the patterns "2 rails" and "3 legs":
  100/2 + 200/3 = 50 + 66.7 = 116.7 bars
  prices: a rail 1/2, a leg 1/3
  best pattern: 1 rail and 2 legs, worth 7/6. More than 1, so add it.
Round 2, with three patterns:
  the new pattern 100 times = 100 bars
  prices, for example: a rail 1/3, a leg 1/3
  best pattern: worth 1, not more than a bar costs. Stop.
No plan needs less than 100 bars.`,
    stepByStepWalkthrough: [
      { step: "1. Begin with the plan by hand", detail: "Its patterns are the first columns, so there is an answer from the start." },
      { step: "2. Allow a piece to stay uncut", detail: "For a high price, the `fine`. Then the program has an answer even if the stock is too small." },
      { step: "3. Repeat", detail: "Solve, read the prices, find the best pattern for each bar, add it. Stop when none is worth more than it costs." },
      { step: "4. Round the floor up", detail: "If every bar costs 64 USD, every plan costs a multiple of 64 USD, and so does the floor." },
    ],
    run: "columns",
    checkpoint: "100.0 bars, and a third pattern that was not there at the start: (1, 2).",
    saasPlaybook:
      "Customers do not ask for column generation. They ask whether the plan is the best. The floor is what lets you answer yes, or say how far away it could be at most.",
    productionEngineering:
      "The small number `1e-6` matters. The solver counts with fractions, and without a tolerance it may add the same worthless pattern for ever.",
    files: [
      {
        file: "optimization/columns.py",
        guides: [
          { from: "        for piece in job.pieces:", to: "            self.lp.addCol(fine", title: "The linear program", explanation: "One row for each piece and each bar. The columns are the patterns, and we begin with almost none." },
          { from: "    def add", to: "        return True", title: "A new pattern", explanation: "A pattern becomes a column: what its bar costs, and how many of each piece it gives." },
          { from: "    def improve", to: "        return None", title: "The loop", explanation: "`row_dual` has the shadow prices. If time runs out, the answer is None, because then the floor is not known." },
          { from: "def round_up", to: "    return ceil", title: "A better floor for free", explanation: "All prices have a greatest common divisor, and every total is a multiple of it." },
        ],
      },
    ],
  },
  {
    title: "whole_bars.py and leftovers.py — No half bars",
    badge: "06 Optimizer",
    badgeColor: OPTIMIZER,
    goal: "Turn a plan with fractions of bars into one with whole bars, and find the few patterns that are still missing for it.",
    problemStatement: "The last lesson may answer \"cut this pattern two and a half times\". Nobody can do that at the saw. Rounding every number up wastes bars, and rounding down leaves pieces uncut.",
    plainEnglish: "Cut the full bars of the plan and put them aside. A few pieces are still missing. Treat them as a small new order and ask again. The patterns that this small order needs are the ones that nobody thought of before. At the end, a solver picks whole numbers from all patterns.",
    mathBridge: "Every pattern gets a variable that must be a whole number. The solver looks for the cheapest choice that cuts enough of each piece and uses no more bars than there are. This is an integer program. It can only choose from the patterns we give it, and that is why `leftovers.py` adds more.",
    handWorkedTrace: `3 rails and 4 legs, bars as in the last lesson.
With fractions:
  2 bars with 1 rail and 2 legs, and half a bar with 2 rails
  together 2.5 bars, and no plan needs less
Keep only the full bars:
  2 bars cut 2 rails and 4 legs. Left over: 1 rail.
The small new order, 1 rail:
  one more bar, with a pattern that was not there before: 1 rail
Together 3 whole bars.
The floor of 2.5 is really 3, since bars are whole. So 3 is the best.`,
    stepByStepWalkthrough: [
      { step: "1. One whole number per pattern", detail: "`times[k]` says how often pattern `k` is cut. `uncut[i]` says how many of piece `i` stay uncut." },
      { step: "2. Two kinds of rules", detail: "Enough of each piece, and no more bars than there are in stock." },
      { step: "3. Know when to stop", detail: "No plan can be cheaper than the floor from lesson 5. When the solver reaches it, it may stop at once." },
      { step: "4. Take away what is cut", detail: "`after` works out the order that remains and the stock that is left." },
      { step: "5. Repeat with the rest", detail: "Each round adds patterns to the common list, until nothing is left or the time is up." },
    ],
    run: "whole_bars",
    checkpoint: "2.5 is the floor with fractions and 3 the number of whole bars. The last two patterns were added on the way.",
    saasPlaybook: "This is a recipe for many products: solve an easy version with fractions, keep what is whole, repair the rest. It gives good plans for rosters and routes as well.",
    productionEngineering: "A time limit is part of the answer here. An integer program can take a second or a week, and you do not know beforehand. So always set a limit, and always have a plan to fall back on.",
    files: [
      {
        file: "optimization/whole_bars.py",
        guides: [
          { from: "        h.setOptionValue(\"objective_target\"", to: "        h.setOptionValue(\"objective_target\"", title: "When to stop", explanation: "If a plan costs as much as the floor, searching on is a waste of time." },
          { from: "    times = ", to: "        h.addConstr(sum((p.counts", title: "Enough of each piece", explanation: "What the patterns cut, plus what stays uncut, must be at least what was ordered." },
          { from: "    for b, bar in", to: "            h.addConstr(sum(using)", title: "No more than the stock", explanation: "Only for bars with a limit, such as the three offcuts." },
          { from: "    cost = ", to: "    return plan,", title: "The goal and the answer", explanation: "The cost of the bars plus the fines. `tidy` from lesson 3 removes pieces that are too many." },
        ],
      },
      {
        file: "optimization/leftovers.py",
        guides: [
          { from: "    while any", to: "            columns.add(pattern)", title: "Plan the rest as a new order", explanation: "Column generation again, on a smaller order. What it finds goes into the common list." },
          { from: "        amounts = ", to: "        job = after", title: "Keep the full bars", explanation: "`int` cuts the fractions off. If no pattern is used a full time, take the most used one once." },
          { from: "def smaller", to: "    return Pattern", title: "Without useless pieces", explanation: "If only 1 rail is needed, a pattern with 2 rails becomes one with 1." },
          { from: "def after", to: "    )", title: "What is left", explanation: "New quantities and new stock. The old job is not changed, since it is frozen." },
        ],
      },
    ],
  },
  {
    title: "planner.py and check.py — One door, counted twice",
    badge: "07 Optimizer",
    badgeColor: OPTIMIZER,
    goal: "Put everything behind one function that ends in time and never hands out a wrong plan.",
    problemStatement:
      "Nobody can cut 12.4 bars. The parts are there, but each has to stop in time and hand over to the next. And before anybody cuts steel by a plan, somebody has to count it again.",
    plainEnglish:
      "Four people at one table. The first makes a plan by hand. The second finds good patterns. The third picks whole numbers of them. The fourth has not listened to the others and counts the result with nothing but the order.",
    mathBridge:
      "Whole numbers make it an integer program, and HiGHS solves it with the patterns that were found. If the plan costs as much as the floor, it is proven to be the best. If not, the screen says how much cheaper another one could be at most.",
    handWorkedTrace: `The six gates again:
  6 new bars with 1 post, 1 top rail, 1 bottom rail, 1 brace, 2 feet
  3 offcuts with 2 braces
Count it again:
  posts 6, top rails 6, bottom rails 6, feet 6 x 2 = 12
  braces 6 x 1 + 3 x 2 = 12. Everything is there.
  one offcut: 2 x 34 1/4 + 1/8 = 68 5/8, less than 71 1/2 inches
  cost 6 x 64 = 384 USD
The floor from column generation is 384 USD as well, so this is the best plan.`,
    stepByStepWalkthrough: [
      { step: "1. Write the second count", detail: "`check.py` knows the order and the plan and nothing else. It gives back a list of mistakes, which should be empty." },
      { step: "2. Begin with a plan", detail: "`plan_by_hand` comes first, so there is always an answer." },
      { step: "3. Share out the time", detail: "Every part gets a moment at which it has to stop." },
      { step: "4. Take the cheapest and check it", detail: "If something is wrong, no plan is better than a wrong one." },
      { step: "5. Try the owner's order", detail: "`scripts/show_six_gates.py` prints the plan by hand and the best plan below each other." },
    ],
    run: "planner",
    checkpoint: "448 USD by hand, 384 USD with the optimizer, and \"No plan can be cheaper.\"",
    saasPlaybook:
      "Keep `make_plan` as the only door to the optimizer. Then you can replace everything behind it without touching the backend, and test it without a server.",
    productionEngineering:
      "Time is shared out: half for the floor, a fifth for more patterns, the rest for whole bars. So the function ends after about 10 seconds, whatever the customer has typed.",
    files: [
      {
        file: "optimization/check.py",
        guides: [
          { from: "        needed = ", to: "        needed = ", title: "The blade, counted differently", explanation: "The optimizer gives each piece a blade and the bar one more. Here we count the cuts between the pieces. Two ways, one result." },
          { from: "    for pattern, times", to: "            cut[i] +=", title: "Bar by bar", explanation: "Is it too full? And what comes out of it?" },
          { from: "    for piece, got", to: "            found.append(f\"{got}", title: "Is every piece there?", explanation: "What is cut and what is reported missing must add up to the order." },
          { from: "    for bar, count", to: "    return found", title: "Stock and cost", explanation: "No bar twice, and the price is added up again from the start." },
        ],
      },
      {
        file: "optimization/planner.py",
        guides: [
          { from: "def make_plan", to: "    bound = ", title: "By hand, then the floor", explanation: "Half of the time goes to the floor. After these lines there is already a plan and usually a bound." },
          { from: "    if with_fines(by_hand", to: "                bound = with_fines", title: "Whole bars, if needed", explanation: "If the plan by hand already costs as much as the floor, there is nothing left to do." },
          { from: "    best = replace", to: "    return best", title: "The cheapest, counted again", explanation: "The cheapest of the plans is checked. A mistake raises an error and is never shown as a plan." },
          { from: "def with_fines", to: "    return plan.cost", title: "Comparing plans", explanation: "A plan with missing pieces is not cheap. The fine makes sure that it loses against a complete one." },
        ],
      },
      {
        file: "scripts/show_six_gates.py",
        guides: [
          { from: "SIX_GATES", to: ")", title: "The owner's order", explanation: "Lengths in steps of 1/64 inch, prices in cents, and three offcuts for nothing." },
          { from: "def show", to: "        print(f\"  {times}", title: "Printing a plan", explanation: "One line for each way to cut, as somebody would write it on a board." },
          { from: "if __name__", to: "    print(\"No plan", title: "Two plans to compare", explanation: "The last line is a claim. It stands there only if `best` is True." },
        ],
      },
    ],
  },
  {
    title: "test_planner.py — Is it right, and is it good?",
    badge: "08 Tests",
    badgeColor: TESTS,
    goal: "Find mistakes in the optimizer before a customer does, and measure what it saves.",
    problemStatement: "A plan with a mistake looks like any other plan. You would hear about it from a customer who has just cut a bar too short. And a plan can be right but not the best, which nobody would ever tell you.",
    plainEnglish: "Check it like a pupil who solves the same problem in two ways. The second way may be slow and simple, as long as it shares nothing with the first. If both agree on many small orders, a mistake in the fast one has no place to hide.",
    mathBridge: "`cheapest` tries every way to cut and keeps the best. That is hopeless for a real order but fine for a few pieces. 40 small random orders are compared, some with too little stock. For large orders nobody knows the best cost, but it must lie between the floor and the plan by hand.",
    handWorkedTrace: `Two tables: 2 rails of 39 inches, 4 legs of 30, bars of 100 at 40 USD.
Longest first:
  2 rails | 3 legs | 1 leg          3 bars, 120 USD
Every other way with 3 bars costs the same 120 USD.
With 2 bars:
  one rail and two legs, twice      2 bars,  80 USD
With 1 bar:
  2 x 39 + 4 x 30 = 198 inches do not fit on 100.
So 80 USD is the best, and the optimizer has to say the same.`,
    stepByStepWalkthrough: [
      { step: "1. Test what you can do in your head", detail: "Two tables, a blade that is just too wide, an offcut that should be used first." },
      { step: "2. Test when it cannot work", detail: "Too few bars: the plan must name the missing piece and not fail." },
      { step: "3. Try everything", detail: "Write `cheapest` without looking at the optimizer, and compare on 40 random orders." },
      { step: "4. Test the checker", detail: "Give `problems` three wrong plans. A checker that never complains is worth nothing." },
      { step: "5. Measure", detail: "`scripts/show_benchmark.py` plans random orders of growing size and prints what is saved." },
    ],
    run: "optimizer_tests",
    checkpoint: "49 passed: 5 small examples, 40 orders against trying everything, 4 large ones.",
    saasPlaybook: "The benchmark is honest advertising. Against a careful person we save between 1% and 4%, not 30%. A customer who hears the true number and sees it at their own saw has a reason to trust you.",
    productionEngineering: "Every time a customer reports a bad plan, save their order as a test first and repair the code afterwards. Then the same mistake cannot come back.",
    files: [
      {
        file: "optimization/tests/test_planner.py",
        guides: [
          { from: "def test_longest", to: "    assert plan.best", title: "An example from your head", explanation: "Two tables. The plan by hand needs 3 bars, the best one 2." },
          { from: "def cheapest", to: "    )", title: "Trying everything", explanation: "For each bar, try every number of each piece, and ask the same question about the rest." },
          { from: "def test_small_jobs", to: "    assert plan.cost + fine", title: "40 random orders", explanation: "Three things must be equal: the plan, the best of everything, and the floor." },
          { from: "def test_large_jobs", to: "    assert plan.lowest", title: "Large orders", explanation: "`make_plan` raises an error if the second count disagrees, so this tests the check as well." },
          { from: "def test_the_second_count", to: "    assert problems(TABLE, replace(right, missing", title: "Testing the checker", explanation: "A bar that is too full, a wrong price, and a piece that is said to be missing." },
        ],
      },
      {
        file: "scripts/show_benchmark.py",
        guides: [
          { from: "def random_order", to: "    return Job", title: "An order nobody chose", explanation: "The seed makes it the same order each time, so two runs can be compared." },
          { from: "for kinds, bars in", to: "    print(f\"{kinds", title: "Five sizes, five orders each", explanation: "Saved against the plan by hand, how many are proven, and how far the others could be off." },
        ],
      },
    ],
  },
  {
    title: "settings.py and database.py — Four tables",
    badge: "09 Backend",
    badgeColor: BACKEND,
    goal: "Decide what the product has to remember, and write it as four tables that work with SQLite and PostgreSQL.",
    problemStatement:
      "The owner types a list on Saturday and wants to print it on Monday. Another shop must never see it. And we want to know how many plans each customer makes, because that is what we charge for.",
    plainEnglish:
      "Four questions, four tables. Who are you? `accounts`. Are you signed in? `sign_ins`. Which lists are yours? `cut_lists`. How much have you used? `plans_made`.",
    mathBridge:
      "A plan belongs to exactly one job. So a list has a `version` that goes up with every change of the job, and a changed job loses its plan. Then the page can never show an old plan beside a new list.",
    handWorkedTrace: `The life of one list:
  what happens                          version   plan
  the owner saves six gates                1      none
  the optimizer has worked it out          1      384 USD
  the owner needs seven gates              2      none
  the optimizer has worked it out          2      a new one
A plan for version 1 that arrives late finds version 2 and is not saved.`,
    stepByStepWalkthrough: [
      { step: "1. Read the settings in one place", detail: "`backend/settings.py` reads `DATABASE_URL`. Without it, the app uses the file `cutopt.db` on your computer." },
      { step: "2. Write the tables as classes", detail: "SQLAlchemy turns each class into a table. Job and plan are saved as JSON, since nobody searches inside them." },
      { step: "3. Point every row to its account", detail: "`ondelete=\"CASCADE\"` means that deleting an account deletes everything that belongs to it." },
      { step: "4. Connect", detail: "On your computer the tables are created when the app starts. On the server, `scripts/create_tables.py` does it once." },
    ],
    run: "database",
    checkpoint: "Four names: accounts, sign_ins, cut_lists, plans_made.",
    saasPlaybook:
      "Three of the four tables stay the same in your own product. Only `cut_lists` gets another name, and its `job` and `plan` another content.",
    productionEngineering:
      "When a column is added later, customers already have rows. At that point add a program for migrations, such as Alembic. Until the first paying customer, creating the missing tables is enough.",
    files: [
      {
        file: "backend/settings.py",
        guides: [
          { from: "class Settings", to: "    free_plans", title: "Everything that can differ", explanation: "The rest of the program gets this object and never asks the computer by itself." },
          { from: "    if url is None", to: "        raise", title: "Fail early and clearly", explanation: "A server without a database would lose every list with the next version. Better not to start." },
          { from: "    return Settings", to: "    )", title: "Values that work without help", explanation: "On your computer nothing has to be set. The address is changed so that SQLAlchemy uses the package psycopg." },
        ],
      },
      {
        file: "backend/database.py",
        guides: [
          { from: "class Account", to: "    created_at", title: "Customers", explanation: "The password itself is not here, only its hash. `paid_until` is all the billing that the first customers need." },
          { from: "class SignIn", to: "    expires_at", title: "Who is signed in", explanation: "The table has only the hash of each token. Somebody who steals the table cannot sign in with it." },
          { from: "class CutList", to: "    updated_at", title: "The lists", explanation: "`job` is what the customer typed, and `plan` is the plan for exactly this job, or nothing." },
          { from: "def connect", to: "    return create_engine", title: "Two kinds of connection", explanation: "A file on your computer, and PostgreSQL on the server. There, the database keeps the pool of connections, so the app keeps none." },
        ],
      },
      {
        file: "scripts/create_tables.py",
        guides: [
          { from: "direct = ", to: "settings = ", title: "A direct connection", explanation: "Changes to tables should not go through the pool of connections, so another address is used if there is one." },
          { from: "Base.metadata", to: "Base.metadata", title: "Create what is missing", explanation: "Tables that exist are left alone, so you can run it twice." },
        ],
      },
    ],
  },
  {
    title: "shapes.py — What may come in",
    badge: "10 Backend",
    badgeColor: BACKEND,
    goal: "Refuse everything that is not a cutting list, with a sentence that the customer understands.",
    problemStatement:
      "Anybody on the internet can send anything to your server: a length of minus five, a million pieces, a word where a number belongs. The optimizer must never see it.",
    plainEnglish:
      "Think of a counter in a shop with a form. The clerk looks at the form before it goes to the workshop. If something is missing, the customer hears it at once and not an hour later.",
    mathBridge:
      "The limits are chosen so that the optimizer can keep its promise: at most 60 kinds of pieces, 5,000 pieces and lengths of 200,000 steps. `strict=True` refuses the text \"6\" for the number 6. One rule needs two fields at once: no piece may be longer than every bar.",
    handWorkedTrace: `Four forms at the counter:
  length 5,184, quantity 6            passes
  length 0                            refused: at least 1
  quantity "6", a text                refused: not a whole number
  length 16,000, longest bar 15,360   refused: "Post is longer than every bar"
Largest length allowed: 200,000 / 64 = 3,125 inches, about 260 feet.`,
    stepByStepWalkthrough: [
      { step: "1. Name the small types", detail: "`Name` and `Steps` carry their limits with them, so no field can forget them." },
      { step: "2. Forbid what is unknown", detail: "`extra=\"forbid\"` refuses a misspelled field. Without it, the field is ignored and the customer wonders." },
      { step: "3. Add the rule about two fields", detail: "`can_be_planned` runs after all fields are read, and raises an error with a sentence for the customer." },
      { step: "4. Translate for the optimizer", detail: "`for_optimizer` makes a `Job` from lesson 2. After that, nothing from the web is left in it." },
    ],
    run: "shapes",
    checkpoint: "The sentence for the customer. In lesson 12, main.py takes away the words in front of it.",
    saasPlaybook:
      "Collect the wrong forms of your first customers. Each one becomes a line in this file and a line in the test, and the next customer does not need to call.",
    productionEngineering:
      "Limits also protect your bill. Without them, one order with a million pieces keeps a server busy for as long as you let it.",
    files: [
      {
        file: "backend/shapes.py",
        guides: [
          { from: "Name = ", to: "Steps = ", title: "Types with limits", explanation: "A name has 1 to 100 characters without spaces around it. A length is a whole number from 1 to 200,000." },
          { from: "class JobIn", to: "    bars:", title: "The order", explanation: "Each limit stands beside its field, and FastAPI checks them all before your own code runs." },
          { from: "    def can_be_planned", to: "        return self", title: "Rules about several fields", explanation: "The text of the error is shown in the browser as it is, so it is written for the customer." },
          { from: "class PlanOut", to: "    by_hand", title: "What goes out", explanation: "`by_hand` is the cost of the plan with a pencil. The screen shows the difference, which is what the customer pays for." },
        ],
      },
    ],
  },
  {
    title: "accounts.py — Who is there",
    badge: "11 Backend",
    badgeColor: BACKEND,
    goal: "Let people sign up and in, without a single password or token in the database.",
    problemStatement:
      "Customers use the same password in many places. If your database is ever stolen, their passwords must not be in it. And nobody should be able to try a thousand passwords.",
    plainEnglish:
      "A hash is like a print of a key in wax. You can check whether a key fits the print, but you cannot turn the print back into a key. We save only prints.",
    mathBridge:
      "`scrypt` is slow on purpose and needs a lot of memory, so guessing is expensive for a thief as well. A token has 32 random bytes, so nobody can guess it, and a fast hash is enough for it.",
    handWorkedTrace: `Memory for one guess at a password:
  128 x 32,768 x 8 = 33,554,432 bytes = 32 MB
Possible tokens with 32 random bytes:
  2 to the power of 256, a number with 78 digits
Length of a saved password:
  32 signs of salt + 1 dollar sign + 64 signs of hash = 97`,
    stepByStepWalkthrough: [
      { step: "1. Hash the password", detail: "Each account gets its own salt, so two people with the same password have different hashes." },
      { step: "2. Start a session", detail: "Send the token as a cookie that scripts cannot read, and save only its hash." },
      { step: "3. Ask who sends a request", detail: "`Customer` is a parameter type. A function that has it only runs for somebody who is signed in." },
      { step: "4. Slow down the guessing", detail: "Ten wrong passwords lock the account for 15 minutes." },
      { step: "5. Record a payment", detail: "The first customers pay by invoice. `scripts/mark_paid.py` writes down until when." },
    ],
    run: "accounts",
    checkpoint: "97 True False: the length of the saved text, the right password, and a wrong one.",
    saasPlaybook:
      "This file knows nothing about bars. Take it into your next product as it is. If your customers are large companies, they will ask to sign in with the account of their company. Then buy that part.",
    productionEngineering:
      "Two things are missing on purpose: an email to confirm the address, and one for a forgotten password. Both need a service that sends mail. Until then, you help the first customers by hand.",
    files: [
      {
        file: "backend/accounts.py",
        guides: [
          { from: "def hash_password", to: "    return f", title: "The print of the key", explanation: "The salt is saved beside the hash, because it is needed to check the password again." },
          { from: "def start_session", to: "    response.set_cookie", title: "The cookie", explanation: "`httponly` hides it from scripts, `secure` sends it only over https, and `samesite` keeps other websites from using it." },
          { from: "def signed_in", to: "    return account", title: "Who sends this request?", explanation: "FastAPI calls this before the function that needs a customer. Without a valid session the answer is 401." },
          { from: "def sign_in(", to: "    start_session(db, account.id, request, response)", title: "Signing in", explanation: "The work is the same for an unknown address, so the time does not tell a stranger who has an account." },
        ],
      },
      {
        file: "scripts/mark_paid.py",
        guides: [
          { from: "email, days", to: "email, days", title: "Two words after the command", explanation: "The address of the customer and the number of days." },
          { from: "with Session", to: "print(f", title: "One line in one table", explanation: "If no account has this address, it says so. Nobody has to wonder whether it worked." },
        ],
      },
    ],
  },
  {
    title: "cut_lists.py and main.py — From a request to a plan",
    badge: "12 Backend",
    badgeColor: BACKEND,
    goal: "Save lists, call the optimizer, and make sure that nobody sees or overwrites what they should not.",
    problemStatement:
      "The same list is open in two windows. A plan takes seconds, and the list changes meanwhile. Somebody types the address of another customer's list. All three will happen, and none may do harm.",
    plainEnglish:
      "Every question to the database names two things: the list and its owner. A list of somebody else is then not forbidden but not there, and the answer is the same as for a list that never existed.",
    mathBridge:
      "A change names the version that it started from: update the list where the version is still 1. If another window was faster, no row matches, `rowcount` is 0, and the answer is 409 instead of a lost change.",
    handWorkedTrace: `Two windows with version 1 of the same list:
  window A saves: where version = 1  ->  1 row changed, now version 2
  window B saves: where version = 1  ->  0 rows changed
  answer to B: 409, "this list was changed in another window"
Nothing of A is lost, and B knows why.`,
    stepByStepWalkthrough: [
      { step: "1. Write `find`", detail: "It asks for the list and the account together. Every other function goes through it or asks the same way." },
      { step: "2. Save with a version", detail: "Compare the version inside the update itself. Looking first and saving afterwards leaves a gap between the two." },
      { step: "3. Close the database, then solve", detail: "The optimizer needs seconds. No connection should wait that long." },
      { step: "4. Save plan and use together", detail: "One commit writes the plan and the row in `plans_made`, so both happen or neither." },
      { step: "5. Put the app together", detail: "`main.py` connects settings, database and both groups of addresses, and serves the screen when it is built." },
    ],
    run: "cut_lists",
    checkpoint: "ok 401: the app runs, and it shows no lists to a stranger.",
    saasPlaybook:
      "Read, check, solve, save: this function is the heart of every product of this kind. Only the import of `make_plan` changes.",
    productionEngineering:
      "This works because a solve ends after 10 seconds at the latest. If yours needs minutes, put a table of jobs and a worker between the request and the solver, and leave the rest as it is.",
    files: [
      {
        file: "backend/cut_lists.py",
        guides: [
          { from: "def find", to: "    return found", title: "The one way to a list", explanation: "Two conditions, one for the list and one for the customer. The test signs in as somebody else and gets 404." },
          { from: "def change", to: "    return CutListOut.model_validate(find(db, account.id, id))", title: "Saving a change", explanation: "The plan stays if only the name has changed. A changed job loses it." },
          { from: "def plan(", to: "    db.close()", title: "Before the solver", explanation: "Free plans are counted, the list is read, and the connection is given back." },
          { from: "    start = time.monotonic()", to: "    return CutListOut.model_validate(find(db, account_id, id))", title: "The solver and after it", explanation: "`make_plan` is the only thing the backend knows about the optimizer. The plan is saved only if the version is still the same." },
        ],
      },
      {
        file: "backend/main.py",
        guides: [
          { from: "def create_app", to: "    app.include_router(cut_lists", title: "One function makes the app", explanation: "Tests call it with their own settings and get an app of their own." },
          { from: "    @app.exception_handler", to: "        return JSONResponse", title: "Refusals in one sentence", explanation: "FastAPI answers with a list of details. The screen needs one sentence, with the place counted from 1 as people do." },
          { from: "    @app.get", to: "        return \"ok\"", title: "Is it alive?", explanation: "The first address to open after a deployment." },
          { from: "    if BUILT", to: "app = create_app", title: "The screen from the same address", explanation: "The built React files are served here, so browser and backend share one address and one cookie." },
        ],
      },
    ],
  },
  {
    title: "test_api.py — Visitors who try everything",
    badge: "13 Tests",
    badgeColor: TESTS,
    goal: "Try the backend as customers and as strangers do, without a browser.",
    problemStatement: "The dangerous mistakes of a backend are quiet. If somebody can open the list of another shop, no error appears anywhere. You learn it from the other shop.",
    plainEnglish: "Invent two customers, Anna and Ben. Anna saves a list. Ben tries to read it, change it, plan it and delete it. After each attempt, Anna's list must be as it was. No customer will be so thorough, so we have to be.",
    mathBridge: "Each test gets a new app with an empty database, so no test depends on another. Passwords are hashed with little work here, because the tests check the logic and not the speed. The optimizer is the real one.",
    handWorkedTrace: `Anna plans two tables:
  POST /api/accounts               201   she has an account
  POST /api/cut-lists              201   version 1, no plan
  POST /api/cut-lists/.../plan     200   80 USD, by hand 120 USD
Ben opens the address of Anna's list:
  GET  /api/cut-lists/...          404   not "forbidden", but "not there"
Anna has 3 free plans in this test:
  plans 1, 2 and 3                 200
  plan 4                           402   please pay`,
    stepByStepWalkthrough: [
      { step: "1. An app for each test", detail: "The fixture `app` makes an empty database and removes it afterwards." },
      { step: "2. The way that should work", detail: "From the account to the plan, with the numbers that you know from lesson 8." },
      { step: "3. The ways that should not", detail: "No session, somebody else's list, ten wrong passwords, a session that has ended." },
      { step: "4. Two things at once", detail: "A list that changes while its plan is worked out. The test makes this happen on purpose." },
      { step: "5. Wrong forms", detail: "One line for each mistake and the sentence it should give." },
    ],
    run: "backend_tests",
    checkpoint: "19 passed.",
    saasPlaybook: "When a customer asks whether their data is safe, `test_nobody_touches_the_list_of_somebody_else` is your answer. It runs after every change.",
    productionEngineering: "Set `TEST_DATABASE_URL` and the same tests run with PostgreSQL. SQLite forgives things that PostgreSQL does not, so run both before a deployment.",
    files: [
      {
        file: "backend/tests/conftest.py",
        guides: [
          { from: "os.environ", to: "os.environ", title: "Before anything else", explanation: "pytest reads this file first. So the app that `main.py` makes gets an empty database in memory, and never your own." },
        ],
      },
      {
        file: "backend/tests/test_api.py",
        guides: [
          { from: "def app(", to: "    app.state.engine.dispose()", title: "A new app each time", explanation: "Everything before `yield` prepares the test, and everything after it cleans up." },
          { from: "def test_from_list_to_plan", to: "    assert [line", title: "The way that should work", explanation: "The plan is the one from lesson 8: one rail and two legs, twice." },
          { from: "def test_nobody_touches", to: "    assert anna.get(path).json() == made", title: "Ben tries everything", explanation: "The last line is the important one: Anna's list is unchanged." },
          { from: "def test_a_list_changed", to: "    assert anna.get(path).json()[\"plan\"]", title: "While the solver runs", explanation: "The optimizer is replaced by one that changes the list first. The late plan must not be saved." },
          { from: "        ({\"pieces\": [{\"name\": \"mast\"", to: "        ({\"color\"", title: "Six wrong forms", explanation: "Too long, empty, not whole, too many, negative, and a field that does not exist." },
        ],
      },
    ],
  },
  {
    title: "lengths.ts and drafts.ts — From typed text to a job",
    badge: "14 Screen",
    badgeColor: SCREEN,
    goal: "Read lengths the way people write them, and write them back the same way.",
    problemStatement:
      "The owner writes 54 3/4, not 54.75. If the form makes them calculate, they will use the pencil again. If the program reads one length wrong, a bar is cut wrong.",
    plainEnglish:
      "One small file is the translator between the shop and the program. The shop speaks in feet, inches and fractions, the program in whole steps. Nobody else needs to know both languages.",
    mathBridge:
      "A length in inches times 64 must be a whole number of steps. If it is not, the length cannot be set on the tape, and the function gives back null instead of rounding in secret.",
    handWorkedTrace: `54 3/4 inches:
  54 x 64 = 3,456 and 3/4 x 64 = 48, together 3,504 steps
Back again:
  3,504 = 54 x 64 + 48, and 48/64 = 24/32 = 12/16 = 6/8 = 3/4
81 1/3 inches:
  81 x 64 = 5,184 and 64/3 = 21.33..., not a whole number, so null`,
    stepByStepWalkthrough: [
      { step: "1. Set up the screen", detail: "Write `package.json`, `vite.config.js` and `tsconfig.json`, then run `npm install` in `frontend/`." },
      { step: "2. Read and write a length", detail: "Take the feet off first, then a number, then a fraction. For writing, halve top and bottom as long as both are even." },
      { step: "3. Test the way back", detail: "For every length below 700 steps, writing and reading again must give the same number." },
      { step: "4. Describe the server", detail: "`api.ts` has the shapes from `backend/shapes.py` and one function for each request." },
      { step: "5. Prepare an example", detail: "`example.ts` has the six gates, so that a new customer sees a filled form." },
      { step: "6. From a draft to a job", detail: "`toJob` gives back a job, or one sentence about the first box that cannot be read." },
    ],
    run: "lengths",
    checkpoint: "All 7 tests pass. They need no browser, because these files know nothing of a page.",
    saasPlaybook:
      "Every trade has its own way of writing: times such as 7.30 or half past seven, weights, clock numbers. Ask for a photo of a real list before you build the form.",
    productionEngineering:
      "Keep the translation in the browser and send whole steps to the server. Then there is one rule for rounding and not two that differ by one step.",
    files: [
      {
        file: "frontend/package.json",
        guides: [
          { from: "  \"scripts\"", to: "  },", title: "Three commands", explanation: "`npm run dev` while you work, `npm test`, and `npm run build` for the server." },
          { from: "  \"dependencies\"", to: "    \"react-dom\"", title: "Only React", explanation: "No package for forms, tables or styles. Each one would have to be learned and kept up to date." },
        ],
      },
      {
        file: "frontend/vite.config.js",
        guides: [
          { from: "export default", to: "});", title: "Two programs, one address", explanation: "While you work, everything under `/api` is passed on to FastAPI. So the browser sees one address, as it will on the server." },
        ],
      },
      {
        file: "frontend/tsconfig.json",
        guides: [
          { from: "    \"strict\"", to: "    \"noUnusedLocals\"", title: "Let the computer complain", explanation: "A price that may be missing must be handled before it is used. TypeScript finds each place where it is not." },
        ],
      },
      {
        file: "frontend/src/lengths.ts",
        guides: [
          { from: "const STEPS", to: "const STEPS", title: "The size of a step", explanation: "64 steps in an inch, 10 in a millimeter. It is written down here and nowhere else in the screen." },
          { from: "export function readLength", to: "  return steps > 0", title: "Reading", explanation: "The last line compares with the nearest whole number of steps. If the length is not one, the answer is null." },
          { from: "export function writeLength", to: "  return top === 0", title: "Writing", explanation: "The loop shortens 48/64 to 3/4. A length without a fraction is written as a plain number." },
          { from: "export function readPrice", to: "  return cents", title: "Prices", explanation: "The same idea with cents. A price of 64.005 is refused." },
        ],
      },
      {
        file: "frontend/src/lengths.test.ts",
        guides: [
          { from: "test(\"lengths as people", to: "});", title: "As people write", explanation: "Eleven ways to write a length in inches: with a comma, a hyphen, feet, or a curly quote." },
          { from: "test(\"what is not", to: "});", title: "What must be refused", explanation: "Reading something wrong is worse than refusing it." },
          { from: "test(\"what is written", to: "});", title: "There and back", explanation: "699 lengths in two units. One loop finds what examples miss." },
        ],
      },
      {
        file: "frontend/src/api.ts",
        guides: [
          { from: "export type Unit", to: "export type Account", title: "The same shapes again", explanation: "They match `backend/shapes.py`. If you change one, change the other." },
          { from: "export interface Api", to: "}", title: "What the screens need", explanation: "The screens get this as an argument. A test can hand them something that needs no server." },
          { from: "async function send", to: "}", title: "One function for all requests", explanation: "It turns every refusal into an error with a sentence that can be shown." },
          { from: "export const server", to: "};", title: "The real one", explanation: "One line for each request. Compare them with lessons 11 and 12." },
        ],
      },
      {
        file: "frontend/src/example.ts",
        guides: [
          { from: "export const SIX_GATES", to: "};", title: "The owner's order again", explanation: "The same numbers as in `show_six_gates.py`, so the screen must say 384 USD as well." },
        ],
      },
      {
        file: "frontend/src/drafts.ts",
        guides: [
          { from: "export function toDraft", to: "}", title: "From a job to text", explanation: "Whole steps become 54 3/4 again. An empty box for the stock means: as many as you like." },
          { from: "export function toJob", to: "}", title: "From text to a job", explanation: "Empty rows are ignored. The first problem ends the function with a sentence that names the piece." },
          { from: "export function paste", to: "}", title: "From a spreadsheet", explanation: "Copied cells are separated by tabs and lines. They fill the table from the row where they were pasted." },
        ],
      },
      {
        file: "frontend/src/drafts.test.ts",
        guides: [
          { from: "test(\"a job survives", to: "});", title: "Nothing is lost", explanation: "From the job to the form and back gives the same job." },
          { from: "test(\"one sentence", to: "});", title: "Eight mistakes, eight sentences", explanation: "Read the sentences aloud. Would a customer know what to do?" },
          { from: "test(\"cells from", to: "});", title: "Pasting", explanation: "Two rows with three cells, as a spreadsheet hands them over." },
        ],
      },
    ],
  },
  {
    title: "App.tsx and Editor.tsx — The screens",
    badge: "15 Screen",
    badgeColor: SCREEN,
    goal: "Build the page on which a customer types a list, presses one button and reads the plan.",
    problemStatement:
      "While somebody types, the form is wrong most of the time: a length that is only half written, an empty row. The page must allow that and still never send a wrong list.",
    plainEnglish:
      "The form keeps exactly what was typed, as text. We call it a draft. Only when the button is pressed, the draft becomes a job, or a sentence that says what is missing.",
    mathBridge:
      "Three facts decide what the page shows: the draft, the saved list, and whether they are the same. Everything else is worked out from these. A plan is shown only when nothing has changed since it was made.",
    handWorkedTrace: `The owner changes the feet from 11 1/4 to 12 inches:
  typed so far   as a job                what the page shows
  "11 1/4"       720 steps               the plan
  "1"            64 steps, but changed   "Make the plan again to see it"
  ""             no length               the same; the button would name the row
  "12"           768 steps, changed      the button makes a new plan`,
    stepByStepWalkthrough: [
      { step: "1. Start the page", detail: "`index.html` has one empty element, and `main.tsx` puts the app into it." },
      { step: "2. Decide what to show", detail: "`App.tsx` asks who is signed in. Then it shows the sign-in form, or the lists and the editor." },
      { step: "3. Build the form", detail: "`Rows.tsx` shows pieces and bars alike. `Editor.tsx` puts both together with the buttons." },
      { step: "4. Draw the plan", detail: "`PlanView.tsx` draws each pattern as a bar to scale, with the price and what a plan by hand would cost." },
      { step: "5. Make it readable and printable", detail: "`app.css` handles dark screens, phones and paper. On paper, only the plan remains." },
      { step: "6. Try it", detail: "Start `uv run uvicorn backend.main:app --reload`, and `npm run dev` in `frontend/`. Create an account and press the button." },
    ],
    run: "screens",
    checkpoint: "The build ends without an error. In the browser, the six gates cost 384 USD, and the page says that this is proven.",
    saasPlaybook:
      "The page opens with an example that is already filled in. A new customer presses one button and sees what the product does, before they type anything.",
    productionEngineering:
      "Watch one customer use this page, without helping. What they ask in the first five minutes is your list for the next week.",
    files: [
      {
        file: "frontend/index.html",
        guides: [
          { from: "    <div id", to: "    <script", title: "One empty element", explanation: "Everything the customer sees is put here by the program in the line below." },
        ],
      },
      {
        file: "frontend/src/main.tsx",
        guides: [
          { from: "createRoot", to: "createRoot", title: "The start", explanation: "The app gets the real server as an argument. This is the only place where the two meet." },
        ],
      },
      {
        file: "frontend/src/App.tsx",
        guides: [
          { from: "  const [account", to: "  const [problem", title: "What the app remembers", explanation: "Who is signed in, which lists there are, and which one is open." },
          { from: "  const refresh", to: "  }, [api]);", title: "Ask the server", explanation: "Account and lists at the same time. The answer 401 is no mistake here, only somebody who is not signed in yet." },
          { from: "  if (!account)", to: "  }", title: "A stranger", explanation: "Whoever is not signed in gets the form for it." },
          { from: "      <nav", to: "      </nav>", title: "The left side", explanation: "The saved lists, a button for a new one, how many free plans are left, and the way out." },
          { from: "        <Editor", to: "        />", title: "The right side", explanation: "The `key` makes a fresh form when another list is opened, and keeps the form when a list is saved." },
        ],
      },
      {
        file: "frontend/src/SignIn.tsx",
        guides: [
          { from: "  async function enter", to: "  }", title: "Send the form", explanation: "The page reads the two boxes, asks the server, and shows its sentence if it refuses." },
          { from: "      <label>", to: "      </label>", title: "Boxes that browsers know", explanation: "With `autoComplete`, the browser offers the saved password. That is safer than one people can remember." },
        ],
      },
      {
        file: "frontend/src/Editor.tsx",
        guides: [
          { from: "  const [name", to: "  const [busy", title: "What the page remembers", explanation: "The name, the draft, one problem and what it is busy with. Nothing here can be worked out from something else." },
          { from: "  const job = toJob", to: "  const changed", title: "What it works out", explanation: "`job` is a job or a sentence, and `changed` compares it with what is saved." },
          { from: "  async function save", to: "  }", title: "The button", explanation: "Save if something changed, then plan. Every error ends up as one sentence above the button." },
          { from: "        {list.plan && !changed && <PlanView", to: "        {list.plan && changed", title: "Only the right plan", explanation: "A plan for another list is never on the screen, so nobody can cut by it." },
        ],
      },
      {
        file: "frontend/src/Rows.tsx",
        guides: [
          { from: "  const set = ", to: "  const set = ", title: "Change one box", explanation: "It makes a new list of rows and hands it to the editor. The table itself remembers nothing." },
          { from: "                  <input", to: "                  />", title: "A box", explanation: "It has a name for people who use a screen reader, such as \"Length of piece 2\"." },
          { from: "                    onPaste", to: "                    }}", title: "Paste a whole list", explanation: "Only in the first column, and only if there is more than one cell. Otherwise it is a normal paste." },
          { from: "      <button", to: "      <button", title: "One more row", explanation: "The same component adds a piece or a bar." },
        ],
      },
      {
        file: "frontend/src/PlanView.tsx",
        guides: [
          { from: "  const saved", to: "  const saved", title: "What was saved", explanation: "Nothing is claimed if the plan by hand is not known or pieces are missing." },
          { from: "        {plan.cuts.map", to: "        })}", title: "One entry for each way to cut", explanation: "How often, a drawing, and the pieces in words. That is what the person at the saw needs." },
          { from: "function verdict", to: "}", title: "Honest words", explanation: "Four cases, from \"proven\" to \"the best we found in the time\"." },
          { from: "function Drawing", to: "}", title: "The bar to scale", explanation: "Each piece is as wide as its share of the bar. No drawing package is needed." },
        ],
      },
      {
        file: "frontend/src/app.css",
        guides: [
          { from: ":root", to: "}", title: "Colors for day and night", explanation: "`light-dark` has both in one line. The browser picks one." },
          { from: ".bar {", to: "  background: var(--piece)", title: "The drawing", explanation: "What is left over is striped, so scrap can be seen at once." },
          { from: "@media print", to: "}", title: "On paper", explanation: "Menu and form disappear, and no pattern is split between two pages." },
        ],
      },
    ],
  },
  {
    title: "build.py and vercel.json — On the internet",
    badge: "16 Deploy",
    badgeColor: DEPLOY,
    goal: "Give the product an address, a real database, and a way back if a new version is wrong.",
    problemStatement:
      "On your computer, two programs run and the data is in one file. A customer needs one address that is always there, and their lists must survive every new version.",
    plainEnglish:
      "Vercel takes your folder, builds the screen into plain files, and starts the Python program when somebody asks for something. The database lives at a provider of its own, because files on such a server do not last.",
    mathBridge:
      "Check the limits before you build for a platform. A solve takes at most 10 seconds and a request may take 60, so there is enough time. The package has about 107 MB and may have 500.",
    handWorkedTrace: `Does it fit?
  a solve            10 seconds at most    allowed here   60 seconds
  the package        about 107 MB          allowed       500 MB
What does it need?
  one program        backend.main:app
  one build step     python scripts/build.py
  one variable       DATABASE_URL
Not needed: Redis, a queue, a worker, containers.`,
    stepByStepWalkthrough: [
      { step: "1. Let a machine test", detail: "Put the project on GitHub. `test.yml` runs all tests with PostgreSQL after every push." },
      { step: "2. Connect the folder", detail: "With an account at Vercel: `npm install --global vercel`, then `vercel link`." },
      { step: "3. Add the database", detail: "`vercel install neon`, then `uv run --env-file .env.local python -m scripts.create_tables`." },
      { step: "4. Deploy", detail: "`vercel`. The first time this is the address for customers. Later it is a preview, and `vercel --prod` is for customers." },
      { step: "5. Look at it", detail: "Open `/api/health`, which should say \"ok\". Then plan the six gates and compare: 384 USD." },
    ],
    run: "deploy",
    checkpoint: "All tests pass. Run them before every deployment.",
    saasPlaybook:
      "Show it to one shop this week. Plan one of their real lists beside them, and compare with their own plan. That tells you more than ten more features.",
    productionEngineering:
      "We built the package with `vercel build` but did not deploy it to an account, because that belongs to you. If a command differs from what you see, trust the page of the provider. And know the way back: Vercel can return to the last version within a moment.",
    files: [
      {
        file: ".github/workflows/test.yml",
        guides: [
          { from: "    services:", to: "        options", title: "A real database", explanation: "PostgreSQL starts beside the tests, with a password that is good for nothing else." },
          { from: "      - run: pip", to: "        working-directory", title: "The same commands as yours", explanation: "Install, test the backend and the optimizer, then test and build the screen." },
        ],
      },
      {
        file: "scripts/build.py",
        guides: [
          { from: "npm = ", to: "    raise", title: "Stop with a reason", explanation: "If npm is missing, the deployment ends here with a sentence and not later with a blank page." },
          { from: "for command", to: "    subprocess.run", title: "Install, then build", explanation: "`npm ci` takes exactly the versions of `package-lock.json`. The result is in `frontend/dist`, where `main.py` looks for it." },
        ],
      },
      {
        file: "vercel.json",
        guides: [
          { from: "  \"regions\"", to: "  \"regions\"", title: "Where it runs", explanation: "Choose the region of your database. Each request asks the database several times, and distance is paid every time." },
          { from: "      \"maxDuration\"", to: "      \"maxDuration\"", title: "How long a request may take", explanation: "60 seconds, well above the 10 of the solver. If a request ever takes longer, something is wrong and it should stop." },
          { from: "      \"excludeFiles\"", to: "      \"excludeFiles\"", title: "What stays at home", explanation: "The source of the screen, the tests and the notes are not needed on the server." },
        ],
      },
      {
        file: "README.md",
        guides: [
          { from: "## Run it", to: "    npm run dev", title: "How to start it", explanation: "For whoever joins you, and for yourself in half a year." },
          { from: "## Where things are", to: "- `docs/", title: "Where to look", explanation: "One line for each folder. More belongs into the code itself." },
        ],
      },
    ],
  },
];
