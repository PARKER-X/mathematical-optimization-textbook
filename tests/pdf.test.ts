import assert from "node:assert/strict";
import { test } from "node:test";
import zlib from "node:zlib";
import { joinPdfs, pdfString, readPdf } from "../scripts/pdf/join.mjs";

/** A file laid out as Chrome does. A string is an object, a pair is an object with a stream. */
function pdf(objects: (string | [string, string])[]) {
  let file = "%PDF-1.4\n%\xd3\xeb\xe9\xe1\n";
  const places = objects.map((object, i) => {
    const place = file.length;
    const body = typeof object === "string" ? object : `<<${object[0]}\n/Length ${object[1].length}>> stream\n${object[1]}\nendstream`;
    file += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return `${String(place).padStart(10, "0")} 00000 n \n`;
  });
  const table = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${places.join("")}trailer\n<</Size ${objects.length + 1}\n/Root 1 0 R>>\nstartxref\n${table}\n%%EOF\n`;
  return Buffer.from(file, "latin1");
}

/** A chapter of one page with a letter shape, a link and a place that others can link to. */
const chapter = (place: string, link: string) =>
  pdf([
    "<</Type /Catalog\n/Pages 2 0 R\n/Dests 3 0 R\n/StructTreeRoot 8 0 R>>",
    "<</Type /Pages\n/Count 1\n/Kids [4 0 R]>>",
    `<</${place} [4 0 R /XYZ 10 700 0]>>`,
    "<</Type /Page\n/Resources <</Font <</F5 5 0 R>>>>\n/Contents 6 0 R\n/Annots [7 0 R]\n/StructParents 0\n/Parent 2 0 R>>",
    ["/Type /Font", "a letter shape with endobj inside"],
    ["/Kind /Page", `the page of ${place}`],
    `<</Type /Annot\n/Subtype /Link\n${link}\n/StructParent 1>>`,
    "<</Type /StructTreeRoot\n/K 9 0 R\n/ParentTree 12 0 R>>",
    "<</Type /StructElem\n/S /P\n/P 8 0 R\n/K [10 0 R 11 0 R]>>",
    "<</Type /StructElem\n/S /NonStruct\n/P 9 0 R\n/Pg 4 0 R\n/K 0>>",
    "<</Type /StructElem\n/S /Link\n/P 9 0 R\n/Pg 4 0 R\n/K [1 <</Type /OBJR\n/Obj 7 0 R\n/Pg 4 0 R>>]>>",
    "<</Type /ParentTree\n/Nums [0 13 0 R 1 11 0 R]>>",
    "[10 0 R 11 0 R]",
  ]);

const web = (address: string) => `/A <</Type /Action\n/S /URI\n/URI (${address})>>`;

/** The objects of the joined file, by number. */
function open(file: Buffer) {
  const all = file.toString("latin1");
  const objects = new Map<number, string>();
  const streams: string[] = [];
  for (const { 1: number, 2: text, 0: head, index } of all.matchAll(/(\d+) 0 obj\n(<<(?:[^>]|>(?!> stream))*>>) stream\n/g)) {
    const from = index + head.length;
    const stream = file.subarray(from, from + Number(/\/Length (\d+)/.exec(text)?.[1]));
    objects.set(Number(number), text);
    if (!text.includes("/ObjStm")) {
      streams.push(stream.toString("latin1"));
      continue;
    }
    const group = zlib.inflateSync(stream).toString("latin1");
    const first = Number(/\/First (\d+)/.exec(text)?.[1]);
    const header = group.slice(0, first).trim().split(" ").map(Number);
    for (let i = 0; i < header.length; i += 2) {
      objects.set(header[i], group.slice(first + header[i + 1], header[i + 3] === undefined ? undefined : first + header[i + 3] - 1));
    }
  }
  const catalog = objects.get(1) ?? "";
  const kind = (type: string) => [...objects].filter(([, text]) => new RegExp(`^<</Type /${type}\\b`).test(text));
  return { objects, streams, catalog, kind };
}

const join = (links: [string, string, string]) =>
  joinPdfs({
    title: "Book – ő",
    parts: [
      { name: "front", file: chapter("cover", links[0]), numbering: "roman" },
      { name: "one", file: chapter("rule", links[1]) },
      { name: "two", file: chapter("rule", links[2]) },
    ],
    bookmarks: [{ title: "One", target: "one", children: [{ title: "Rule ≤", target: "one#rule" }] }, { title: "Two", target: "two" }],
    resolveLink: (address) => (address.startsWith("http://site") ? (/chapters\/(.+)/.exec(address)?.[1] ?? null) : undefined),
  });

test("chapters become one file whose links work", () => {
  const { objects, catalog, kind } = open(join([web("http://site/chapters/two"), web("http://site/chapters/two#rule"), "/Dest /rule"]));
  const pages = kind("Page").map(([number]) => number).sort((a, b) => a - b);
  assert.equal(pages.length, 3);
  const links = kind("Annot").map(([, text]) => /\/Dest (\[[^\]]*\])/.exec(text)?.[1]);
  assert.deepEqual(links, [`[${pages[2]} 0 R /XYZ null null 0]`, `[${pages[2]} 0 R /XYZ 10 700 0]`, `[${pages[2]} 0 R /XYZ 10 700 0]`]);
  assert.match(catalog, /\/PageLabels <<\/Nums \[0 <<\/S \/r>> 1 <<\/S \/D>>\]>>/);
  const rule = [...objects.values()].find((text) => text.includes(pdfString("Rule ≤")));
  assert.match(rule ?? "", new RegExp(`/Dest \\[${pages[1]} 0 R /XYZ 10 700 0\\]`));
});

test("what the chapters have in common is stored once", () => {
  const { streams } = open(join(["/Dest /cover", "/Dest /rule", "/Dest /rule"]));
  assert.equal(streams.filter((stream) => stream === "a letter shape with endobj inside").length, 1);
  assert.equal(streams.filter((stream) => stream.startsWith("the page of")).length, 2);
});

test("links to the web stay, and links to other pages of the site go", () => {
  const { kind } = open(join([web("https://doi.org/10.1000/12 0 R"), web("http://site/"), "/Dest /rule"]));
  const [outside, start] = kind("Annot").map(([, text]) => text);
  assert.ok(outside.includes("/URI (https://doi.org/10.1000/12 0 R)"));
  assert.doesNotMatch(start, /\/A |\/Dest/);
});

test("the tags of a screen reader still belong to their text", () => {
  const { objects, kind, catalog } = open(join(["/Dest /cover", "/Dest /rule", "/Dest /rule"]));
  const root = objects.get(Number(/\/StructTreeRoot (\d+)/.exec(catalog)?.[1])) ?? "";
  const parents = [...(/\/Nums \[([^\]]*)\]/.exec(root)?.[1] ?? "").matchAll(/(\d+) (\d+) 0 R/g)].map((match) => Number(match[2]));
  assert.equal(parents.length, 6);
  for (const [page, text] of kind("Page")) {
    const [paragraph, link] = [...(objects.get(parents[Number(/\/StructParents (\d+)/.exec(text)?.[1])]) ?? "").matchAll(/(\d+) 0 R/g)].map((match) => objects.get(Number(match[1])));
    // The meaningless wrapper is gone and its text is part of the paragraph
    assert.match(paragraph ?? "", new RegExp(`/S /P[^]*/K \\[<</Type /MCR /Pg ${page} 0 R /MCID 0>> \\d+ 0 R\\]`));
    assert.match(link ?? "", /\/S \/Link/);
  }
  assert.equal(kind("StructElem").filter(([, text]) => text.includes("NonStruct")).length, 0);
});

test("a link to nowhere and a file of another kind are refused", () => {
  assert.throws(() => join([web("http://site/chapters/three"), "/Dest /rule", "/Dest /rule"]), /A link leads to three, which is not in the book/);
  assert.throws(() => join([web("http://site/chapters/one#gone"), "/Dest /rule", "/Dest /rule"]), /one#gone/);
  assert.throws(() => readPdf(Buffer.from("%PDF-1.7\nstartxref\n9\n%%EOF")), /no plain table of objects/);
});
