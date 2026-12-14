import React from "react";
import { highlightCode } from "@/lib/shiki";
import { CodeBlockClient } from "./CodeBlockClient";

interface PythonCodeProps {
  code: string;
  lang?: string;
  filename?: string;
}

export async function PythonCode({
  code,
  lang = "python",
  filename,
}: PythonCodeProps) {
  const html = await highlightCode(code, lang);
  return (
    <CodeBlockClient
      html={html}
      rawCode={code.trimEnd()}
      language={lang}
      filename={filename}
    />
  );
}

