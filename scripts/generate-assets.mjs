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

function cleanMdxForText(mdx) {
  return mdx
    .replace(/<EquationBlock[\s\S]*?tex="([^"]+)"[\s\S]*?\/>/g, " ")
    .replace(/<PythonCode[\s\S]*?code=\{`([\s\S]*?)`\}[\s\S]*?\/>/g, "\n$1\n")
    .replace(/<AnnotatedCodeExplorer[\s\S]*?filename="([^"]+)"[\s\S]*?\/>/g, " $1 ")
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

function stripTex(tex) {
  return tex
    .replace(/\\mathbb\{([A-Z])\}/g, "$1")
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\\(?:hat|bar|tilde|vec|mathbf)\{([^}]*)\}/g, "$1")
    .replace(/\\times\b/g, "x")
    .replace(/\\leq?/g, "<=")
    .replace(/\\geq?/g, ">=")
    .replace(/\\neq\b/g, "!=")
    .replace(/\\in\b/g, "in")
    .replace(/\\sum\b/g, "sum")
    .replace(/\\min\b/g, "min")
    .replace(/\\max\b/g, "max")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[{}^_]/g, " ");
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

      const lines = ch.content.split(/\r?\n/);
      let inCode = false;
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) {
          doc.moveDown(0.35);
          continue;
        }
        if (line.startsWith("```")) {
          inCode = !inCode;
          continue;
        }
        if (line.startsWith("<") && !line.startsWith("<EquationBlock")) {
          continue;
        }
        if (line.startsWith("<EquationBlock")) {
          const m = /tex="([^"]+)"/.exec(line);
          if (m) {
            doc.moveDown(0.3);
            doc
              .font("Courier")
              .fontSize(9.5)
              .fillColor("#1E3A5F")
              .text(m[1], { align: "center" });
            doc.moveDown(0.3);
          }
          continue;
        }
        if (line.startsWith("## ")) {
          doc.moveDown(0.5);
          doc
            .font("Helvetica-Bold")
            .fontSize(13)
            .fillColor("#18181B")
            .text(line.replace(/^##\s+/, ""));
          doc.moveDown(0.25);
        } else if (line.startsWith("### ")) {
          doc.moveDown(0.35);
          doc
            .font("Helvetica-Bold")
            .fontSize(11)
            .fillColor("#27272A")
            .text(line.replace(/^###\s+/, ""));
          doc.moveDown(0.2);
        } else {
          const cleaned = line
            .replace(/\$\$(.*?)\$\$/g, "$1")
            .replace(/\$([^$]+)\$/g, "$1")
            .replace(/\*\*([^*]+)\*\*/g, "$1")
            .replace(/\*([^*]+)\*/g, "$1")
            .replace(/`([^`]+)`/g, "$1");
          doc
            .font(inCode ? "Courier" : "Helvetica")
            .fontSize(inCode ? 8.5 : 10)
            .fillColor("#18181B")
            .text(cleaned, { lineGap: 3 });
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

