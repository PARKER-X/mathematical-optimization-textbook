import { spawn } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";

/** Drives an installed Chrome or Edge through its debugging protocol, without a package for it. */

const PLACES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

/** Tries again every 100 ms until `attempt` gives a value. */
export async function until(/** @type {string} */ what, /** @type {() => unknown} */ attempt, seconds = 30) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
    try {
      const value = await attempt();
      if (value) return value;
    } catch {
      // not yet
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Waited ${seconds} seconds for ${what}`);
}

export async function startChrome() {
  const program = PLACES.find((place) => place && fs.existsSync(place));
  if (!program) throw new Error("Found no Chrome or Edge. Give the path of one in the variable CHROME_PATH.");

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "book-pdf-"));
  const chrome = spawn(
    program,
    ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--disable-gpu", "about:blank"],
    { stdio: "ignore" }
  );
  const closed = new Promise((resolve) => chrome.once("exit", resolve));
  const kill = () => chrome.kill();
  process.once("exit", kill);

  const [port, address] = /** @type {string[]} */ (
    await until("Chrome to start", () => fs.readFileSync(path.join(profile, "DevToolsActivePort"), "utf8").split("\n"))
  );
  const socket = new WebSocket(`ws://127.0.0.1:${port}${address}`);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error("Chrome does not accept a connection"));
  });

  /** @type {Map<number, { resolve: (value: any) => void, reject: (error: Error) => void }>} */
  const waiting = new Map();
  let last = 0;
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const call = waiting.get(id);
    waiting.delete(id);
    if (error) call?.reject(new Error(error.message));
    else call?.resolve(result);
  };
  socket.onclose = () => waiting.forEach(({ reject }) => reject(new Error("Chrome closed")));

  /** @returns {Promise<any>} */
  const send = (/** @type {string} */ method, params = {}, /** @type {string | undefined} */ sessionId = undefined) =>
    new Promise((resolve, reject) => {
      waiting.set(++last, { resolve, reject });
      socket.send(JSON.stringify({ id: last, method, params, sessionId }));
    });

  return {
    async openTab() {
      const { targetId } = await send("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });

      return {
        /** Lays pages out as they are printed, on paper of this width in pixels. */
        async showAsPaper(/** @type {number} */ width) {
          await send("Emulation.setEmulatedMedia", { media: "print" }, sessionId);
          await send("Emulation.setDeviceMetricsOverride", { width, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);
        },
        /** Opens an address and waits until the page there meets `ready`, an expression in the page. */
        async open(/** @type {string} */ url, /** @type {string} */ ready) {
          await send("Page.navigate", { url }, sessionId);
          await until(url, () => this.run(`location.href === ${JSON.stringify(url)} && document.readyState === "complete" && (${ready})`));
        },
        /** The value of an expression in the page, which can be a promise. */
        async run(/** @type {string} */ expression) {
          const { result, exceptionDetails: problem } = await send(
            "Runtime.evaluate",
            { expression, awaitPromise: true, returnByValue: true },
            sessionId
          );
          if (problem) throw new Error(problem.exception?.description ?? problem.text);
          return result.value;
        },
        /** The page as a PDF, with paper size and margins from its own styles. */
        async print({ tagged = true } = {}) {
          const { stream } = await send(
            "Page.printToPDF",
            { preferCSSPageSize: true, printBackground: true, generateTaggedPDF: tagged, transferMode: "ReturnAsStream" },
            sessionId
          );
          const pieces = [];
          for (let done = false; !done; ) {
            const { data, base64Encoded, eof } = await send("IO.read", { handle: stream, size: 1 << 20 }, sessionId);
            pieces.push(Buffer.from(data, base64Encoded ? "base64" : "utf8"));
            done = eof;
          }
          await send("IO.close", { handle: stream }, sessionId);
          return Buffer.concat(pieces);
        },
      };
    },
    async close() {
      await send("Browser.close").catch(() => {});
      await closed;
      process.removeListener("exit", kill);
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    },
  };
}
