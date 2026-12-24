import type { PyodideInterface } from "pyodide";

/**
 * Runs the book's Python listings with Pyodide, which is Python compiled for browsers. The worker of a page and
 * `npm run code` both use this, so a listing with a Run button was run the same way before it was published.
 */

/** Pages load exactly this version. The npm package, which `npm run code` uses, has to be the same one. */
export const PYODIDE_VERSION = "314.0.8";

/** Where a page gets Python and its packages from */
export const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export interface Listing {
  /** Name of the file, as in error messages */
  file: string;
  code: string;
  /** The files beside it that it imports */
  beside: Record<string, string>;
}

/** PuLP without the programs in it, and pulp_highs.py. It is not part of Pyodide, so it comes from the book's own site. */
export const PULP_ARCHIVE = "python/pulp-3.3.2.zip";

export interface PulpParts {
  /** The contents of that file */
  archive: ArrayBuffer;
  /** Solves a model given as JSON with HiGHS and returns the solution as JSON */
  solve: (model: string, seconds: number | null, gap: number | null) => string;
}

export interface Reports {
  /** Text the listing printed. `error` is true for warnings and error messages. */
  onOutput: (text: string, error: boolean) => void;
  /** What is happening before the listing starts */
  onStage: (stage: string) => void;
}

const FOLDER = "/home/pyodide/listing";

/** Runs a file as `python file.py` would, and shows only the reader's part of an error message. */
const RUNNER = `
import os, runpy, sys, traceback

def run_listing(folder, file):
    os.makedirs(folder, exist_ok=True)
    os.chdir(folder)
    if sys.path[0] != folder:
        sys.path.insert(0, folder)
    for name, module in list(sys.modules.items()):
        if (getattr(module, "__file__", None) or "").startswith(folder):
            del sys.modules[name]
    try:
        runpy.run_path(os.path.join(folder, file), run_name="__main__")
        return True
    except SystemExit as stop:
        if isinstance(stop.code, str):
            print(stop.code, file=sys.stderr)
        return stop.code in (None, 0)
    except BaseException as error:
        frames = error.__traceback__
        while frames and not frames.tb_frame.f_code.co_filename.startswith(folder):
            frames = frames.tb_next
        error.__traceback__ = frames
        text = "".join(traceback.format_exception(error))
        print(text.replace(folder + "/", ""), end="", file=sys.stderr)
        return False
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
`;

/** Packages in words that readers know. The others come along with these. */
const NAMES: Record<string, string> = { numpy: "NumPy", scipy: "SciPy", "cvxpy-base": "CVXPY", highspy: "highspy", pandas: "pandas" };

/** SciPy and highspy each contain HiGHS, and in the browser one copy breaks the other. Which copy do these modules use? */
export function solverCopy(modules: string[]): "scipy" | "highspy" | null {
  if (modules.some((name) => /^highspy\b/.test(name))) return "highspy";
  return modules.some((name) => /^(scipy\.optimize|cvxpy)\b/.test(name)) ? "scipy" : null;
}

export class PythonSession {
  private python: PyodideInterface;
  private copy: ReturnType<typeof solverCopy> = null;
  private getPulp: () => Promise<PulpParts>;
  private hasPulp = false;

  constructor(python: PyodideInterface, getPulp: () => Promise<PulpParts>) {
    this.python = python;
    this.getPulp = getPulp;
    python.runPython(RUNNER);
  }

  /** The names of all modules that the code imports */
  importsOf(codes: string[]): string[] {
    const code = this.python.pyimport("pyodide.code");
    const names = codes.flatMap((text) => {
      const found = code.find_imports(text);
      const list: string[] = found.toJs();
      found.destroy();
      return list;
    });
    return [...new Set(names)];
  }

  /** Whether this Python can still run the listing. It cannot once it has used the other copy of HiGHS. */
  suits({ code, beside }: Listing): boolean {
    const copy = solverCopy(this.importsOf([code, ...Object.values(beside)]));
    return !copy || !this.copy || copy === this.copy;
  }

  /** Returns whether the listing ran to its end without an error. */
  async run({ file, code, beside }: Listing, { onOutput, onStage }: Reports): Promise<boolean> {
    const { python } = this;
    const files = Object.entries({ ...beside, [file]: code });
    const imports = this.importsOf(files.map(([, text]) => text));
    this.copy ??= solverCopy(imports);

    await python.loadPackagesFromImports(imports.map((name) => `import ${name}`).join("\n"), {
      messageCallback: (message) => {
        const names = Object.keys(NAMES).filter((name) => new RegExp(`\\b${name}\\b`).test(message));
        if (/^Loading/.test(message) && names.length > 0) onStage(`Loading ${names.map((name) => NAMES[name]).join(", ")}`);
      },
      errorCallback: (message) => onOutput(`${message}\n`, true),
    });
    if (imports.includes("pulp") && !this.hasPulp) {
      onStage("Loading PuLP");
      const { archive, solve } = await this.getPulp();
      python.unpackArchive(archive, "zip", { extractDir: python.runPython("import site; site.getsitepackages()[0]") });
      python.registerJsModule("page_solver", { solve });
      python.runPython("import pulp_highs");
      this.hasPulp = true;
    }

    python.FS.mkdirTree(FOLDER);
    for (const name of python.FS.readdir(FOLDER)) if (/\.\w+$/.test(name)) python.FS.unlink(`${FOLDER}/${name}`);
    for (const [name, text] of files) python.FS.writeFile(`${FOLDER}/${name}`, text);

    python.setStdout({ batched: (text) => onOutput(`${text}\n`, false) });
    python.setStderr({ batched: (text) => onOutput(`${text}\n`, true) });
    onStage("Running");
    const run = python.globals.get("run_listing");
    try {
      return run(FOLDER, file);
    } finally {
      run.destroy();
    }
  }
}

/** Listings share one Python, and a new one is started only for a listing that the old one cannot run. */
export function shareSessions(start: () => Promise<PythonSession>): (listing: Listing) => Promise<PythonSession> {
  let session: Promise<PythonSession> | null = null;
  return async (listing) => {
    const old = await (session ??= start());
    return old.suits(listing) ? old : (session = start());
  };
}
