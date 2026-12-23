import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import ts from "typescript";

/**
 * Puts the code that runs beside a page, in web workers, into public/workers/, with the HiGHS solver it uses. Next.js
 * can only make workers of the old kind, which cannot run Python. So these files are not bundled: each one only loses
 * its types, and `npm run code` tries the same code. `npm run dev` and `npm run build` do this first.
 */

const SOURCE = "src/lib";
const TARGET = "public/workers";
const WORKERS = ["solver/worker.ts", "python/worker.ts", "cases/worker.ts"];

export function buildWorkers() {
  fs.rmSync(TARGET, { recursive: true, force: true });
  const files = new Set(WORKERS);
  for (const file of files) {
    const { outputText } = ts.transpileModule(fs.readFileSync(path.join(SOURCE, file), "utf-8"), {
      fileName: file,
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: true },
    });
    const code = outputText.replace(/(from "\.[^"]+)\.ts"/g, '$1.js"');
    for (const [, other] of code.matchAll(/from "(\.[^"]+)\.js"/g)) files.add(path.posix.join(path.posix.dirname(file), `${other}.ts`));
    const target = path.join(TARGET, file.replace(/\.ts$/, ".js"));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, code);
  }

  fs.mkdirSync(path.join(TARGET, "highs"), { recursive: true });
  for (const name of ["build/highs.mjs", "build/highs.wasm", "LICENSE"]) {
    fs.copyFileSync(path.join("node_modules/highs", name), path.join(TARGET, "highs", path.basename(name)));
  }
  fs.copyFileSync(path.join(SOURCE, "solver/HIGHS_THIRD_PARTY_NOTICES.md"), path.join(TARGET, "highs/THIRD_PARTY_NOTICES.md"));
  console.log(`Built ${files.size} worker files -> ${TARGET}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) buildWorkers();
