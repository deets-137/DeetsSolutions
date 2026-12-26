"""Build a local film quiz from a Wikipedia annual list and reviewed cast selections."""
import argparse
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import time
import tempfile
from urllib.parse import quote, unquote

WIKI = "https://en.wikipedia.org/wiki/"


def page(title, cache):
    slug = quote(title.replace(" ", "_"), safe="():,")
    path = cache / (slug + ".html")
    if not path.exists():
        time.sleep(0.6)
        data = subprocess.check_output([
            "curl", "--fail", "--silent", "--show-error", "--location", "--max-time", "30",
            "--retry", "2", "--user-agent", "DeetsPartyTrivia/1.0 (https://deets.solutions/)",
            WIKI + slug])
        path.write_bytes(data)
    return path.read_text(encoding="utf-8")


def plain(markup):
    markup = re.sub(r"<sup\b.*?</sup>", "", markup, flags=re.S)
    return " ".join(html.unescape(re.sub("<[^>]+>", "", markup)).split())


def films(config, cache):
    _, marker, source = page(config["page"], cache).partition('id="' + config["section"] + '"')
    if not marker:
        raise ValueError("Annual table section not found: " + config["section"])
    for row in source.split("</table>", 1)[0].split("<tr"):
        cells = re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", row, re.S)
        if len(cells) <= max(config["yearColumn"], config["titleColumn"]):
            continue
        year = re.search(r"\b(?:19|20)\d{2}\b", plain(cells[config["yearColumn"]]))
        link = re.search(r'<a [^>]*href="(?:https://en.wikipedia.org/wiki/|/wiki/|\./)([^"#]+)"[^>]*>(.*?)</a>',
                         cells[config["titleColumn"]], re.S)
        if year and link and config["first"] <= int(year[0]) <= config["last"]:
            yield year[0], plain(link[2]), unquote(html.unescape(link[1]))


class Cast(HTMLParser):
    """Keep nested roles with their performer while ignoring footnotes."""
    def __init__(self):
        super().__init__()
        self.items = []
        self.depth = 0
        self.note = False

    def handle_starttag(self, tag, attrs):
        if tag == "sup":
            self.note = True
        if tag == "li":
            if not self.depth:
                self.items.append([])
            self.depth += 1

    def handle_endtag(self, tag):
        if tag == "sup":
            self.note = False
        if tag == "li" and self.depth:
            self.depth -= 1

    def handle_data(self, text):
        if self.depth and not self.note:
            self.items[-1].append(text)


def credits(source):
    section = re.split(r'id="Cast(?:_and_characters)?"', source, maxsplit=1, flags=re.I)
    if len(section) < 2:
        return []
    parser = Cast()
    parser.feed(re.split(r"<h2\b", section[1], maxsplit=1)[0])
    return [" ".join(" ".join(item).split()) for item in parser.items]


def performer(items, role, aliases):
    direct, matches = set(), set()
    for credit in items:
        parts = re.split(r"\s+as\b", credit, maxsplit=1)
        if len(parts) != 2:
            continue
        name, characters = parts
        # Prefer the credited name over other characters sharing a surname.
        # Nested dual roles sometimes follow another character in the same item.
        label = characters.split(",")[0].lstrip(": ")
        match = re.search(r"(?<!\w)" + re.escape(role) + r"(?!\w|[’']s| and )", label)
        if match:
            name = re.split(r" in | \(", name, maxsplit=1)[0].strip()
            (matches if match.start() else direct).add(aliases.get(name, name))
    matches = direct or matches
    if len(matches) != 1:
        raise ValueError(f"Expected one performer for {role}, found {sorted(matches)}")
    return [matches.pop(), role]


def build(config, cache, preview):
    bank = {}
    for year, title, slug in films(config, cache):
        if not preview and year not in config["roles"]:
            continue
        items = credits(page(slug, cache))
        if preview:
            print(year, title, [item[:85] for item in items[:10]])
            continue
        if year in bank:
            raise ValueError("Multiple entries for " + year)
        actor, actress = [performer(items, role, config.get("aliases", {}))
                          for role in config["roles"][year]]
        bank[year] = dict(year=int(year), title=title, actor=actor, actress=actress,
                          source=WIKI + slug + "#Cast")
    if not preview:
        for role in ["actor", "actress"]:
            if len({row[role][0] for row in bank.values()}) < 4:
                raise ValueError("Need four distinct performers for " + role)
        missing = config["roles"].keys() - bank.keys()
        if missing:
            raise ValueError("Missing years: " + str(sorted(missing)))
        for decade in range(config["first"], config["last"]+1, 10):
            if sum(decade <= int(y) < decade+10 for y in bank) < 5:
                raise ValueError("Insufficient films for " + str(decade))
    return [bank[y] for y in sorted(bank)]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path)
    parser.add_argument("--cache", type=Path, help="Reuse Wikipedia HTML in this directory")
    parser.add_argument("--output", type=Path, help="Write the browser bank instead of previewing credits")
    args = parser.parse_args()
    config = json.loads(args.config.read_text())
    with tempfile.TemporaryDirectory() as temp:
        cache = args.cache or Path(temp)
        cache.mkdir(parents=True, exist_ok=True)
        rows = build(config, cache, not args.output)
    if args.output:
        lines = [json.dumps(row, ensure_ascii=False) for row in rows]
        data = ("// Generated by scripts/pull-trivia.py from " + WIKI + config["page"] +
                "#" + config["section"] + "\n" +
                "globalThis.PARTY_FILMS = [\n  " + ",\n  ".join(lines) + "\n];\n")
        args.output.write_text(data, encoding="utf-8")
        print(f"{len(rows)} films written to {args.output}")
