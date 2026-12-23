"""Shared helpers for the build, validate and coverage scripts (stdlib only)."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IDEAS_DIR = ROOT / "ideas"
TAXONOMY_MD = ROOT / "docs" / "TAXONOMY.md"

SIZES = ("S", "M", "L")
LEVELS = ("beginner", "intermediate", "advanced")
FRAMES = ("phone", "desktop", "terminal")
CHART_KINDS = ("bar", "line", "pie")

HEBREW_RE = re.compile(r"[א-ת]")
ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
# Niqqud and cantillation marks, plus the geresh/gershayim punctuation.
MARKS_RE = re.compile(r"[֑-ׇ׳״]")
TOKEN_RE = re.compile(r"[0-9a-zא-ת]+")
FINALS = str.maketrans("ךםןףץ", "כמנפצ")
PREFIX_LETTERS = "הובלמשכ"

# Words the contract's tagline rule calls hype. A hit is a warning, not an error.
HYPE_WORDS = ("מהפכני", "פורץ דרך", "חסר תקדים", "הטוב ביותר", "seamless", "unlock",
              "revolutionary", "game changer", "game-changer")

# Heuristic stems for the content policy. A hit is a warning for a human to
# review, because a stem can appear in an innocent word.
POLICY_STEMS = ("נטפליקס", "סדרות טלוויזיה", "סטרימינג", "כדורגל", "כדורסל", "ספורט",
                "זמרים", "זמרת", "סלבריט", "רכילות", "דייטינג", "היכרויות", "הימורים",
                "קזינו", "כלי נשק", "אקדח", "ריגול", "מעקב אחרי אנשים", "ארדואינו", "arduino",
                "raspberry", "רובוט", "חיישן", "משקפי vr", "netflix", "spotify", "tinder")


def load_taxonomy():
    """Parse docs/TAXONOMY.md so the scripts never carry a second copy of the lists."""
    sections = {}
    current = None
    for line in TAXONOMY_MD.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line.startswith("## "):
            current = line[3:].split("(")[0].strip()
            sections[current] = []
        elif current and line:
            # Notes in parentheses contain commas, so remove them before the split.
            plain = re.sub(r"\([^)]*\)", "", line)
            sections[current] += [v.strip() for v in plain.split(",") if v.strip()]
    return {
        "domains": sections["domains"],
        "se_areas": sections["se_areas"],
        "platforms": sections["platforms"],
    }


def idea_files():
    return sorted(IDEAS_DIR.glob("*.jsonl"))


def read_ideas():
    """Yield (path, line_number, idea_or_None, parse_error_or_None) for every non-empty line."""
    for path in idea_files():
        with path.open(encoding="utf-8") as fh:
            for n, raw in enumerate(fh, 1):
                raw = raw.strip()
                if not raw:
                    continue
                try:
                    obj = json.loads(raw)
                except json.JSONDecodeError as exc:
                    yield path, n, None, f"invalid JSON: {exc.msg}"
                    continue
                if not isinstance(obj, dict):
                    yield path, n, None, "line is not a JSON object"
                    continue
                yield path, n, obj, None


def normalize(text):
    """Lowercase, drop niqqud, and fold final letters. site/js/text.js must match this."""
    return MARKS_RE.sub("", str(text)).lower().translate(FINALS)


def tokens(text):
    return TOKEN_RE.findall(normalize(text))


def stem(word):
    """Strip one-letter Hebrew prefixes (ה ו ב ל מ ש כ) from words longer than 3 letters."""
    while len(word) > 3 and HEBREW_RE.match(word) and word[0] in PREFIX_LETTERS:
        word = word[1:]
    return word


def stems(text):
    return [stem(t) for t in tokens(text)]


def shingles(words, k):
    if len(words) < k:
        return {" ".join(words)} if words else set()
    return {" ".join(words[i:i + k]) for i in range(len(words) - k + 1)}


def jaccard(a, b):
    if not a or not b:
        return 0.0
    inter = len(a & b)
    return inter / (len(a) + len(b) - inter)


# ---------------------------------------------------------------- contract checks

def _is_str(v):
    return isinstance(v, str) and v.strip() != ""


def _is_int(v):
    return isinstance(v, int) and not isinstance(v, bool)


def _is_num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def _str_list(v, lo, hi):
    return isinstance(v, list) and lo <= len(v) <= hi and all(_is_str(x) for x in v)


def check_component(c, where, err):
    if not isinstance(c, dict) or not isinstance(c.get("k"), str):
        err(f"{where}: component must be an object with a string 'k'")
        return
    k = c["k"]

    def need_str(*names):
        for name in names:
            if not isinstance(c.get(name), str):
                err(f"{where} ({k}): '{name}' must be a string")

    def need_list(name, item_ok, what):
        v = c.get(name)
        if not isinstance(v, list) or not v or not all(item_ok(x) for x in v):
            err(f"{where} ({k}): '{name}' must be a non-empty list of {what}")
            return False
        return True

    if k in ("header", "text", "button"):
        need_str("t")
    elif k == "input":
        need_str("p", "v")
    elif k in ("list", "tags"):
        need_list("items", lambda x: isinstance(x, str), "strings")
    elif k == "card":
        need_str("t", "s")
    elif k == "stat":
        if not isinstance(c.get("l"), str):
            err(f"{where} (stat): 'l' must be a string")
        if not (isinstance(c.get("v"), str) or _is_num(c.get("v"))):
            err(f"{where} (stat): 'v' must be a string or a number")
    elif k == "chart":
        if c.get("kind") not in CHART_KINDS:
            err(f"{where} (chart): 'kind' must be one of {'|'.join(CHART_KINDS)}")
        ok_l = need_list("labels", lambda x: isinstance(x, str), "strings")
        ok_d = need_list("data", _is_num, "numbers")
        if ok_l and ok_d and len(c["labels"]) != len(c["data"]):
            err(f"{where} (chart): 'labels' and 'data' must have the same length")
    elif k == "table":
        if need_list("cols", lambda x: isinstance(x, str), "strings"):
            n = len(c["cols"])
            rows = c.get("rows")
            if not isinstance(rows, list) or not all(
                    isinstance(r, list) and len(r) == n and all(isinstance(x, (str, int, float)) for x in r)
                    for r in rows):
                err(f"{where} (table): every row must be a list of {n} cells")
    elif k == "chat":
        need_list("msgs", lambda m: isinstance(m, dict) and m.get("from") in ("user", "bot")
                  and isinstance(m.get("t"), str), "{from: user|bot, t}")
    elif k == "code":
        need_str("lang")
        need_list("lines", lambda x: isinstance(x, str), "strings")
    elif k == "term":
        need_list("lines", lambda x: isinstance(x, str), "strings")
    elif k == "progress":
        need_str("l")
        v = c.get("v")
        if not _is_num(v) or not 0 <= v <= 100:
            err(f"{where} (progress): 'v' must be a number from 0 to 100")
    elif k == "timeline":
        need_list("items", lambda i: isinstance(i, dict) and isinstance(i.get("t"), str)
                  and isinstance(i.get("s", ""), str), "{t, s}")
    elif k == "kanban":
        need_list("cols", lambda col: isinstance(col, dict) and isinstance(col.get("t"), str)
                  and isinstance(col.get("items"), list)
                  and all(isinstance(x, str) for x in col["items"]), "{t, items}")
    elif k == "map":
        need_list("pins", lambda p: isinstance(p, dict) and _is_num(p.get("x")) and _is_num(p.get("y"))
                  and 0 <= p["x"] <= 100 and 0 <= p["y"] <= 100 and isinstance(p.get("l", ""), str),
                  "{x: 0-100, y: 0-100, l}")
    elif k == "graph":
        if need_list("nodes", lambda x: isinstance(x, str), "strings"):
            n = len(c["nodes"])
            edges = c.get("edges")
            if not isinstance(edges, list) or not all(
                    isinstance(e, list) and len(e) == 2 and all(_is_int(i) and 0 <= i < n for i in e)
                    for e in edges):
                err(f"{where} (graph): every edge must be [i, j] with valid node indexes")
    elif k == "grid":
        w, h, cells = c.get("w"), c.get("h"), c.get("cells")
        if not (_is_int(w) and _is_int(h) and 1 <= w <= 40 and 1 <= h <= 40):
            err(f"{where} (grid): 'w' and 'h' must be integers from 1 to 40")
        elif not isinstance(cells, str) or len(cells) != w * h or set(cells) - set(".#ox"):
            err(f"{where} (grid): 'cells' must be {w * h} chars from '. # o x'")
    else:
        err(f"{where}: unknown component kind '{k}'")


def check_demo(demo, err):
    if not isinstance(demo, dict):
        err("demo: must be an object")
        return
    if demo.get("frame") not in FRAMES:
        err(f"demo.frame: must be one of {'|'.join(FRAMES)}")
    screens = demo.get("screens")
    if not isinstance(screens, list) or not 2 <= len(screens) <= 4:
        err("demo.screens: must be a list of 2-4 screens")
        return
    for i, s in enumerate(screens):
        where = f"demo.screens[{i}]"
        if not isinstance(s, dict) or not isinstance(s.get("title"), str):
            err(f"{where}: must be an object with a string 'title'")
            continue
        comps = s.get("components")
        if not isinstance(comps, list) or not comps:
            err(f"{where}.components: must be a non-empty list")
            continue
        for j, c in enumerate(comps):
            check_component(c, f"{where}.components[{j}]", err)


PAIN_KEYS = {"summary", "who", "count", "sources"}
SOURCE_KEYS = {"url", "title", "site"}
URL_RE = re.compile(r"^https://[^\s/?#]+\.[^\s/?#]+(?:[/?#]\S*)?$")


def check_pain(pain, err):
    """The optional `pain` object: a real complaint the idea answers (docs/CONTRACT.md)."""
    if not isinstance(pain, dict):
        err("pain: must be an object")
        return
    extra = set(pain) - PAIN_KEYS
    if extra:
        err(f"pain: unknown keys {sorted(extra)}")
    summary, who = pain.get("summary"), pain.get("who")
    if not _is_str(summary) or not 10 <= len(summary) <= 300 or not HEBREW_RE.search(summary):
        err("pain.summary: must be Hebrew text of 10-300 chars")
    else:
        n = len([s for s in re.split(r"[.!?]+(?:\s|$)", summary) if s.strip()])
        if n > 2:
            err(f"pain.summary: must be 1-2 sentences (has {n})")
    if not _is_str(who) or not 2 <= len(who) <= 80 or not HEBREW_RE.search(who):
        err("pain.who: must be Hebrew text of 2-80 chars")
    if not (_is_int(pain.get("count")) and pain["count"] >= 1):
        err("pain.count: must be an integer >= 1")
    sources = pain.get("sources")
    if not (isinstance(sources, list) and 1 <= len(sources) <= 6):
        err("pain.sources: must be a list of 1-6 objects")
        return
    urls = set()
    for n, src in enumerate(sources):
        where = f"pain.sources[{n}]"
        if not isinstance(src, dict):
            err(f"{where}: must be an object")
            continue
        extra = set(src) - SOURCE_KEYS
        if extra:
            err(f"{where}: unknown keys {sorted(extra)}")
        url = src.get("url")
        if not (isinstance(url, str) and len(url) <= 500 and URL_RE.match(url)):
            err(f"{where}.url: must be an https:// address of at most 500 chars")
        elif url in urls:
            err(f"{where}.url: duplicate")
        else:
            urls.add(url)
        if not (_is_str(src.get("title")) and len(src["title"]) <= 120):
            err(f"{where}.title: must be a non-empty string of at most 120 chars")
        if not (_is_str(src.get("site")) and len(src["site"]) <= 40):
            err(f"{where}.site: must be a non-empty string of at most 40 chars")


def check_idea(idea, taxonomy):
    """Return (errors, warnings) for one idea against docs/CONTRACT.md."""
    errors, warnings = [], []
    err, warn = errors.append, warnings.append

    def hebrew(name, value):
        if not HEBREW_RE.search(value):
            err(f"{name}: must be Hebrew text")

    if not (isinstance(idea.get("id"), str) and ID_RE.match(idea["id"])):
        err("id: must be a lowercase ascii slug")

    for name in ("title", "tagline", "problem", "solution", "wow", "value"):
        if not _is_str(idea.get(name)):
            err(f"{name}: must be a non-empty string")
        else:
            hebrew(name, idea[name])

    if _is_str(idea.get("title")) and not 2 <= len(idea["title"].split()) <= 6:
        err(f"title: must have 2-6 words (has {len(idea['title'].split())})")
    if _is_str(idea.get("tagline")) and len(idea["tagline"]) > 120:
        err(f"tagline: must be at most 120 chars (has {len(idea['tagline'])})")

    if idea.get("domain") not in taxonomy["domains"]:
        err(f"domain: '{idea.get('domain')}' is not in TAXONOMY domains")
    areas = idea.get("se_areas")
    if not _str_list(areas, 1, 3):
        err("se_areas: must be a list of 1-3 strings")
    else:
        for a in areas:
            if a not in taxonomy["se_areas"]:
                err(f"se_areas: '{a}' is not in TAXONOMY se_areas")
        if len(set(areas)) != len(areas):
            err("se_areas: values must be unique")
    if idea.get("platform") not in taxonomy["platforms"]:
        err(f"platform: '{idea.get('platform')}' is not in TAXONOMY platforms")

    if not _str_list(idea.get("tech"), 2, 6):
        err("tech: must be a list of 2-6 strings")
    if not _str_list(idea.get("interests"), 1, 3):
        err("interests: must be a list of 1-3 strings")
    if idea.get("size") not in SIZES:
        err("size: must be S, M or L")
    if idea.get("level") not in LEVELS:
        err(f"level: must be one of {'|'.join(LEVELS)}")
    if not (_is_int(idea.get("team")) and 1 <= idea["team"] <= 4):
        err("team: must be an integer from 1 to 4")

    for name, lo, hi in (("mvp", 3, 6), ("extensions", 2, 4)):
        if not _str_list(idea.get(name), lo, hi):
            err(f"{name}: must be a list of {lo}-{hi} strings")
        else:
            for item in idea[name]:
                hebrew(name, item)
    if not _str_list(idea.get("integrations"), 0, 4):
        err("integrations: must be a list of 0-4 strings")
    if idea.get("hardware") != "none":
        err('hardware: must be "none"')

    check_demo(idea.get("demo"), err)
    if "pain" in idea:
        check_pain(idea["pain"], err)

    for name, lo, hi in (("problem", 1, 3), ("solution", 2, 4)):
        if _is_str(idea.get(name)):
            n = len([s for s in re.split(r"[.!?]+(?:\s|$)", idea[name]) if s.strip()])
            if not lo <= n <= hi:
                warn(f"{name}: expected {lo}-{hi} sentences, found {n}")

    prose = normalize(" ".join(str(idea.get(f, "")) for f in
                               ("title", "tagline", "problem", "solution", "wow", "value")))
    for word in HYPE_WORDS:
        if word in prose:
            warn(f"hype word: '{word}'")
    for word in POLICY_STEMS:
        if normalize(word) in prose:
            warn(f"content policy: text contains '{word}', review it")
    return errors, warnings


# ---------------------------------------------------------------- tags

TAGS_JSON = ROOT / "docs" / "tags.json"
TAG_SPLIT_RE = re.compile("[\\s\\-\u05be\u2010-\u2015_]+")


def tag_key(text):
    """The form in which two spellings of one tag are equal: "נדל״ן" and "נדלן", "Rust" and "rust"."""
    # The split comes first: normalize() removes the maqaf together with the niqqud.
    text = normalize(TAG_SPLIT_RE.sub(" ", str(text)))
    return " ".join(text.replace('"', "").replace("'", "").split())


class TagMapper:
    """Turns the free `interests` of an idea into the tag vocabulary of docs/tags.json.

    An interest that the file does not list stays a tag under its own name, so a
    new batch never loses a tag. `unmapped` collects these names for tags_report.py.
    """

    def __init__(self, path=TAGS_JSON):
        data = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
        self.canonical = {}                    # key -> tag name
        self.problems = []
        for tag, others in data.get("synonyms", {}).items():
            for name in [tag, *others]:
                key = tag_key(name)
                if self.canonical.get(key, tag) != tag:
                    self.problems.append(f"'{name}' is listed under '{self.canonical[key]}' and under '{tag}'")
                self.canonical.setdefault(key, tag)
        derived = data.get("derived", {})
        self.by_domain = derived.get("domain", {})
        self.by_area = derived.get("se_areas", {})
        # A tag that only a derived rule names is part of the vocabulary too.
        for table in derived.values():
            for tags in table.values():
                for tag in tags:
                    self.canonical.setdefault(tag_key(tag), tag)
        self.tech_exact, self.tech_prefix = {}, []
        for name, tags in derived.get("tech", {}).items():
            key = name.strip().lower()
            if key.endswith("*"):
                self.tech_prefix.append((key[:-1], tags))
            else:
                self.tech_exact[key] = tags
        self.first_name = {}                   # key of an unmapped interest -> the first spelling seen
        self.unmapped = {}                     # the same key -> number of ideas

    def resolve(self, name):
        """Return (tag, True when docs/tags.json knows the name)."""
        key = tag_key(name)
        if key in self.canonical:
            return self.canonical[key], True
        return self.first_name.setdefault(key, " ".join(str(name).split())), False

    def tags_for(self, idea, count=True):
        """Return the tags of one idea: its own interests first, then the derived tags."""
        out = []

        def add(tag):
            if tag and tag not in out:
                out.append(tag)

        for name in idea.get("interests", []):
            tag, known = self.resolve(name)
            if not known and count:
                self.unmapped[tag_key(name)] = self.unmapped.get(tag_key(name), 0) + 1
            add(tag)
        own = len(out)
        for tag in self.by_domain.get(idea.get("domain"), []):
            add(self.resolve(tag)[0])
        for area in idea.get("se_areas", []):
            for tag in self.by_area.get(area, []):
                add(self.resolve(tag)[0])
        for tech in idea.get("tech", []):
            key = str(tech).strip().lower()
            found = self.tech_exact.get(key, [])
            for prefix, tags in self.tech_prefix:
                if key.startswith(prefix):
                    found = found + tags
            for tag in found:
                add(self.resolve(tag)[0])
        return out, own

    def aliases(self):
        """key -> tag for every spelling that differs from its tag; the site uses it for old links."""
        return {key: tag for key, tag in self.canonical.items() if key != tag}
