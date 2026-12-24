import type { CourseText, Lesson } from "@/components/interactive/LessonCourse";

/**
 * The course at the end of the CutOpt chapter. The code of each lesson is the file itself and the output is what its
 * command printed, see src/components/mdx/CutOptCourse.tsx. A guide names the first and the last line it explains by
 * how they begin, so it stays right when the file changes. The numbers are checked in verify/.
 */
export type CutOptLesson = Omit<Lesson, "id" | "code" | "command" | "simulatedOutput" | "lineGuides" | "quiz"> & {
  /** Its entry in cutopt-course-runs.json */
  run: string;
  guides: { from: string; to: string; title: string; explanation: string }[];
};

export const CUTOPT_TEXT: CourseText = {
  id: "cutopt-course",
  kicker: "CUTOPT / ONE PRODUCT, STEP BY STEP",
  title: "Build CutOpt in 12 lessons",
  intro:
    "The whole chapter again, to click through beside your own editor. Each lesson has one problem, a calculation by hand, the real file with its lines explained, and a command whose output tells you that it works.",
  brief: {
    title: "The problem: cut six gates from as few bars as possible",
    note: "12 LESSONS, FROM THE PROBLEM TO VERCEL",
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

export const CUTOPT_LESSONS: CutOptLesson[] = [
  {
    title: "job.py — What a job and a plan are",
    badge: "01 Shapes",
    badgeColor: PLAN,
    goal: "Write down what goes into the optimizer and what comes out, before writing any part of the program.",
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
      { step: "1. Make the folders", detail: "Create `cutopt/` with `optimization/`, `backend/`, `frontend/` and `scripts/`. Add an empty `__init__.py` to the first two." },
      { step: "2. Describe the Python project", detail: "Write `pyproject.toml` from the chapter and run `uv sync`. It makes `.venv` and installs the packages." },
      { step: "3. Write the five shapes", detail: "`Piece`, `Bar`, `Job`, `Pattern` and `Plan`. They are frozen, so no part can change what another part is using." },
      { step: "4. Save the owner's order", detail: "Put the six gates into `scripts/show_six_gates.py`. Every later lesson tries itself out on this one order." },
    ],
    guides: [
      { from: "class Piece", to: "    available", title: "Pieces and bars", explanation: "`available` is None for bars that the shop can buy, and a number for offcuts that are already there." },
      { from: "    def room", to: "        return piece.length", title: "Where the blade is counted", explanation: "Only these two functions know about the saw. Everything after them adds up whole numbers." },
      { from: "class Pattern", to: "    counts", title: "One way to cut one bar", explanation: "Which bar, and how many of each piece. The order of the cuts on the bar does not matter." },
      { from: "class Plan", to: "        return not any", title: "A plan that says how good it is", explanation: "`lowest` is a cost that no plan can go below. If the plan costs exactly that much and nothing is missing, `best` is True." },
    ],
    run: "job",
    checkpoint: "The numbers of the calculation by hand: 5,192 for a post, and 15,368 for the room on a new bar.",
    file: "optimization/job.py",
    saasPlaybook:
      "For another product, write this file first as well. For a roster, the job is people, shifts and rules, and the plan says who works when. If you cannot write the two shapes on one page, talk to the customer again.",
    productionEngineering:
      "Whole numbers are the safeguard here. Computers store 54.75 exactly but not 0.1, and with such numbers three pieces that fit exactly may seem too long by almost nothing. The smallest step that the saw can be set to is fine enough.",
  },
  {
    title: "database.py — Four tables",
    badge: "02 Backend",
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
    guides: [
      { from: "class Account", to: "    created_at", title: "Customers", explanation: "The password itself is not here, only its hash. `paid_until` is all the billing that the first customers need." },
      { from: "class SignIn", to: "    expires_at", title: "Who is signed in", explanation: "The table has only the hash of each token. Somebody who steals the table cannot sign in with it." },
      { from: "class CutList", to: "    updated_at", title: "The lists", explanation: "`job` is what the customer typed, and `plan` is the plan for exactly this job, or nothing." },
      { from: "def connect", to: "    return create_engine", title: "Two kinds of connection", explanation: "A file on your computer, and PostgreSQL on the server. There, the database keeps the pool of connections, so the app keeps none." },
    ],
    run: "database",
    checkpoint: "Four names: accounts, sign_ins, cut_lists, plans_made.",
    file: "backend/database.py",
    saasPlaybook:
      "Three of the four tables stay the same in your own product. Only `cut_lists` gets another name, and its `job` and `plan` another content.",
    productionEngineering:
      "When a column is added later, customers already have rows. At that point add a program for migrations, such as Alembic. Until the first paying customer, creating the missing tables is enough.",
  },
  {
    title: "shapes.py — What may come in",
    badge: "03 Backend",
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
      { step: "4. Translate for the optimizer", detail: "`for_optimizer` makes a `Job` from lesson 1. After that, nothing from the web is left in it." },
    ],
    guides: [
      { from: "Name = ", to: "Steps = ", title: "Types with limits", explanation: "A name has 1 to 100 characters without spaces around it. A length is a whole number from 1 to 200,000." },
      { from: "class JobIn", to: "    bars:", title: "The order", explanation: "Each limit stands beside its field, and FastAPI checks them all before your own code runs." },
      { from: "    def can_be_planned", to: "        return self", title: "Rules about several fields", explanation: "The text of the error is shown in the browser as it is, so it is written for the customer." },
      { from: "class PlanOut", to: "    by_hand", title: "What goes out", explanation: "`by_hand` is the cost of the plan with a pencil. The screen shows the difference, which is what the customer pays for." },
    ],
    run: "shapes",
    checkpoint: "Every wrong form in the test is refused with its own sentence.",
    file: "backend/shapes.py",
    saasPlaybook:
      "Collect the wrong forms of your first customers. Each one becomes a line in this file and a line in the test, and the next customer does not need to call.",
    productionEngineering:
      "Limits also protect your bill. Without them, one order with a million pieces keeps a server busy for as long as you let it.",
  },
  {
    title: "accounts.py — Who is there",
    badge: "04 Backend",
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
    ],
    guides: [
      { from: "def hash_password", to: "    return f", title: "The print of the key", explanation: "The salt is saved beside the hash, because it is needed to check the password again." },
      { from: "def start_session", to: "    response.set_cookie", title: "The cookie", explanation: "`httponly` hides it from scripts, `secure` sends it only over https, and `samesite` keeps other websites from using it." },
      { from: "def signed_in", to: "    return account", title: "Who sends this request?", explanation: "FastAPI calls this before the function that needs a customer. Without a valid session the answer is 401." },
      { from: "def sign_in(", to: "    start_session(db, account.id, request, response)", title: "Signing in", explanation: "The work is the same for an unknown address, so the time does not tell a stranger who has an account." },
    ],
    run: "accounts",
    checkpoint: "97 True False: the length of the saved text, the right password, and a wrong one.",
    file: "backend/accounts.py",
    saasPlaybook:
      "This file knows nothing about bars. Take it into your next product as it is. If your customers are large companies, they will ask to sign in with the account of their company. Then buy that part.",
    productionEngineering:
      "Two things are missing on purpose: an email to confirm the address, and one for a forgotten password. Both need a service that sends mail. Until then, you help the first customers by hand.",
  },
  {
    title: "cut_lists.py — From a request to a plan",
    badge: "05 Backend",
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
    ],
    guides: [
      { from: "def find", to: "    return found", title: "The one way to a list", explanation: "Two conditions, one for the list and one for the customer. The test signs in as somebody else and gets 404." },
      { from: "def change", to: "    return CutListOut.model_validate(find(db, account.id, id))", title: "Saving a change", explanation: "The plan stays if only the name has changed. A changed job loses it." },
      { from: "def plan(", to: "    db.close()", title: "Before the solver", explanation: "Free plans are counted, the list is read, and the connection is given back." },
      { from: "    start = time.monotonic()", to: "    return CutListOut.model_validate(find(db, account_id, id))", title: "The solver and after it", explanation: "`make_plan` is the only thing the backend knows about the optimizer. The plan is saved only if the version is still the same." },
    ],
    run: "cut_lists",
    checkpoint: "The tests about strangers, two windows and a list that changes during planning pass.",
    file: "backend/cut_lists.py",
    saasPlaybook:
      "Read, check, solve, save: this function is the heart of every product of this kind. Only the import of `make_plan` changes.",
    productionEngineering:
      "This works because a solve ends after 10 seconds at the latest. If yours needs minutes, put a table of jobs and a worker between the request and the solver, and leave the rest as it is.",
  },
  {
    title: "lengths.ts — From 54 3/4 to steps",
    badge: "06 Screen",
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
      { step: "1. Start the screen", detail: "Write `package.json`, `vite.config.js` and `index.html` from the chapter, then run `npm install` and `npm run dev` in `frontend/`." },
      { step: "2. Read a length", detail: "Take the feet off first, then a number, then a fraction. Each may be missing, but not all of them." },
      { step: "3. Write a length", detail: "Halve top and bottom of the fraction as long as both are even." },
      { step: "4. Test the way back", detail: "For every length below 700 steps, writing and reading again must give the same number." },
    ],
    guides: [
      { from: "const STEPS", to: "const STEPS", title: "The size of a step", explanation: "64 steps in an inch, 10 in a millimeter. It is written down here and nowhere else in the screen." },
      { from: "export function readLength", to: "  return steps > 0", title: "Reading", explanation: "The last line compares with the nearest whole number of steps. If the length is not one, the answer is null." },
      { from: "export function writeLength", to: "  return top === 0", title: "Writing", explanation: "The loop shortens 48/64 to 3/4. A length without a fraction is written as a plain number." },
      { from: "export function readPrice", to: "  return cents", title: "Prices", explanation: "The same idea with cents. A price of 64.005 is refused." },
    ],
    run: "lengths",
    checkpoint: "3504, then 54 3/4 again, and null for 81 1/3.",
    file: "frontend/src/lengths.ts",
    saasPlaybook:
      "Every trade has its own way of writing: times such as 7.30 or half past seven, weights, clock numbers. Ask for a photo of a real list before you build the form.",
    productionEngineering:
      "Keep the translation in the browser and send whole steps to the server. Then there is one rule for rounding and not two that differ by one step.",
  },
  {
    title: "Editor.tsx — The screen",
    badge: "07 Screen",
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
      { step: "1. Describe the server", detail: "`api.ts` has one function for each request. The rest of the page never sees an address." },
      { step: "2. Turn a draft into a job", detail: "`drafts.ts` gives back a job or a sentence. It needs no page, so it can be tested by itself." },
      { step: "3. Build the rows once", detail: "`Rows.tsx` shows pieces and bars alike, and takes rows that are pasted from a spreadsheet." },
      { step: "4. Draw the plan", detail: "`PlanView.tsx` draws each pattern as a bar to scale, with the price and what a plan by hand would cost." },
    ],
    guides: [
      { from: "  const [name", to: "  const [busy", title: "What the page remembers", explanation: "The name, the draft, one problem and what it is busy with. Nothing here can be worked out from something else." },
      { from: "  const job = toJob", to: "  const changed", title: "What it works out", explanation: "`job` is a job or a sentence, and `changed` compares it with what is saved." },
      { from: "  async function save", to: "  }", title: "The button", explanation: "Save if something changed, then plan. Every error ends up as one sentence above the button." },
      { from: "        {list.plan && !changed && <PlanView", to: "        {list.plan && changed", title: "Only the right plan", explanation: "A plan for another list is never on the screen, so nobody can cut by it." },
    ],
    run: "editor",
    checkpoint: "54 3/4 becomes 3504. A length that is no length becomes a sentence about the top rail.",
    file: "frontend/src/Editor.tsx",
    saasPlaybook:
      "The page opens with an example that is already filled in. A new customer presses one button and sees what the product does, before they type anything.",
    productionEngineering:
      "Watch one customer use this page, without helping. What they ask in the first five minutes is your list for the next week.",
  },
  {
    title: "by_hand.py — The plan to beat",
    badge: "08 Optimizer",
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
    guides: [
      { from: "def tidy", to: "    )", title: "From cuts to a plan", explanation: "It counts what is too much or missing, puts equal patterns together, and adds up the price." },
      { from: "    order = sorted", to: "    order = sorted", title: "Which bar first", explanation: "Sorted by price for each step of length. A price of zero comes first." },
      { from: "            for at, ", to: "                    break", title: "The first bar with room", explanation: "This is the whole rule. It takes the first bar that fits and not the best one." },
      { from: "                fits = [", to: "                started.append", title: "Opening a new bar", explanation: "If no bar is left, the piece is counted as missing, and the customer is told." },
    ],
    run: "by_hand",
    checkpoint: "448 USD, with 7 new bars and 3 offcuts.",
    file: "optimization/by_hand.py",
    saasPlaybook:
      "For every product, write the rule of the pencil first. It takes a day, it shows you the data, and it is the number that your price is based on.",
    productionEngineering:
      "The rule is also the safety net. It always has an answer within a moment, whatever happens to the solver after it.",
  },
  {
    title: "patterns.py — The most valuable way to fill a bar",
    badge: "09 Optimizer",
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
    guides: [
      { from: "        self.stride = ", to: "        self.stride = ", title: "Larger steps where possible", explanation: "If every length is a multiple of 8 steps, a table with every 8th entry is enough, and the work is an eighth." },
      { from: "        self.bundles", to: "                size *= 2", title: "Bundles", explanation: "The sizes double, and the last bundle takes the rest. 5,000 equal pieces need only 13 bundles." },
      { from: "        for k, (i, size) in enumerate", to: "                best[takes:]", title: "The table", explanation: "`with_it` is the value if the bundle is taken. The better of the two choices stays." },
      { from: "        for b, room in enumerate", to: "        return found", title: "Reading the pattern", explanation: "One table answers for every kind of bar, because a shorter bar is only an earlier entry." },
    ],
    run: "patterns",
    checkpoint: "Three full patterns, and (1, 2) as the most valuable one: one rail with two legs.",
    file: "optimization/patterns.py",
    saasPlaybook:
      "The same question is inside many products. For delivery it is the most valuable tour for one van, and for a roster the most valuable week for one person. Learn to recognize it.",
    productionEngineering:
      "The table grows with the length of the bar in steps and with the number of bundles. The limits from lesson 3 keep it at about 84 MB in the worst case.",
  },
  {
    title: "columns.py — Only the patterns that help",
    badge: "10 Optimizer",
    badgeColor: OPTIMIZER,
    goal: "Start with a few patterns, let the plan say what each piece is worth, and add only patterns that make it cheaper.",
    problemStatement:
      "There may be millions of patterns, and a good plan uses a handful. We need to find these few, and we need a number that no plan can go below, so that we may say \"proven\".",
    plainEnglish:
      "Ask the plan you have: what would you pay for one more rail? With these prices, look for a pattern that is worth more than its bar costs. If there is one, add it and ask again. If there is none, no pattern in the world can help.",
    mathBridge:
      "The prices are the shadow prices of a linear program. It allows fractions of bars, so its cost is a floor: no plan with whole bars can be cheaper. This is column generation, and lesson 9 does the search in it.",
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
    guides: [
      { from: "        for piece in job.pieces:", to: "            self.lp.addCol(fine", title: "The linear program", explanation: "One row for each piece and each bar. The columns are the patterns, and we begin with almost none." },
      { from: "    def add", to: "        return True", title: "A new pattern", explanation: "A pattern becomes a column: what its bar costs, and how many of each piece it gives." },
      { from: "    def improve", to: "        return None", title: "The loop", explanation: "`row_dual` has the shadow prices. If time runs out, the answer is None, because then the floor is not known." },
      { from: "def round_up", to: "    return ceil", title: "A better floor for free", explanation: "All prices have a greatest common divisor, and every total is a multiple of it." },
    ],
    run: "columns",
    checkpoint: "100.0 bars, and a third pattern that was not there at the start: (1, 2).",
    file: "optimization/columns.py",
    saasPlaybook:
      "Customers do not ask for column generation. They ask whether the plan is the best. The floor is what lets you answer yes, or say how far away it could be at most.",
    productionEngineering:
      "The small number `1e-6` matters. The solver counts with fractions, and without a tolerance it may add the same worthless pattern for ever.",
  },
  {
    title: "planner.py — Whole bars, counted twice",
    badge: "11 Optimizer",
    badgeColor: OPTIMIZER,
    goal: "Put everything behind one function that ends in time and never hands out a wrong plan.",
    problemStatement:
      "Nobody can cut 12.4 bars. The patterns from lesson 10 have to become whole bars, within the time that is left. And before anybody cuts steel by a plan, somebody has to count it again.",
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
      { step: "1. Pick whole bars", detail: "`whole_bars.py` gives the patterns to HiGHS as an integer program, with a time limit." },
      { step: "2. Look for more patterns", detail: "`leftovers.py` adds patterns for the pieces that remain when the fractions are cut off." },
      { step: "3. Count again", detail: "`check.py` knows the order and the plan and nothing else. If something is wrong, no plan is better than a wrong one." },
      { step: "4. Compare with trying everything", detail: "The tests make small random orders, try all plans, and compare. Run them after every change." },
    ],
    guides: [
      { from: "def make_plan", to: "    bound = ", title: "By hand, then the floor", explanation: "Half of the time goes to the floor. After these lines there is already a plan and usually a bound." },
      { from: "    if with_fines(by_hand", to: "                bound = with_fines", title: "Whole bars, if needed", explanation: "If the plan by hand already costs as much as the floor, there is nothing left to do." },
      { from: "    best = replace", to: "    return best", title: "The cheapest, counted again", explanation: "The cheapest of the plans is checked. A mistake raises an error and is never shown as a plan." },
      { from: "def with_fines", to: "    return plan.cost", title: "Comparing plans", explanation: "A plan with missing pieces is not cheap. The fine makes sure that it loses against a complete one." },
    ],
    run: "planner",
    checkpoint: "448 USD by hand, 384 USD with the optimizer, and \"No plan can be cheaper.\"",
    file: "optimization/planner.py",
    saasPlaybook:
      "Keep `make_plan` as the only door to the optimizer. Then you can replace everything behind it without touching the backend, and test it without a server.",
    productionEngineering:
      "Time is shared out: half for the floor, a fifth for more patterns, the rest for whole bars. So the function ends after about 10 seconds, whatever the customer has typed.",
  },
  {
    title: "vercel.json — On the internet",
    badge: "12 Deploy",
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
      { step: "1. Connect the folder", detail: "With an account at Vercel: `npm install --global vercel`, then `vercel link`." },
      { step: "2. Add the database", detail: "`vercel install neon`, then `uv run --env-file .env.local python -m scripts.create_tables`." },
      { step: "3. Deploy", detail: "`vercel`. The first time this is the address for customers. Later it is a preview, and `vercel --prod` is for customers." },
      { step: "4. Look at it", detail: "Open `/api/health`, which should say \"ok\". Then plan the six gates and compare: 384 USD." },
    ],
    guides: [
      { from: "  \"regions\"", to: "  \"regions\"", title: "Where it runs", explanation: "Choose the region of your database. Each request asks the database several times, and distance is paid every time." },
      { from: "      \"maxDuration\"", to: "      \"maxDuration\"", title: "How long a request may take", explanation: "60 seconds, well above the 10 of the solver. If a request ever takes longer, something is wrong and it should stop." },
      { from: "      \"excludeFiles\"", to: "      \"excludeFiles\"", title: "What stays at home", explanation: "The source of the screen, the tests and the notes are not needed on the server." },
    ],
    run: "deploy",
    checkpoint: "All tests pass. Run them before every deployment.",
    file: "vercel.json",
    saasPlaybook:
      "Show it to one shop this week. Plan one of their real lists beside them, and compare with their own plan. That tells you more than ten more features.",
    productionEngineering:
      "We built the package with `vercel build` but did not deploy it to an account, because that belongs to you. If a command differs from what you see, trust the page of the provider. And know the way back: Vercel can return to the last version within a moment.",
  },
];
