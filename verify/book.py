r"""Compares the numbers printed in a chapter with numbers worked out in Python.

verify/<chapter slug>.py works out every number in that chapter and says where it stands:

    from book import given, same, says

    says("a profit of # USD", 40 * x1 + 30 * x2)
    says(r"$x_1 = #$ and $x_2 = #$", x1, x2)
        Each # is a number on the page. It must be the value given here, rounded correctly to
        the decimals shown. A whole number or a fraction must be exact. If the same words
        stand on the page more than once, every place must have these values, unless you give
        a value for each place, in order.

    given("In 1947", "the year is in Dantzig's own account, listed under Sources")
        These words hold numbers that are not worked out: names, data, facts with a source.

    same(by_hand, by_solver)
        Two ways of working something out agree.

`npm run verify` runs the scripts whose chapter or code changed. A script fails if a number
is wrong, and also if there is any number on the page that no line of it accounts for.

Not covered: numbers written as words, subscripts, exponents, the numbers of headings and
list items, and what interactives and code listings show. Listings are run by `npm run code`.
"""

import re
import sys
from fractions import Fraction
from pathlib import Path

WHOLE = r"(?:\d{1,3}(?:(?:,|\{,\})\d{3})+(?!\d)|\d+)"
DECIMAL = rf"{WHOLE}(?:\.\d+)?"
UNSIGNED = (
    r"(?:"
    r"\\[dt]?frac\{-?\d+\}\{\d+\}"
    r"|\d+/\d+"
    rf"|(?:{DECIMAL} ?\\times ?)?10\^\{{-?\d+\}}"
    rf"|{DECIMAL}"
    r")(?!\d|\.\d)"
)
NUMBER = rf"(?<!\d)(?<!\d\.)[-−+]?{UNSIGNED}"

# Quizzes and exercises. They are still in the old chapters and go when those are rebuilt.
BEING_REMOVED = re.compile(r"<(?:QuickCheck|NumericCheck)\b.*?/>|^## Exercises\b.*", re.S | re.M)

# Digits that tell the reader nothing that could be worked out.
NOT_NUMBERS = re.compile(
    r"^(?:id|slug|readingTime):.*"  # frontmatter
    r"|\[\[.*?\]\]|<(?:Ref|Cite)\b[^>]*>"  # references and citations
    r"|\b(?:file|label|className)=\"[^\"]*\"|\b(?:lines|startLine|endLine):[^,}]*"
    r"|\]\([^)]*\)|https?://\S+"
    r"|\{/\*[\s\S]*?\*/\}"
    r"|(?<=\S)[_^](?:\w|\{(?:[^{}]|\{[^{}]*\})*\})"  # subscripts and exponents
    r"|^#+ *\d+\.|^ *\d+\. "  # headings and list items
    r"|\d+(?:em|pt|px)\b"
    r"|\\(?![dt]?frac\{)[A-Za-z]+",
    re.M,
)


class Page:
    """The chapter being checked. `text` is `raw` with plain spacing and without bold marks."""

    def load(self, script, file):
        self.script, self.file = script, file
        raw = Path("..", file).read_text("utf-8")
        self.raw = BEING_REMOVED.sub(blank, raw)
        pieces = [(m.start(), " " if m[0].isspace() else m[0]) for m in re.finditer(r"\*\*|\s+|.", self.raw) if m[0] != "**"]
        self.text = "".join(piece for _, piece in pieces)
        self.position = [start for start, _ in pieces]
        self.accounted = {}  # position in raw -> "worked out" or "given"
        self.problems = []

    def account_for(self, start, end, how):
        for position in self.position[start:end]:
            self.accounted.setdefault(position, how)

    def report(self, message, start=None):
        """Names the place on the page if there is one, and the line of the script otherwise."""
        if start is None:
            place = f"verify/{self.script}.py:{script_line()}"
        else:
            place = f"{self.file}:{self.line(self.position[start])}"
        self.problems.append(f"{place}: {message}")

    def line(self, position):
        return self.raw.count("\n", 0, position) + 1


page = Page()


def blank(match):
    return re.sub(r"\S", " ", match[0])


def tidy(words):
    return re.sub(r"\s+", " ", words.replace("**", ""))


def script_line():
    frame = sys._getframe()
    while frame.f_code.co_filename != f"{page.script}.py":
        frame = frame.f_back
    return frame.f_lineno


def flat(values):
    for value in values:
        if hasattr(value, "__iter__"):
            yield from flat(value)
        else:
            yield value


def read_number(printed):
    """The number as printed, and how far off it may be: half a unit of its last decimal."""
    text = re.sub(r"\{,\}|[,\s+]", "", printed).replace("−", "-")
    sign = -1 if text.startswith("-") else 1
    text = text.removeprefix("-")
    power = 0
    if match := re.fullmatch(r"(.*?)(?:\\times)?10\^\{(-?\d+)\}", text):
        text, power = match[1] or "1", int(match[2])
    top, *bottom = (Fraction(part) for part in re.findall(r"-?[\d.]+", text))
    decimals = len(text.partition(".")[2])
    scale = sign * Fraction(10) ** power
    rounding = Fraction(1, 2 * 10**decimals) if decimals else Fraction(0)
    return scale * top / (bottom[0] if bottom else 1), abs(scale) * rounding


def tolerance(value):
    """Solvers and floating-point sums are a little off. Fractions and integers are exact."""
    return Fraction(1e-9 + 1e-6 * abs(value)) if isinstance(value, float) else 0


def says(words, *values):
    values = list(flat(values))
    blanks = words.count("#")
    pattern = f"({NUMBER})".join(re.escape(part) for part in tidy(words).split("#"))
    places = list(re.finditer(pattern, page.text))
    if not places:
        return page.report(f'the page does not say "{words}"')
    if len(values) not in (blanks, blanks * len(places)) or not values:
        needed = f"{blanks} or {blanks * len(places)}" if len(places) > 1 else blanks
        return page.report(f'"{words}" needs {needed} value(s) but has {len(values)}; it stands on the page {len(places)} time(s)')
    for i, place in enumerate(places):
        for j in range(blanks):
            value = values[(i * blanks + j) % len(values)]
            printed, rounding = read_number(place[j + 1])
            page.account_for(*place.span(j + 1), "worked out")
            if abs(printed - Fraction(value)) > rounding + tolerance(value):
                page.report(f'"{place[0]}" has {place[j + 1]} where line {script_line()} of the script works out {value}', place.start(j + 1))


def given(words, reason):
    places = list(re.finditer(rf"(?<!\d)(?<!\d[.,]){re.escape(tidy(words))}(?!\d|[.,]\d)", page.text))
    if not places:
        page.report(f'the page does not say "{words}"')
    if re.fullmatch(NUMBER, words):
        page.report(f'give the words around the {words}, so that it is clear which one is meant')
    if not reason.strip():
        page.report(f'say why "{words}" is not worked out')
    for place in places:
        page.account_for(*place.span(), "given")


def same(one, other):
    ones, others = list(flat([one])), list(flat([other]))
    if len(ones) != len(others) or any(
        abs(Fraction(a) - Fraction(b)) > max(tolerance(a), tolerance(b)) for a, b in zip(ones, others)
    ):
        page.report(f"the two ways disagree: {', '.join(map(str, ones))} and {', '.join(map(str, others))}")


def verify(script, file):
    page.load(script, file)
    exec(compile(Path(f"{script}.py").read_text("utf-8"), f"{script}.py", "exec"), {"__name__": "__main__"})

    counts = {"worked out": 0, "given": 0}
    readable = NOT_NUMBERS.sub(blank, page.raw)
    for number in re.finditer(rf"(?<![A-Za-z0-9]){UNSIGNED}", readable):
        how = {page.accounted.get(position) for position in range(*number.span()) if page.raw[position].isdigit()}
        if None in how:
            around = tidy(page.raw[max(0, number.start() - 40) : number.end() + 30]).strip()
            page.problems.append(f'{file}:{page.line(number.start())}: nothing checks the {number[0]} in "{around}"')
        else:
            counts["worked out" if "worked out" in how else "given"] += 1

    if page.problems:
        shown = page.problems[:60]
        more = len(page.problems) - len(shown)
        sys.exit("\n".join(shown) + (f"\nand {more} more" if more else ""))
    print(f"{sum(counts.values())} numbers: {counts['worked out']} worked out, {counts['given']} given")
