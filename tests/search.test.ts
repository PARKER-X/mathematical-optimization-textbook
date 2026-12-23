import assert from "node:assert/strict";
import { test } from "node:test";
import { buildIndex } from "../src/lib/search/build.mjs";
import { createSearch } from "../src/lib/search/find.mjs";
import { sectionsOf } from "../src/lib/search/sections.mjs";

const duality = {
  slug: "duality",
  chapterNumber: 13,
  title: "Duality Theory",
  description: "Prices for scarce resources.",
  learningObjectives: ["Prove weak duality."],
  plainContent: `Every linear program has a partner.

## 1. Weak Duality

<Theorem number="13.1" title="Weak Duality">

For feasible $x$ and $y$ we have $c^T x \\le b^T y$.

</Theorem>

### Shadow prices

A **shadow price** says what one more hour is worth. See Section [2](#2-queues).

## 2. Queues in $M/M/1$

The arrival rate is $\\lambda$. Lázár knew that.

<PythonCode file="rates.py" code={"from scipy.optimize import linprog"} output={"Optimal 2600"} />

<QuickCheck question="What is a zebra?" options={["a", "b"]} correctIndex={0} explanation="An animal." />
`,
};

const others = Array.from({ length: 20 }, (_, i) => ({
  slug: `other-${i}`,
  chapterNumber: i + 14,
  title: `Topic ${i}`,
  description: "",
  learningObjectives: [],
  plainContent: `Here the shadow of a doubt has its price, and the duals of ${i + 100}.5 constraints matter.\n\n## Details\n\nThe rest of the story.\n`,
}));

const files = buildIndex([duality, ...others].map((chapter) => ({ ...chapter, sections: sectionsOf(chapter) })));
const asked: string[] = [];
const search = createSearch(async (name) => {
  asked.push(name);
  if (!files.has(name)) throw new Error(`There is no file ${name}`);
  return files.get(name);
});
const first = async (query: string) => (await search.find(query))[0]?.href;

test("a chapter is cut at its headings, and holds what a reader sees", () => {
  const sections = sectionsOf(duality);
  assert.deepEqual(
    sections.map(({ id, level, heading }) => [id, level, heading]),
    [["", 1, "Duality Theory"], ["1-weak-duality", 2, "1. Weak Duality"], ["shadow-prices", 3, "Shadow prices"], ["2-queues-in-mm1", 2, "2. Queues in M/M/1"]]
  );
  assert.equal(sections[0].text, "Prices for scarce resources. Prove weak duality. Every linear program has a partner.");
  assert.equal(sections[1].text, "Theorem 13.1: Weak Duality For feasible x and y we have c^T x ≤ b^T y.");
  assert.equal(sections[3].text, "The arrival rate is λ. Lázár knew that. rates.py from scipy.optimize import linprog");
});

test("a search loads only the words that start like those of the query", async () => {
  await search.find("weak duality");
  assert.deepEqual(asked, ["index", "words/we", "words/du"]);
  await search.find("weak dual");
  assert.equal(asked.length, 3);
});

test("the section about something comes before those that mention it", async () => {
  assert.equal(await first("shadow price"), "/chapters/duality#shadow-prices");
  assert.equal(await first("duality"), "/chapters/duality");
  assert.equal(await first("chapter 20"), "/chapters/other-6");
  assert.equal((await search.find("shadow price"))[0].under, "1. Weak Duality");
});

test("words are found however they are written", async () => {
  assert.equal(await first("Shadow PRICES"), "/chapters/duality#shadow-prices");
  assert.equal(await first("what is the shadow price"), "/chapters/duality#shadow-prices");
  assert.equal(await first("theorem 13.1"), "/chapters/duality#1-weak-duality");
  for (const query of ["M/M/1", "lambda", "λ", "lazar", "linpr"]) assert.equal(await first(query), "/chapters/duality#2-queues-in-mm1", query);
});

test("nothing is found for words that are not there", async () => {
  for (const query of ["zebra", "2600", "xylophone", "?", " "]) assert.deepEqual(await search.find(query), [], query);
  // One word that is nowhere does not hide the rest
  assert.equal(await first("lambda xylophone"), "/chapters/duality#2-queues-in-mm1");
});

test("the excerpt shows the words of the query", async () => {
  const [result] = await search.find("linprog");
  const pieces = await search.excerpt(result, "linprog");
  assert.deepEqual(pieces.filter(({ found }) => found), [{ text: "linprog", found: true }]);
  assert.equal(pieces.map(({ text }) => text).join(""), "… rates.py from scipy.optimize import linprog");
});

test("a file that could not be loaded is asked for again", async () => {
  let online = false;
  const again = createSearch(async (name) => {
    if (!online) throw new Error("offline");
    return files.get(name);
  });
  await assert.rejects(again.find("duality"), /offline/);
  online = true;
  assert.equal((await again.find("duality"))[0].href, "/chapters/duality");
});
