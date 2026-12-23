import { createHash } from "crypto";
import zlib from "zlib";

/**
 * Joins PDFs that Chrome printed into one. A letter shape or font that several of them contain is stored once,
 * which keeps a book of many chapters small. Links between the parts become links inside the result.
 *
 * It reads only what Chrome writes: a file of version 1.4 with a plain table of its objects.
 */

/** @typedef {{ text: string, stream?: Buffer }} PdfObject */
/** @typedef {{ title: string, target?: string, children?: Bookmark[] }} Bookmark */

/** A string, or a reference such as 12 0 R. Matching both keeps "12 0 R" inside a string as it is. */
const STRING_OR_REFERENCE = /\((?:\\[^]|[^\\()])*\)|\b(\d+) 0 R\b/g;

/**
 * @param {string} text
 * @param {(number: number) => string} replace what to write for a reference
 * @param {(string: string) => string} [replaceString]
 */
const rewrite = (text, replace, replaceString = (string) => string) =>
  text.replace(STRING_OR_REFERENCE, (match, number) => (number ? replace(Number(number)) : replaceString(match)));

/** What an element of the structure holds, and the parts of that: numbers of marked content, references, dictionaries */
const CONTENT = /\/K (?:\[((?:[^[\]]|\[[^\]]*\])*)\]|(\d+(?: 0 R)?))/;
const PARTS = /<<(?:[^<>]|<<[^<>]*>>)*>>|\d+ 0 R|\d+/g;

/** @param {string} text the value of an entry that is a reference */
const reference = (text, /** @type {string} */ name) => Number(new RegExp(`/${name} (\\d+) 0 R`).exec(text)?.[1]);

/** A name as it was before Chrome wrote its special characters as codes */
const decodeName = (/** @type {string} */ name) => name.replace(/#([0-9A-Fa-f]{2})/g, (_, code) => String.fromCharCode(parseInt(code, 16)));

/** Text for bookmarks and the title, which can hold any character. */
export function pdfString(/** @type {string} */ text) {
  return `<${Buffer.from(`\ufeff${text}`, "utf16le").swap16().toString("hex")}>`;
}

/** @param {Buffer} file */
export function readPdf(file) {
  const all = file.toString("latin1");
  const table = Number(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(all)?.[1]);
  const start = /^xref\n0 (\d+)\n/.exec(all.slice(table, table + 40));
  if (!start) throw new Error("This PDF has no plain table of objects. Has Chrome changed how it writes PDFs?");

  const places = Array.from({ length: Number(start[1]) }, (_, number) => {
    const entry = table + start[0].length + number * 20;
    return { number, offset: Number(all.slice(entry, entry + 10)), used: all[entry + 17] === "n" };
  })
    .filter(({ used }) => used)
    .sort((a, b) => a.offset - b.offset);

  /** @type {Map<number, PdfObject>} */
  const objects = new Map();
  places.forEach(({ number, offset }, i) => {
    const from = all.indexOf(" obj\n", offset) + 5;
    const to = all.lastIndexOf("endobj", places[i + 1]?.offset ?? table);
    const body = all.slice(from, to);
    const stream = body.endsWith("endstream\n") ? /\s?stream\r?\n/.exec(body) : null;
    if (!stream) {
      objects.set(number, { text: body.trim() });
      return;
    }
    const text = body.slice(0, stream.index);
    const first = from + stream.index + stream[0].length;
    objects.set(number, { text, stream: file.subarray(first, first + Number(/\/Length (\d+)/.exec(text)?.[1])) });
  });

  const get = (/** @type {number} */ number) => {
    const object = objects.get(number);
    if (!object) throw new Error(`Object ${number} is missing from the PDF`);
    return object;
  };
  const catalog = get(reference(all.slice(table), "Root")).text;

  /** @returns {number[]} */
  const pagesBelow = (/** @type {number} */ number) => {
    const kids = /\/Kids \[([^\]]*)\]/.exec(get(number).text);
    return kids ? Array.from(kids[1].matchAll(/(\d+) 0 R/g), (kid) => pagesBelow(Number(kid[1]))).flat() : [number];
  };

  /** Where each named place is: the page and the position on it. @type {Map<string, { page: number, view: string }>} */
  const names = new Map();
  const list = reference(catalog, "Dests");
  for (const [, name, page, view] of list ? get(list).text.matchAll(/\/([^\s[\]<>()/]+) \[(\d+) 0 R ([^\]]*)\]/g) : []) {
    names.set(decodeName(name), { page: Number(page), view });
  }

  return { get, pages: pagesBelow(reference(catalog, "Pages")), names, structure: reference(catalog, "StructTreeRoot") };
}

/**
 * @param {{
 *   title: string,
 *   language?: string,
 *   parts: { name: string, file: Buffer, numbering?: "roman" }[],
 *   bookmarks: Bookmark[],
 *   resolveLink: (address: string) => string | null | undefined,
 * }} book Places are written part#name, or part for its first page. `resolveLink` says which place a web address
 *   stands for, null to drop the link, or undefined to keep it.
 */
export function joinPdfs({ title, language = "en", parts, bookmarks, resolveLink }) {
  /** @type {PdfObject[]} */
  const written = [];
  const reserve = () => written.push({ text: "" });
  const add = (/** @type {string} */ text, /** @type {Buffer | undefined} */ stream = undefined) => written.push({ text, stream });
  const put = (/** @type {number} */ number, /** @type {string} */ text) => (written[number - 1].text = text);

  const catalog = reserve();
  const pageTree = reserve();
  const structureTree = reserve();
  const document = reserve();

  const files = parts.map((part) => ({ ...part, ...readPdf(part.file) }));
  /** The new number of each page. @type {Map<string, number>} */
  const pageNumbers = new Map();
  for (const { name, pages } of files) for (const page of pages) pageNumbers.set(`${name} ${page}`, reserve());

  const byName = new Map(files.map((file) => [file.name, file]));
  const destination = (/** @type {string} */ place) => {
    const [part, name] = place.split("#");
    const file = byName.get(part);
    const target = name === undefined ? file && { page: file.pages[0], view: "/XYZ null null 0" } : file?.names.get(name);
    if (!target) throw new Error(`A link leads to ${place}, which is not in the book`);
    return `[${pageNumbers.get(`${part} ${target.page}`)} 0 R ${target.view}]`;
  };

  /** Objects that hold the same, by their content. @type {Map<string, number>} */
  const shared = new Map();
  /** @type {string[]} */
  const structure = [];
  /** @type {string[]} */
  const structureOfPages = [];
  /** @type {string[]} */
  const structureNames = [];
  const branches = files.map(({ name, get, pages, structure: root }, part) => {
    const branch = reserve();
    const firstStructure = structureOfPages.length;
    /** @type {Map<number, number>} */
    const copies = new Map();

    /** Names of table cells are unique only within their own part */
    const renameNode = (/** @type {string} */ string) => string.replace(/^\(node/, `(${String(part).padStart(4, "0")}node`);

    const copy = (/** @type {number} */ number) => {
      const done = pageNumbers.get(`${name} ${number}`) ?? copies.get(number);
      if (done) return done;
      const { text, stream } = get(number);
      const kind = /^<<\/Type \/(\w+)/.exec(text)?.[1];

      // These point back at what they belong to, so each needs its number before its content
      if (kind === "StructElem" || kind === "Annot") {
        const place = reserve();
        copies.set(number, place);
        put(place, copyText(kind === "Annot" ? text : withoutWrappers(text, place)));
        const id = /\/ID (\([^)]*\))/.exec(written[place - 1].text);
        if (id) structureNames.push(`${id[1]} ${place} 0 R`);
        return place;
      }
      const copied = copyText(text);
      const key = createHash("sha1").update(copied).update("\0").update(stream ?? "").digest("base64");
      const place = shared.get(key) ?? add(copied, stream);
      shared.set(key, place);
      copies.set(number, place);
      return place;
    };

    /**
     * An element of the structure with the contents of its <span>s as its own. They mean nothing to a reader, and
     * a typeset formula has dozens.
     */
    const withoutWrappers = (/** @type {string} */ element, /** @type {number} */ place) => {
      const page = reference(element, "Pg");
      /** @returns {string[]} */
      const contentOf = (/** @type {string} */ text, /** @type {number} */ ownPage) => {
        const [, several, one] = CONTENT.exec(text) ?? [];
        return Array.from((several ?? one ?? "").matchAll(PARTS), ([part]) => {
          if (/^\d+$/.test(part)) return ownPage === page ? part : `<</Type /MCR /Pg ${ownPage} 0 R /MCID ${part}>>`;
          const number = Number(/^(\d+) 0 R$/.exec(part)?.[1]);
          const inner = number ? get(number).text : "";
          if (!/^<<\/Type \/StructElem\s\/S \/NonStruct\s/.test(inner)) return part;
          copies.set(number, place);
          return contentOf(inner, reference(inner, "Pg"));
        }).flat();
      };
      return element.replace(CONTENT, () => `/K [${contentOf(element, page).join(" ")}]`);
    };

    const copyText = (/** @type {string} */ text) =>
      rewrite(text, (number) => (number === root ? `${document} 0 R` : `${copy(number)} 0 R`), renameNode)
        .replace(/\/StructParent(s?) (\d+)/g, (_, plural, place) => `/StructParent${plural} ${firstStructure + Number(place)}`)
        .replace(/\/Dest \/([^\s/<>[\]()]+)/g, (_, target) => `/Dest ${destination(`${name}#${decodeName(target)}`)}`)
        .replace(/\/A <<(?:\/Type \/Action\s)?\/S \/URI\s\/URI \(((?:\\[^]|[^\\()])*)\)>>/g, (action, address) => {
          const place = resolveLink(address.replace(/\\([()\\])/g, "$1"));
          return place === undefined ? action : place === null ? "" : `/Dest ${destination(place)}`;
        });

    for (const page of pages) {
      put(/** @type {number} */ (pageNumbers.get(`${name} ${page}`)), copyText(get(page).text.replace(/\/Parent \d+ 0 R/, "/Parent")).replace("/Parent", `/Parent ${branch} 0 R`));
    }
    put(branch, `<</Type /Pages /Parent ${pageTree} 0 R /Count ${pages.length} /Kids [${pages.map((page) => `${pageNumbers.get(`${name} ${page}`)} 0 R`).join(" ")}]>>`);

    if (root) {
      const { text } = get(root);
      structure.push(`${copy(reference(text, "K"))} 0 R`);
      for (const [, place, element] of get(reference(text, "ParentTree")).text.matchAll(/(\d+) (\d+) 0 R/g)) {
        structureOfPages[firstStructure + Number(place)] = `${copy(Number(element))} 0 R`;
      }
    }
    return { branch, count: pages.length };
  });

  const outline = reserve();
  /** @returns {{ first: number, last: number, count: number }} */
  const addBookmarks = (/** @type {Bookmark[]} */ list, /** @type {number} */ parent) => {
    const numbers = list.map(reserve);
    list.forEach(({ title: label, target, children = [] }, i) => {
      const below = children.length > 0 && addBookmarks(children, numbers[i]);
      put(
        numbers[i],
        `<</Title ${pdfString(label)} /Parent ${parent} 0 R${target ? ` /Dest ${destination(target)}` : ""}` +
          `${i > 0 ? ` /Prev ${numbers[i - 1]} 0 R` : ""}${i < list.length - 1 ? ` /Next ${numbers[i + 1]} 0 R` : ""}` +
          // A negative count keeps the entries below closed
          `${below ? ` /First ${below.first} 0 R /Last ${below.last} 0 R /Count ${-children.length}` : ""}>>`
      );
    });
    return { first: numbers[0], last: numbers[numbers.length - 1], count: list.length };
  };
  const { first, last, count } = addBookmarks(bookmarks, outline);
  put(outline, `<</Type /Outlines /First ${first} 0 R /Last ${last} 0 R /Count ${count}>>`);

  // Viewers show the numbers that are printed on the pages
  const labels = files.flatMap(({ numbering }, i) => {
    const page = files.slice(0, i).reduce((sum, file) => sum + file.pages.length, 0);
    if (numbering === "roman") return [`${page} <</S /r>>`];
    return i === 0 || files[i - 1].numbering ? [`${page} <</S /D>>`] : [];
  });
  structureNames.sort();
  // The role map gives readers of older versions of PDF a kind they know
  put(pageTree, `<</Type /Pages /Count ${branches.reduce((sum, { count: pages }) => sum + pages, 0)} /Kids [${branches.map(({ branch }) => `${branch} 0 R`).join(" ")}]>>`);
  put(document, `<</Type /StructElem /S /Document /P ${structureTree} 0 R /K [${structure.join(" ")}]>>`);
  put(
    structureTree,
    `<</Type /StructTreeRoot /K ${document} 0 R /RoleMap <</Strong /Span /Em /Span>> /ParentTreeNextKey ${structureOfPages.length} ` +
      `/ParentTree <</Nums [${structureOfPages.map((element, i) => `${i} ${element}`).join(" ")}]>> /IDTree <</Names [${structureNames.join(" ")}]>>>>`
  );
  put(
    catalog,
    `<</Type /Catalog /Pages ${pageTree} 0 R /Outlines ${outline} 0 R /PageMode /UseOutlines /PageLabels <</Nums [${labels.join(" ")}]>> ` +
      `/Lang (${language}) /MarkInfo <</Marked true>> /StructTreeRoot ${structureTree} 0 R /ViewerPreferences <</DisplayDocTitle true>>>>`
  );
  const info = add(`<</Title ${pdfString(title)} /CreationDate (D:${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}Z)>>`);

  return writePdf(written, catalog, info);
}

/**
 * Writes objects 1, 2, 3… in the compact form of PDF 1.5, where those without a stream are compressed in groups.
 *
 * @param {PdfObject[]} objects
 * @param {number} root
 * @param {number} info
 */
function writePdf(objects, root, info) {
  const pieces = [Buffer.from("%PDF-1.5\n%\xe2\xe3\xcf\xd3\n", "latin1")];
  let length = pieces[0].length;
  /** Kind, place and position of every object. @type {[number, number, number][]} */
  const table = [[0, 0, 65535]];

  const writeStream = (/** @type {number} */ number, /** @type {string} */ text, /** @type {Buffer} */ stream) => {
    table[number] = [1, length, 0];
    const piece = Buffer.concat([Buffer.from(`${number} 0 obj\n${text} stream\n`, "latin1"), stream, Buffer.from("\nendstream\nendobj\n")]);
    pieces.push(piece);
    length += piece.length;
  };

  /** @type {number[]} */
  const plain = [];
  objects.forEach(({ text, stream }, i) => (stream ? writeStream(i + 1, text, stream) : plain.push(i + 1)));

  let next = objects.length + 1;
  for (let i = 0; i < plain.length; i += 200) {
    const group = plain.slice(i, i + 200);
    const number = next++;
    let position = 0;
    const header = group.map((object, k) => {
      table[object] = [2, number, k];
      const entry = `${object} ${position}`;
      position += objects[object - 1].text.length + 1;
      return entry;
    });
    const start = `${header.join(" ")}\n`;
    const packed = zlib.deflateSync(Buffer.from(start + group.map((object) => objects[object - 1].text).join("\n"), "latin1"), { level: 9 });
    writeStream(number, `<</Type /ObjStm /N ${group.length} /First ${start.length} /Filter /FlateDecode /Length ${packed.length}>>`, packed);
  }

  const tablePlace = length;
  table[next] = [1, tablePlace, 0];
  const rows = Buffer.alloc(table.length * 7);
  table.forEach(([kind, place, position], i) => {
    rows.writeUInt8(kind, i * 7);
    rows.writeUInt32BE(place, i * 7 + 1);
    rows.writeUInt16BE(position, i * 7 + 5);
  });
  const packed = zlib.deflateSync(rows, { level: 9 });
  writeStream(next, `<</Type /XRef /Size ${table.length} /W [1 4 2] /Root ${root} 0 R /Info ${info} 0 R /Filter /FlateDecode /Length ${packed.length}>>`, packed);
  pieces.push(Buffer.from(`startxref\n${tablePlace}\n%%EOF\n`));
  return Buffer.concat(pieces);
}
