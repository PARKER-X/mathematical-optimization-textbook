import { describeSource, mentionId } from "@/lib/citations.mjs";

/** A larger area to tap than the small text itself, which does not move the lines apart. */
const EASY_TO_TAP = "relative after:absolute after:inset-x-0 after:-inset-y-2 after:content-['']";

/** The number of a source, as a link to it. src/lib/citations.mjs fills in both attributes. */
export function Cite({ number, id }: { number: string; id: string }) {
  return (
    <sup className="ml-0.5 whitespace-nowrap text-[0.72em] leading-none">
      <a
        id={id}
        href={`#source-${number}`}
        aria-label={`Source ${number}`}
        className={`${EASY_TO_TAP} scroll-mt-28 rounded font-mono !no-underline hover:!underline target:bg-[#fef08a] target:text-slate-950`}
      >
        [{number}]
      </a>
    </sup>
  );
}

/** The sources a chapter cites, each with links back to where it is cited. */
export function References({ sources }: { sources: [key: string, mentions: number][] }) {
  return (
    <ol className="not-prose list-none space-y-3 p-0 text-sm leading-relaxed text-ink">
      {sources.map(([key, mentions], i) => {
        const number = i + 1;
        const { by, title, container, from, href, address, seen } = describeSource(key);
        return (
          <li
            key={key}
            id={`source-${number}`}
            className="flex scroll-mt-24 gap-3 rounded p-1 [break-inside:avoid] target:bg-[var(--bg-subtle)]"
          >
            <span className="w-7 shrink-0 text-right font-mono text-xs leading-relaxed text-muted">{number}.</span>
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {by}.{" "}
              {container ? (
                <>
                  “{title}”. <i>{container}</i>.
                </>
              ) : (
                <>
                  <i>{title}</i>.{from && ` ${from}.`}
                </>
              )}{" "}
              <a href={href} className="underline">
                {address}
              </a>
              {seen && <span className="text-muted">, {seen}</span>}
              <span className="no-print">
                {Array.from({ length: mentions }, (_, nth) => (
                  <a
                    key={nth}
                    href={`#${mentionId(number, nth + 1)}`}
                    aria-label={mentions === 1 ? "Back to the text" : `Back to mention ${nth + 1}`}
                    className={`${EASY_TO_TAP} ml-1.5 inline-block min-w-6 rounded text-center font-mono text-xs text-muted no-underline hover:text-ink hover:underline`}
                  >
                    ↑{mentions > 1 && nth + 1}
                  </a>
                ))}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
