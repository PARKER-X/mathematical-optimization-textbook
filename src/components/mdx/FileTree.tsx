import React from "react";
import path from "path";
import { listings } from "@/lib/listings.mjs";

interface FileTreeProps {
  /** A project in code/<chapter slug>/ */
  folder: string;
  /** What each folder and file is for, in the order to show them. A folder ends with a slash. */
  files: [name: string, note: string][];
}

/** Files that need no word of their own */
const SILENT = /(^|\/)(__init__\.py|conftest\.py)$|\.out$/;

/** The folders of a project. The build stops if a file is missing in the list, or on the disk. */
export function FileTree({ folder, files }: FileTreeProps) {
  const onDisk = listings.list().filter((file) => file.split("/")[1] === folder).map((file) => file.split("/").slice(2).join("/"));
  const named = files.map(([name]) => name).filter((name) => !name.endsWith("/"));
  const gone = named.filter((name) => !onDisk.includes(name));
  const forgotten = onDisk.filter((name) => name && !SILENT.test(name) && !named.includes(name));
  if (gone.length || forgotten.length) throw new Error(`<FileTree folder="${folder}">: not on the disk: ${gone}; not in the list: ${forgotten}`);

  return (
    <div className="not-prose brutal-card my-6 p-4 text-sm print:break-inside-auto">
      <p className="font-mono text-xs font-bold text-ink">{folder}/</p>
      <ul>
        {files.map(([name, note]) => {
          const depth = name.replace(/\/$/, "").split("/").length;
          const isFolder = name.endsWith("/");
          return (
            <li key={name} className={`grid gap-x-4 sm:grid-cols-[15rem_1fr] ${isFolder ? "mt-2" : ""}`}>
              <span style={{ paddingLeft: `${depth * 1.1}rem` }} className={`font-mono text-xs leading-6 text-ink ${isFolder ? "font-bold" : ""}`}>
                {path.posix.basename(name)}
                {isFolder && "/"}
              </span>
              {note && <span className="pl-14 text-xs leading-5 text-muted sm:pl-0 sm:leading-6">{note}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
