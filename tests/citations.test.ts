import assert from "node:assert/strict";
import { test } from "node:test";
import { citeSources } from "../src/lib/citations.mjs";

const cite = (source: string) => `<Cite source="${source}" />`;
const fail = (_: number, message: string) => assert.fail(message);

test("sources are numbered in the order of their first mention", () => {
  const text = `Bland${cite("bland-1977")}, Dantzig${cite("dantzig-2002, bixby-2012")}, Bland again${cite("bland-1977")}.`;
  const { plain, site, sources } = citeSources(text, fail);

  assert.deepEqual(sources, ["bland-1977", "dantzig-2002", "bixby-2012"]);
  assert.match(plain, /^Bland\[1\], Dantzig\[2, 3\], Bland again\[1\]\.\n\n## References\n\n1\. Robert G\. Bland \(1977\)\./);
  assert.equal(
    site,
    'Bland<Cite number="1" id="cite-1" />, Dantzig<Cite number="2" id="cite-2" /><Cite number="3" id="cite-3" />, ' +
      'Bland again<Cite number="1" id="cite-1-2" />.\n\n## References\n\n' +
      '<References sources={[["bland-1977",2],["dantzig-2002",1],["bixby-2012",1]]} />\n'
  );
});

test("a chapter without sources stays as it is", () => {
  assert.deepEqual(citeSources("Nothing to cite.", fail), { site: "Nothing to cite.", plain: "Nothing to cite.", sources: [] });
});

test("a mistake is reported where it is", () => {
  const problems: [number, string][] = [];
  citeSources(`One ${cite("nobody-1900")} two <Cite sources="bland-1977" />`, (...problem) => problems.push(problem));
  assert.deepEqual(
    problems.map(([offset, message]) => [offset, /nobody-1900|should look like/.exec(message)?.[0]]),
    [[4, "nobody-1900"], [38, "should look like"]]
  );
});
