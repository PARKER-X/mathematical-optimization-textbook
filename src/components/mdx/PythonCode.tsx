import React from "react";
import { highlightCode } from "@/lib/shiki";
import { CodeBlockClient } from "./CodeBlockClient";

const LANGUAGES: Record<string, string> = { py: "python", ts: "typescript", sql: "sql" };

interface PythonCodeProps {
  /** A file in code/<chapter slug>/. */
  file: string;
  /** Filled in from the file by src/lib/book.mjs, never typed. */
  code: string;
  output?: string;
}

export async function PythonCode({ file, code, output }: PythonCodeProps) {
  const lang = LANGUAGES[file.split(".").pop() ?? ""] ?? "text";
  const html = await highlightCode(code, lang);
  return <CodeBlockClient html={html} rawCode={code} filename={file} output={output} />;
}
