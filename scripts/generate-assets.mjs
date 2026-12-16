import fs from "fs";
import path from "path";
import matter from "gray-matter";
import PDFDocument from "pdfkit";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const PUBLIC_DIR = path.join(ROOT, "public");

if (!fs.existsSync(PUBLIC_DIR)) {
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
}

function collectChapters() {
  const chapters = [];
  if (!fs.existsSync(CONTENT_DIR)) return chapters;

  const entries = fs.readdirSync(CONTENT_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(CONTENT_DIR, entry.name);
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".mdx") || f.endsWith(".md"));

    for (const file of files) {
      const raw = fs.readFileSync(path.join(dir, file), "utf-8");
      const { data, content } = matter(raw);
      chapters.push({
        title: String(data.title ?? "Untitled"),
        slug: String(data.slug ?? file.replace(/\.mdx?$/, "")),
        part: String(data.part ?? entry.name),
        partTitle: String(data.partTitle ?? "Part"),
        partNumber: Number(data.partNumber ?? 1),
        chapterNumber: Number(data.chapterNumber ?? 1),
        description: String(data.description ?? ""),
        learningObjectives: Array.isArray(data.learningObjectives)
          ? data.learningObjectives.map(String)
          : [],
        readingTime: String(data.readingTime ?? "20 min"),
        content,
      });
    }
  }

  return chapters.sort((a, b) => a.chapterNumber - b.chapterNumber);
}

function stripTex(tex) {
  return tex
    .replace(/\\mathbb\{([A-Z])\}/g, "$1")
    .replace(/\\mathcal\{([A-Z])\}/g, "$1")
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\\operatorname\{([^}]*)\}/g, "$1")
    .replace(/\\(?:hat|bar|tilde|vec|mathbf|boldsymbol|breve)\{([^}]*)\}/g, "$1")
    .replace(/\\begin\{bmatrix\}([\s\S]*?)\\end\{bmatrix\}/g, (_, inner) =>
      "[" + inner.replace(/\\\\/g, "; ").replace(/&/g, ", ").trim() + "]"
    )
    .replace(/\\begin\{(?:aligned|cases)\}([\s\S]*?)\\end\{(?:aligned|cases)\}/g, (_, inner) =>
      inner.replace(/\\\\/g, " ; ").replace(/&/g, " ").trim()
    )
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)")
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^}]*)\}/g, "sqrt($1)")
    .replace(/\\times\b/g, " x ")
    .replace(/\\cdot\b/g, " * ")
    .replace(/\\leq?\b/g, " <= ")
    .replace(/\\geq?\b/g, " >= ")
    .replace(/\\neq\b/g, " != ")
    .replace(/\\approx\b/g, " ~= ")
    .replace(/\\implies\b/g, " => ")
    .replace(/\\iff\b/g, " <=> ")
    .replace(/\\to\b|\\rightarrow\b/g, " -> ")
    .replace(/\\forall\b/g, "for all ")
    .replace(/\\exists\b/g, "exists ")
    .replace(/\\in\b/g, " in ")
    .replace(/\\notin\b/g, " not in ")
    .replace(/\\setminus\b/g, "\\")
    .replace(/\\succ\s*0\b/g, "> 0 (PD)")
    .replace(/\\succeq\s*0\b/g, ">= 0 (PSD)")
    .replace(/\\succ\b/g, "> (PD)")
    .replace(/\\succeq\b/g, ">= (PSD)")
    .replace(/\\nabla\b/g, "grad ")
    .replace(/\\partial\b/g, "d")
    .replace(/\\sum\b/g, "sum")
    .replace(/\\prod\b/g, "prod")
    .replace(/\\infty\b/g, "inf")
    .replace(/\\alpha\b/g, "alpha")
    .replace(/\\beta\b/g, "beta")
    .replace(/\\gamma\b/g, "gamma")
    .replace(/\\delta\b/g, "delta")
    .replace(/\\epsilon\b|\\varepsilon\b/g, "eps")
    .replace(/\\eta\b/g, "eta")
    .replace(/\\theta\b/g, "theta")
    .replace(/\\lambda\b/g, "lambda")
    .replace(/\\mu\b/g, "mu")
    .replace(/\\pi\b/g, "pi")
    .replace(/\\rho\b/g, "rho")
    .replace(/\\sigma\b/g, "sigma")
    .replace(/\\Sigma\b/g, "Sigma")
    .replace(/\\Delta\b/g, "Delta")
    .replace(/\\omega\b/g, "omega")
    .replace(/\\Omega\b/g, "Omega")
    .replace(/\\Psi\b/g, "Psi")
    .replace(/\\ell\b/g, "l")
    .replace(/\\lfloor\s*([^\\]*?)\s*\\rfloor/g, "floor($1)")
    .replace(/\\lceil\s*([^\\]*?)\s*\\rceil/g, "ceil($1)")
    .replace(/\\\|/g, "||")
    .replace(/\\%/g, "%")
    .replace(/\\\{/g, "SETLBRACE")
    .replace(/\\\}/g, "SETRBRACE")
    .replace(/\\(?:left|right|big|Big|bigl|bigr|Bigl|Bigr|quad|qquad|;|,|!|:)\b/g, " ")
    .replace(/\\[,;!:]|\\ /g, " ")
    .replace(/\\([a-zA-Z]+)/g, "$1")
    .replace(/[{}]/g, "")
    .replace(/SETLBRACE/g, "{")
    .replace(/SETRBRACE/g, "}")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanProseLine(text) {
  const mathTokens = [];
  let out = text
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => {
      mathTokens.push(stripTex(m));
      return `@@MATH${mathTokens.length - 1}@@`;
    })
    .replace(/\$([^$\n]+)\$/g, (_, m) => {
      mathTokens.push(stripTex(m));
      return `@@MATH${mathTokens.length - 1}@@`;
    })
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
  out = out.replace(/@@MATH(\d+)@@/g, (_, idx) => mathTokens[Number(idx)] ?? "");
  return out;
}

function cleanMdxForText(mdx) {
  return mdx
    .replace(/<EquationBlock[\s\S]*?tex="([^"]+)"[\s\S]*?\/>/g, (_, t) => ` ${stripTex(t)} `)
    .replace(/<(?:PythonCode|AnnotatedCodeExplorer)[\s\S]*?filename="([^"]+)"[\s\S]*?code=\{`([\s\S]*?)`\}[\s\S]*?\/>/g, " $1 $2 ")
    .replace(/<StepDerivation[\s\S]*?title="([^"]+)"[\s\S]*?steps=\{(\[[\s\S]*?\])\}[\s\S]*?\/>/g, " $1 $2 ")
    .replace(/<QuickCheck[\s\S]*?question="([^"]+)"[\s\S]*?explanation="([^"]*)"[\s\S]*?\/>/g, " $1 $2 ")
    .replace(/<NumericCheck[\s\S]*?prompt="([^"]+)"[\s\S]*?explanation="([^"]*)"[\s\S]*?\/>/g, " $1 $2 ")
    .replace(/<MermaidDiagram[\s\S]*?caption="([^"]+)"[\s\S]*?\/>/g, " $1 ")
    .replace(/<[^>]+>/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/gm, " ")
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => ` ${stripTex(m)} `)
    .replace(/\$([^$\n]+)\$/g, (_, m) => ` ${stripTex(m)} `)
    .replace(/[#*`>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractAttr(tagText, attrName) {
  const m = new RegExp(`${attrName}="([^"]*)"`, "s").exec(tagText);
  return m ? m[1] : "";
}

function formatMdxToPdfBlocks(mdx) {
  let s = mdx.replace(/\r\n/g, "\n");

  // 1. Multi-line EquationBlock
  s = s.replace(/<EquationBlock\b[\s\S]*?\/>/g, (tag) => {
    const tex = stripTex(extractAttr(tag, "tex"));
    const num = extractAttr(tag, "number");
    const cap = extractAttr(tag, "caption");
    const label = num ? `Eq. (${num}): ` : "Equation: ";
    return `\n\n:::EQ:::${label}${tex}${cap ? `  [${cap}]` : ""}\n\n`;
  });

  // 2. PythonCode / AnnotatedCodeExplorer
  s = s.replace(/<(?:PythonCode|AnnotatedCodeExplorer)\b[\s\S]*?\/>/g, (tag) => {
    const fn = extractAttr(tag, "filename") || "snippet.py";
    const codeMatch = /code=\{`([\s\S]*?)`\}/.exec(tag);
    const codeText = codeMatch ? codeMatch[1].trim() : "";
    return `\n\n:::SUB:::[Code: ${fn}]\n\`\`\`\n${codeText}\n\`\`\`\n\n`;
  });

  // 3. StepDerivation
  s = s.replace(/<StepDerivation\b[\s\S]*?\/>/g, (tag) => {
    const title = extractAttr(tag, "title") || "Step-by-Step Derivation";
    const steps = [...tag.matchAll(/title:\s*"([^"]*)"[\s\S]*?body:\s*"([^"]*)"(?:[\s\S]*?formula:\s*"([^"]*)")?/g)];
    const lines = [`\n\n:::CALLOUT:::${title.toUpperCase()}`];
    steps.forEach((st, i) => {
      lines.push(`${i + 1}. ${st[1]}: ${stripTex(st[2])}${st[3] ? `  [${stripTex(st[3])}]` : ""}`);
    });
    return lines.join("\n") + "\n\n";
  });

  // 4. QuickCheck & NumericCheck
  s = s.replace(/<QuickCheck\b[\s\S]*?\/>/g, (tag) => {
    const q = extractAttr(tag, "question");
    const optsBlock = /options=\{\[([\s\S]*?)\]\}/.exec(tag);
    const opts = optsBlock
      ? [...optsBlock[1].matchAll(/"([^"]*)"/g)].map((m, idx) => `  (${String.fromCharCode(65 + idx)}) ${m[1]}`)
      : [];
    const exp = extractAttr(tag, "explanation");
    return (
      `\n\n:::CALLOUT:::CONCEPT CHECK: ${cleanProseLine(q)}\n` +
      (opts.length ? opts.map(cleanProseLine).join("\n") + "\n" : "") +
      (exp ? `Explanation: ${cleanProseLine(exp)}\n\n` : "\n")
    );
  });
  s = s.replace(/<NumericCheck\b[\s\S]*?\/>/g, (tag) => {
    const p = extractAttr(tag, "prompt");
    const ansMatch = /answer=\{([^}]+)\}/.exec(tag);
    const unit = extractAttr(tag, "unit");
    const exp = extractAttr(tag, "explanation");
    const ans = ansMatch ? `${ansMatch[1]}${unit ? " " + unit : ""}` : "";
    return `\n\n:::CALLOUT:::COMPUTE & VERIFY: ${cleanProseLine(p)}\nAnswer: ${ans}${exp ? ` — ${cleanProseLine(exp)}` : ""}\n\n`;
  });

  // 4b. Multi-line $$ ... $$ display math blocks
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => `\n\n:::EQ:::${stripTex(m)}\n\n`);

  // 5. MermaidDiagram & Interactive visualizers
  s = s.replace(/<MermaidDiagram\b[\s\S]*?\/>/g, (tag) => {
    const cap = extractAttr(tag, "caption") || "Architecture / Search Tree Diagram";
    return `\n\n:::NOTE:::[Diagram: ${stripTex(cap)}]\n\n`;
  });
  s = s.replace(/<(?:LPFeasibleRegionViz|GradientDescentViz|ConvexVsNonconvexViz|LPRelaxationBranchBoundViz|SimplexVertexViz|KKTViz|ConstraintBuilderLab|BigMRelaxationGapViz|SensitivityRangeViz|NewtonVsGradient2D|NetworkMinCostFlowViz|CaseStudySandbox|ProjectExplorer|SolverGraphSection|FastApiConsoleSection|DataFlowMatrixSection|TwelveLessonCourse|LiveLabSimulator)\b[\s\S]*?\/>/g, (tag) => {
    const nameMatch = /^<([A-Za-z0-9]+)/.exec(tag);
    return `\n\n:::NOTE:::[Interactive Web Component: ${nameMatch ? nameMatch[1] : "Simulator"} — available in online textbook]\n\n`;
  });

  // 6. Academic container opening/closing tags
  s = s
    .replace(/<WorkedExample\b([^>]*)>/g, (_, attrs) => {
      const num = extractAttr(attrs, "number");
      const title = extractAttr(attrs, "title");
      return `\n\n:::CALLOUT:::WORKED EXAMPLE ${num}${title ? ` — ${title}` : ""}\n`;
    })
    .replace(/<Definition\b([^>]*)>/g, (_, attrs) => {
      const title = extractAttr(attrs, "title");
      return `\n\n:::CALLOUT:::DEFINITION${title ? ` — ${title}` : ""}\n`;
    })
    .replace(/<Theorem\b([^>]*)>/g, (_, attrs) => {
      const title = extractAttr(attrs, "title");
      return `\n\n:::CALLOUT:::THEOREM${title ? ` — ${title}` : ""}\n`;
    })
    .replace(/<Proof\b[^>]*>/g, "\n\n:::SUB:::PROOF:\n")
    .replace(/<ImportantNote\b([^>]*)>/g, (_, attrs) => {
      const title = extractAttr(attrs, "title");
      return `\n\n:::CALLOUT:::IMPORTANT NOTE${title ? ` — ${title}` : ""}\n`;
    })
    .replace(/<CommonMistake\b([^>]*)>/g, (_, attrs) => {
      const title = extractAttr(attrs, "title");
      return `\n\n:::CALLOUT:::COMMON PITFALL${title ? ` — ${title}` : ""}\n`;
    })
    .replace(/<ChapterSummary\b[^>]*>/g, "\n\n:::CALLOUT:::KEY TAKEAWAYS\n")
    .replace(/<Exercise\b([^>]*)>/g, (_, attrs) => {
      const num = extractAttr(attrs, "number");
      const lvl = extractAttr(attrs, "level");
      const title = extractAttr(attrs, "title");
      return `\n\n:::CALLOUT:::EXERCISE ${num}${lvl ? ` [${lvl}]` : ""}${title ? ` — ${title}` : ""}\n`;
    })
    .replace(/<ExpandableSolution\b[^>]*>/g, "\n:::SUB:::STEP-BY-STEP SOLUTION:\n")
    .replace(/<\/(?:WorkedExample|Definition|Theorem|Proof|ImportantNote|CommonMistake|ChapterSummary|Exercise|ExpandableSolution|NumericalSolution)>/g, "\n")
    .replace(/<NumericalSolution\b([^>]*)>/g, (_, attrs) => {
      const title = extractAttr(attrs, "title");
      return `\n\n:::SUB:::${title || "NUMERICAL SOLUTION"}:\n`;
    });

  return s;
}

function generateSearchIndex(chapters) {
  const index = chapters.map((ch) => {
    const bodyText = cleanMdxForText(ch.content);
    return {
      slug: ch.slug,
      title: ch.title,
      partTitle: ch.partTitle,
      chapterNumber: ch.chapterNumber,
      description: ch.description,
      excerpt: bodyText.slice(0, 180) + (bodyText.length > 180 ? "..." : ""),
      bodyText,
    };
  });

  const outPath = path.join(PUBLIC_DIR, "search-index.json");
  fs.writeFileSync(outPath, JSON.stringify(index, null, 2), "utf-8");
  console.log(`Generated search index (${index.length} chapters) -> ${outPath}`);
}

function generatePdf(chapters) {
  return new Promise((resolve, reject) => {
    const outPath = path.join(PUBLIC_DIR, "mathematical-optimization-textbook.pdf");
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 64, bottom: 64, left: 60, right: 60 },
      bufferPages: true,
      info: {
        Title: "Mathematical Optimization: First Principles of LP, ILP, MILP & NLP",
        Author: "Mathematical Optimization & Operations Research Collective",
        Subject: "Interactive Textbook",
      },
    });

    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    // --- COVER PAGE ---
    doc.moveDown(5);
    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#1E3A5F")
      .text("UNIVERSITY TEXTBOOK & SAAS ENGINEERING MANUAL", { align: "center" });
    doc.moveDown(1.2);
    doc
      .font("Helvetica-Bold")
      .fontSize(30)
      .fillColor("#18181B")
      .text("Mathematical Optimization", { align: "center" });
    doc.moveDown(0.8);
    doc
      .font("Helvetica")
      .fontSize(14)
      .fillColor("#52525B")
      .text(
        "First Principles of Linear, Integer, Mixed-Integer and Nonlinear Programming\nFrom Mathematical Foundations to Real-World Optimization SaaS",
        { align: "center", lineGap: 5 }
      );
    doc.moveDown(4);
    doc
      .moveTo(160, doc.y)
      .lineTo(435, doc.y)
      .strokeColor("#E4E4E7")
      .stroke();
    doc.moveDown(2);
    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#3F3F46")
      .text("Mathematical Optimization & Operations Research Collective", {
        align: "center",
      });
    doc.moveDown(0.5);
    doc
      .fontSize(10)
      .fillColor("#71717A")
      .text(`${chapters.length} Chapters · Open Digital Edition`, {
        align: "center",
      });

    // --- TABLE OF CONTENTS ---
    doc.addPage();
    doc
      .font("Helvetica-Bold")
      .fontSize(20)
      .fillColor("#18181B")
      .text("Table of Contents");
    doc.moveDown(1);

    let lastPart = "";
    for (const ch of chapters) {
      if (ch.partTitle !== lastPart) {
        lastPart = ch.partTitle;
        doc.moveDown(0.5);
        doc
          .font("Helvetica-Bold")
          .fontSize(11)
          .fillColor("#1E3A5F")
          .text(ch.partTitle.toUpperCase());
        doc.moveDown(0.2);
      }
      doc
        .font("Helvetica")
        .fontSize(10.5)
        .fillColor("#18181B")
        .text(`Chapter ${ch.chapterNumber}: ${ch.title}`, { indent: 14 });
      doc.moveDown(0.2);
    }

    // --- CHAPTERS ---
    for (const ch of chapters) {
      doc.addPage();
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor("#1E3A5F")
        .text(`${ch.partTitle.toUpperCase()}  ·  CHAPTER ${ch.chapterNumber}`);
      doc.moveDown(0.4);
      doc
        .font("Helvetica-Bold")
        .fontSize(20)
        .fillColor("#18181B")
        .text(ch.title);
      doc.moveDown(0.5);

      if (ch.description) {
        doc
          .font("Helvetica-Oblique")
          .fontSize(11)
          .fillColor("#52525B")
          .text(ch.description, { lineGap: 3 });
        doc.moveDown(0.8);
      }

      if (ch.learningObjectives.length > 0) {
        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .fillColor("#18181B")
          .text("Learning Objectives:");
        doc.moveDown(0.2);
        for (const obj of ch.learningObjectives) {
          doc
            .font("Helvetica")
            .fontSize(9.5)
            .fillColor("#3F3F46")
            .text(`• ${obj}`, { indent: 10, lineGap: 2 });
        }
        doc.moveDown(0.8);
      }

      const formatted = formatMdxToPdfBlocks(ch.content);
      const lines = formatted.split(/\r?\n/);
      let inCode = false;
      for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          doc.moveDown(inCode ? 0.15 : 0.3);
          continue;
        }
        if (trimmed.startsWith("```")) {
          inCode = !inCode;
          doc.moveDown(0.2);
          continue;
        }
        if (!inCode && /^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/.test(trimmed)) {
          continue;
        }
        if (!inCode && trimmed.startsWith(":::EQ:::")) {
          doc.moveDown(0.3);
          doc
            .font("Courier-Bold")
            .fontSize(9.5)
            .fillColor("#1E3A5F")
            .text(trimmed.slice(8), { indent: 10, lineGap: 2 });
          doc.moveDown(0.3);
        } else if (!inCode && trimmed.startsWith(":::CALLOUT:::")) {
          doc.moveDown(0.45);
          doc
            .font("Helvetica-Bold")
            .fontSize(10.5)
            .fillColor("#0F766E")
            .text(trimmed.slice(13));
          doc.moveDown(0.15);
        } else if (!inCode && trimmed.startsWith(":::SUB:::")) {
          doc.moveDown(0.3);
          doc
            .font("Helvetica-Bold")
            .fontSize(9.5)
            .fillColor("#1E3A5F")
            .text(trimmed.slice(9));
          doc.moveDown(0.1);
        } else if (!inCode && trimmed.startsWith(":::NOTE:::")) {
          doc.moveDown(0.25);
          doc
            .font("Helvetica-Oblique")
            .fontSize(9)
            .fillColor("#52525B")
            .text(trimmed.slice(10));
          doc.moveDown(0.25);
        } else if (!inCode && trimmed.startsWith("## ")) {
          doc.moveDown(0.5);
          doc
            .font("Helvetica-Bold")
            .fontSize(13)
            .fillColor("#18181B")
            .text(cleanProseLine(trimmed.replace(/^##\s+/, "")));
          doc.moveDown(0.25);
        } else if (!inCode && trimmed.startsWith("### ")) {
          doc.moveDown(0.35);
          doc
            .font("Helvetica-Bold")
            .fontSize(11)
            .fillColor("#27272A")
            .text(cleanProseLine(trimmed.replace(/^###\s+/, "")));
          doc.moveDown(0.2);
        } else if (!inCode && trimmed.startsWith("#### ")) {
          doc.moveDown(0.25);
          doc
            .font("Helvetica-Bold")
            .fontSize(10)
            .fillColor("#3F3F46")
            .text(cleanProseLine(trimmed.replace(/^####\s+/, "")));
          doc.moveDown(0.15);
        } else if (inCode) {
          doc
            .font("Courier")
            .fontSize(8.2)
            .fillColor("#18181B")
            .text(rawLine.replace(/\t/g, "  "), { indent: 8, lineGap: 1.5 });
        } else {
          const tableClean = trimmed.startsWith("|")
            ? trimmed.replace(/^\||\|$/g, "").replace(/\s*\|\s*/g, "  |  ")
            : trimmed;
          const cleaned = cleanProseLine(tableClean);
          doc
            .font("Helvetica")
            .fontSize(9.8)
            .fillColor("#18181B")
            .text(cleaned, { lineGap: 2.5 });
        }
      }
    }

    // Add page numbers (skip cover page)
    const range = doc.bufferedPageRange();
    for (let i = 1; i < range.count; i++) {
      doc.switchToPage(i);
      doc
        .font("Helvetica")
        .fontSize(8.5)
        .fillColor("#71717A")
        .text(
          `Mathematical Optimization  —  Page ${i} of ${range.count - 1}`,
          60,
          doc.page.height - 42,
          { align: "center", width: doc.page.width - 120 }
        );
    }

    doc.end();
    stream.on("finish", () => {
      console.log(`Generated complete textbook PDF -> ${outPath}`);
      resolve();
    });
    stream.on("error", reject);
  });
}

const chapters = collectChapters();
generateSearchIndex(chapters);
await generatePdf(chapters);

