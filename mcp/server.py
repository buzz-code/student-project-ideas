#!/usr/bin/env python3
"""MCP server for the project-idea catalog (Python standard library only).

Lets an agent (Claude Desktop, Claude Code, any MCP client) search, filter and read
the ideas, get recommendations for a person, and follow the links between ideas
and between content worlds.

Data source, in this order:
  1. --source URL   the published site, e.g. https://<owner>.github.io/<repo>/
  2. site/data/     of this repository (run `python3 scripts/build.py` first;
                    the server runs it for you when the files are missing)

Search by meaning works when numpy and onnxruntime are installed and the
repository's model and site/data/embeddings.bin are present. Otherwise the
search is by words, with Hebrew prefixes and final letters handled.

Transports:
  python3 mcp/server.py                 stdio (for Claude Desktop / Claude Code)
  python3 mcp/server.py --http 8765     MCP Streamable HTTP at http://127.0.0.1:8765/mcp (JSON replies)

Claude Code:   claude mcp add project-ideas -- python3 /path/to/repo/mcp/server.py
Claude Desktop (claude_desktop_config.json):
  {"mcpServers": {"project-ideas": {"command": "python3", "args": ["/path/to/repo/mcp/server.py"]}}}
"""
import argparse
import json
import random
import re
import subprocess
import sys
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data"
PROTOCOL = "2025-06-18"
SERVER_INFO = {"name": "project-ideas", "title": "כרטסת רעיונות", "version": "1.0.0"}

LEVELS = ("beginner", "intermediate", "advanced")
SIZES = ("S", "M", "L")
RICH = 60

# ---------------------------------------------------------------- text (same rules as site/js/text.js)

MARKS = re.compile(r"[֑-ׇ׳״]")
FINALS = str.maketrans("ךםןףץ", "כמנפצ")
TOKEN = re.compile(r"[0-9a-zא-ת]+")
PREFIXES = "הובלמשכ"


def normalize(text):
    return MARKS.sub("", str(text)).lower().translate(FINALS)


def variants(word):
    out = [word]
    while len(word) > 3 and "א" <= word[0] <= "ת" and word[0] in PREFIXES:
        word = word[1:]
        out.append(word)
    return out


def log(*args):
    print(*args, file=sys.stderr, flush=True)


# ---------------------------------------------------------------- catalog

class Catalog:
    def __init__(self, source=None):
        self.source = source.rstrip("/") + "/" if source else None
        index = self._json("index.json")
        full = self._json("ideas.json")
        self.worlds = index.get("worlds") or []
        self.world_name = {w["key"]: w["he"] for w in self.worlds}
        compact = {i["id"]: i for i in index["ideas"]}
        self.ideas = []
        for idea in full["ideas"]:
            c = compact.get(idea["id"], {})
            idea.setdefault("world", c.get("w"))
            idea.setdefault("depth", c.get("d", 0))
            idea.setdefault("near", c.get("r", []))
            idea.setdefault("bridges", c.get("b", []))
            idea["_s"] = c.get("s") or normalize(" ".join(
                [idea["title"], idea["tagline"], idea["problem"], idea["solution"], " ".join(idea.get("tags", []))]))
            idea["_t"] = normalize(idea["title"])
            idea["_g"] = normalize(idea["tagline"])
            idea["_w"] = {v for w in TOKEN.findall(idea["_s"] + " " + idea["_t"]) for v in variants(w)}
            self.ideas.append(idea)
        self.by_id = {i["id"]: i for i in self.ideas}
        self.order = [i["id"] for i in index["ideas"]]      # the order of embeddings.bin
        self.semantic = None
        self.semantic_error = None
        self._semantic_info = index.get("semantic")

    def _json(self, name):
        if self.source:
            with urllib.request.urlopen(self.source + "data/" + name, timeout=60) as r:
                return json.loads(r.read().decode("utf-8"))
        path = DATA / name
        if not path.exists():
            log(f"{path} is missing; running scripts/build.py once")
            subprocess.run([sys.executable, str(ROOT / "scripts" / "build.py")], check=True,
                           stdout=sys.stderr, stderr=sys.stderr)
        return json.loads(path.read_text(encoding="utf-8"))

    # ---- meaning
    def _load_semantic(self):
        if self.semantic is not None or self.semantic_error:
            return self.semantic
        try:
            import numpy as np
            sys.path.insert(0, str(ROOT / "scripts"))
            from semantic_lib import Embedder
            info = self._semantic_info
            if not info:
                raise RuntimeError("index.json has no semantic entry")
            if self.source:
                with urllib.request.urlopen(self.source + "data/" + info["file"], timeout=120) as r:
                    raw = r.read()
            else:
                raw = (DATA / info["file"]).read_bytes()
            vectors = np.frombuffer(raw, dtype=np.int8).reshape(info["count"], info["dim"]).astype(np.float32) / info["scale"]
            self.semantic = (Embedder(), vectors, np)
        except Exception as exc:  # the word search still works
            self.semantic_error = f"{type(exc).__name__}: {exc}"
            log("search by meaning is off:", self.semantic_error)
        return self.semantic

    def meaning_scores(self, query):
        sem = self._load_semantic()
        if not sem:
            return None
        embedder, vectors, np = sem
        q = embedder.embed([query])[0]
        scores = vectors @ q
        return {self.order[n]: float(scores[n]) for n in range(len(self.order))}

    # ---- search
    def search(self, query="", filters=None, limit=10, use_meaning=True):
        filters = filters or {}
        words = [variants(w) for w in TOKEN.findall(normalize(query))]
        meaning = self.meaning_scores(query) if (words and use_meaning) else None
        if meaning:
            values = list(meaning.values())
            mean = sum(values) / len(values)
            std = (sum((v - mean) ** 2 for v in values) / len(values)) ** 0.5 or 1e-9
        out = []
        for idea in self.ideas:
            if not self._passes(idea, filters):
                continue
            score, how = 1.0, "filter"
            if words:
                total, all_found = 0, True
                for alts in words:
                    best = 0
                    for w in alts:
                        if w in idea["_t"]:
                            best = max(best, 6)
                        elif w in idea["_g"]:
                            best = max(best, 3)
                        elif w in idea["_s"]:
                            best = max(best, 1)
                    if not best:
                        all_found = False
                        break
                    total += best
                score = 0.5 + 0.5 * total / (6 * len(words)) if all_found else 0.0
                how = "words"
                if meaning:
                    cos = meaning[idea["id"]]
                    if not all_found:
                        if cos < 0.35 or (cos - mean) / std < 2.0:
                            continue
                        how = "meaning"
                    else:
                        how = "words+meaning"
                    score += max(0.0, min(1.0, (cos - 0.15) / 0.45))
                elif not all_found:
                    continue
            # Real pains (ideas born from real complaints) rank a little higher.
            out.append((score + idea.get("depth", 0) / 1000 + (0.2 if idea.get("pain") else 0), how, idea))
        out.sort(key=lambda x: -x[0])
        return out[:limit], len(out)

    def rank_loose(self, text, filters):
        """Every idea that passes the filters, ranked by how close it is to the text.

        Unlike search(), no word is required: the closeness in meaning (when the model
        is available) plus the share of the text's words that the idea holds.
        """
        words = [variants(w) for w in TOKEN.findall(normalize(text))]
        meaning = self.meaning_scores(text) if words else None
        out = []
        for idea in self.ideas:
            if not self._passes(idea, filters):
                continue
            hit = sum(1 for alts in words if any(w in idea["_w"] for w in alts))
            score = 0.5 * hit / len(words) if words else 0.0
            how = "words" if hit else "filter"
            if meaning:
                cos = meaning[idea["id"]]
                score += max(0.0, min(1.0, (cos - 0.15) / 0.45)) * 2.0
                if cos >= 0.35:
                    how = "meaning" if not hit else "words+meaning"
            out.append((score, how, idea))
        out.sort(key=lambda x: -x[0])
        return out, len(out)

    def _passes(self, idea, f):
        if f.get("only_pain") and not idea.get("pain"):
            return False
        if f.get("world") and idea.get("world") != f["world"]:
            return False
        for key in ("domain", "size", "level", "platform"):
            if f.get(key) and idea.get(key) != f[key]:
                return False
        if f.get("se_area") and f["se_area"] not in idea["se_areas"]:
            return False
        if f.get("tag") and normalize(f["tag"]) not in {normalize(t) for t in idea.get("tags", [])}:
            return False
        if f.get("tech") and normalize(f["tech"]) not in {normalize(t) for t in idea["tech"]}:
            return False
        if f.get("max_team") and idea["team"] > int(f["max_team"]):
            return False
        if f.get("min_detail") and idea.get("depth", 0) < int(f["min_detail"]):
            return False
        if f.get("everyday"):
            everyday = {w["key"] for w in self.worlds if w.get("everyday")}
            if idea.get("world") not in everyday:
                return False
        return True

    def brief(self, idea, how=None):
        out = {k: idea[k] for k in ("id", "title", "tagline", "domain", "size", "level", "team", "platform")}
        out["world"] = idea.get("world")
        out["world_he"] = self.world_name.get(idea.get("world"), "")
        out["detail"] = idea.get("depth", 0)
        out["tags"] = idea.get("tags", [])[:5]
        if idea.get("pain"):
            p = idea["pain"]
            out["pain"] = {"summary": p["summary"], "who": p["who"], "count": p["count"],
                           "sources": [s["url"] for s in p["sources"]]}
        if how:
            out["matched_by"] = how
        out["url"] = (self.source or "") + "#/idea/" + idea["id"]
        return out


# ---------------------------------------------------------------- tools

FILTER_PROPS = {
    "world": {"type": "string", "description": "Content world key: home, money, care, community, learning, culture, outdoors, work, tech"},
    "domain": {"type": "string", "description": "Taxonomy domain, e.g. elderly-care, family-home (see list_facets)"},
    "se_area": {"type": "string", "description": "Software-engineering area, e.g. nlp, geospatial"},
    "platform": {"type": "string", "description": "e.g. web-app, mobile-web/PWA, cli, chatbot"},
    "size": {"type": "string", "enum": list(SIZES), "description": "S ≤ 1 week, M ≤ 2 weeks, L ≤ 1 month"},
    "level": {"type": "string", "enum": list(LEVELS)},
    "max_team": {"type": "integer", "minimum": 1, "maximum": 4},
    "tag": {"type": "string", "description": "A Hebrew tag, e.g. קשישים, חיסכון"},
    "tech": {"type": "string", "description": "A technology, e.g. React, SQLite"},
    "min_detail": {"type": "integer", "minimum": 0, "maximum": 100, "description": "How fully the idea is described; 60+ = detailed"},
    "everyday": {"type": "boolean", "description": "Only worlds that serve a private person in daily life"},
    "only_pain": {"type": "boolean", "description": "Only 'real pains' (כאבים אמיתיים): ideas born from real user complaints, "
                  "with a `pain` record (summary, who, count of complaints, source links)"},
}

TOOLS = [
    {
        "name": "search_ideas",
        "title": "Search project ideas",
        "description": "Search the Hebrew catalog of software project ideas by words and (when available) by meaning. "
                       "Queries may be Hebrew or English. Combine with filters. Returns short records; call get_idea for the full text.",
        "inputSchema": {"type": "object", "properties": dict(
            query={"type": "string", "description": "Free text, e.g. 'עזרה לקשישים' or 'saving electricity at home'"},
            limit={"type": "integer", "minimum": 1, "maximum": 50, "default": 10}, **FILTER_PROPS)},
        "annotations": {"readOnlyHint": True, "openWorldHint": False},
    },
    {
        "name": "get_idea",
        "title": "Read one idea",
        "description": "The full idea: problem, solution, first version (mvp), extensions, integrations, demo, tags, close ideas and bridges to other worlds, "
                       "and for a real pain the `pain` record (the complaint, who has it, how many complaints, source links).",
        "inputSchema": {"type": "object", "required": ["id"], "properties": {
            "id": {"type": "string"},
            "format": {"type": "string", "enum": ["json", "markdown"], "default": "markdown"}}},
        "annotations": {"readOnlyHint": True},
    },
    {
        "name": "recommend_ideas",
        "title": "Recommend ideas for a person",
        "description": "Pick ideas for a student or a team: who they want to help, how much time, level, team size, interests. "
                       "Returns ranked ideas with the reasons each one fits. Real pains (ideas born from real complaints) and detailed ideas rank higher.",
        "inputSchema": {"type": "object", "properties": {
            "help_whom": {"type": "string", "description": "Who the project should serve, in plain words, e.g. 'my grandmother who lives alone'"},
            "interests": {"type": "array", "items": {"type": "string"}},
            "size": {"type": "string", "enum": list(SIZES)},
            "level": {"type": "string", "enum": list(LEVELS)},
            "team": {"type": "integer", "minimum": 1, "maximum": 4},
            "world": FILTER_PROPS["world"],
            "only_pain": FILTER_PROPS["only_pain"],
            "limit": {"type": "integer", "minimum": 1, "maximum": 20, "default": 6}}},
        "annotations": {"readOnlyHint": True},
    },
    {
        "name": "related_ideas",
        "title": "Close ideas and cross-world bridges",
        "description": "For one idea: the closest ideas in meaning, and 'bridges' – close ideas from other content worlds.",
        "inputSchema": {"type": "object", "required": ["id"], "properties": {"id": {"type": "string"}}},
        "annotations": {"readOnlyHint": True},
    },
    {
        "name": "explore_world",
        "title": "Explore a content world",
        "description": "One content world: its domains, common tags, most detailed ideas, and which other worlds it links to most.",
        "inputSchema": {"type": "object", "required": ["world"], "properties": {"world": FILTER_PROPS["world"],
                        "limit": {"type": "integer", "minimum": 1, "maximum": 50, "default": 12}}},
        "annotations": {"readOnlyHint": True},
    },
    {
        "name": "list_facets",
        "title": "List filter values",
        "description": "All filter values with counts: worlds, domains, se_areas, platforms, sizes, levels and the common tags and technologies.",
        "inputSchema": {"type": "object", "properties": {}},
        "annotations": {"readOnlyHint": True},
    },
    {
        "name": "random_idea",
        "title": "A random idea",
        "description": "One random idea that passes the filters.",
        "inputSchema": {"type": "object", "properties": dict(FILTER_PROPS)},
        "annotations": {"readOnlyHint": True},
    },
]


def counts(ideas, key):
    out = {}
    for i in ideas:
        values = i[key] if isinstance(i.get(key), list) else [i.get(key)]
        for v in values:
            out[v] = out.get(v, 0) + 1
    return dict(sorted(out.items(), key=lambda kv: -kv[1]))


def markdown(cat, idea):
    link = lambda ids: "\n".join(
        f"- {cat.by_id[i]['title']} (`{i}`, {cat.world_name.get(cat.by_id[i].get('world'), '')})" for i in ids if i in cat.by_id)
    bullets = lambda xs: "\n".join(f"- {x}" for x in xs) or "-"
    pain = idea.get("pain")
    pain_md = (f"## הכאב (כאב אמיתי)\n{pain['summary']}\n\nמי: {pain['who']} · עלה ב־{pain['count']} תלונות\n"
               + "".join(f"- [{s['title']}]({s['url']}) ({s['site']})\n" for s in pain["sources"]) + "\n") if pain else ""
    return (f"# {idea['title']}\n`{idea['id']}` · {cat.world_name.get(idea.get('world'), '')} · {idea['domain']}\n\n"
            f"> {idea['tagline']}\n\n"
            f"size {idea['size']} · level {idea['level']} · team {idea['team']} · platform {idea['platform']} · "
            f"se_areas {', '.join(idea['se_areas'])} · detail {idea.get('depth', 0)}\n"
            f"tech: {', '.join(idea['tech'])}\ntags: {', '.join(idea.get('tags', []))}\n\n"
            f"{pain_md}## הבעיה\n{idea['problem']}\n\n## מה התוכנה עושה\n{idea['solution']}\n\n"
            f"## הגרסה הראשונה\n{bullets(idea['mvp'])}\n\n## מה מעניין כאן\n{idea['wow']}\n\n"
            f"## למי זה עוזר\n{idea['value']}\n\n## איך אפשר להמשיך\n{bullets(idea['extensions'])}\n\n"
            f"## חיבורים לשירותים קיימים\n{bullets(idea['integrations'])}\n\n"
            f"## רעיונות קרובים\n{link(idea.get('near', []))}\n\n## גשרים לעולמות אחרים\n{link(idea.get('bridges', []))}\n")


def call_tool(cat, name, args):
    filters = {k: args[k] for k in FILTER_PROPS if args.get(k) not in (None, "")}
    if name == "search_ideas":
        hits, total = cat.search(args.get("query", ""), filters, int(args.get("limit", 10)))
        return {"total": total, "search_by_meaning": cat.semantic is not None,
                "ideas": [cat.brief(i, how) for _, how, i in hits]}
    if name == "get_idea":
        idea = cat.by_id.get(args.get("id", ""))
        if not idea:
            raise ToolError(f"no idea with id {args.get('id')!r}; use search_ideas to find ids")
        if args.get("format") == "json":
            return {k: v for k, v in idea.items() if not k.startswith("_")}
        return markdown(cat, idea)
    if name == "recommend_ideas":
        text = " ".join([args.get("help_whom", "")] + list(args.get("interests") or [])).strip()
        f = {k: args[k] for k in ("size", "level", "world", "only_pain") if args.get(k)}
        if args.get("team"):
            f["max_team"] = args["team"]
        hits, total = cat.rank_loose(text, f)
        team = args.get("team")
        ranked = sorted(hits, key=lambda x: -(x[0] * 100 + x[2].get("depth", 0) + (5 if team and x[2]["team"] == team else 0)
                                              + (25 if x[2].get("pain") else 0)))
        out = []
        for score, how, idea in ranked[: int(args.get("limit", 6))]:
            why = []
            if idea.get("pain"):
                why.append(f"a real pain: born from {idea['pain']['count']} real complaints of {idea['pain']['who']}")
            if text and how != "filter":
                why.append("close in meaning to the request" if how == "meaning" else "matches the words of the request")
            for k in ("size", "level", "world"):
                if args.get(k):
                    why.append(f"{k} = {idea.get(k)}")
            if team:
                why.append(f"team of {idea['team']} (≤ {team})")
            if idea.get("depth", 0) >= RICH:
                why.append("described in detail")
            out.append(dict(cat.brief(idea, how), why=why, value=idea["value"]))
        return {"candidates": total, "ideas": out}
    if name == "related_ideas":
        idea = cat.by_id.get(args.get("id", ""))
        if not idea:
            raise ToolError(f"no idea with id {args.get('id')!r}")
        return {"idea": cat.brief(idea),
                "near": [cat.brief(cat.by_id[i]) for i in idea.get("near", []) if i in cat.by_id],
                "bridges": [dict(cat.brief(cat.by_id[i]), shared_tags=sorted(set(cat.by_id[i].get("tags", [])) & set(idea.get("tags", []))))
                            for i in idea.get("bridges", []) if i in cat.by_id]}
    if name == "explore_world":
        key = args.get("world")
        world = next((w for w in cat.worlds if w["key"] == key), None)
        if not world:
            raise ToolError(f"unknown world {key!r}; worlds: {', '.join(w['key'] for w in cat.worlds)}")
        members = [i for i in cat.ideas if i.get("world") == key]
        links = {}
        for i in members:
            for b in i.get("bridges", []):
                w = cat.by_id.get(b, {}).get("world")
                if w:
                    links[w] = links.get(w, 0) + 1
        top = sorted(members, key=lambda i: -i.get("depth", 0))[: int(args.get("limit", 12))]
        return {"world": world, "count": len(members), "domains": counts(members, "domain"),
                "top_tags": dict(list(counts(members, "tags").items())[:25]),
                "links_to_worlds": dict(sorted(links.items(), key=lambda kv: -kv[1])),
                "most_detailed": [cat.brief(i) for i in top]}
    if name == "list_facets":
        ideas = cat.ideas
        return {"count": len(ideas), "pain": sum(1 for i in ideas if i.get("pain")),
                "worlds": [dict(w, count=sum(1 for i in ideas if i.get("world") == w["key"])) for w in cat.worlds],
                "domain": counts(ideas, "domain"), "se_areas": counts(ideas, "se_areas"), "platform": counts(ideas, "platform"),
                "size": counts(ideas, "size"), "level": counts(ideas, "level"), "team": counts(ideas, "team"),
                "tags": dict(list(counts(ideas, "tags").items())[:120]), "tech": dict(list(counts(ideas, "tech").items())[:80])}
    if name == "random_idea":
        pool = [i for i in cat.ideas if cat._passes(i, filters)]
        if not pool:
            raise ToolError("no idea passes these filters")
        return markdown(cat, random.choice(pool))
    raise ToolError(f"unknown tool {name!r}")


class ToolError(Exception):
    pass


PROMPTS = [{
    "name": "choose_project",
    "title": "Help me choose a project",
    "description": "Interview the user briefly, then recommend ideas from the catalog.",
    "arguments": [{"name": "about_me", "description": "Anything the user already said about themselves", "required": False}],
}]


# ---------------------------------------------------------------- JSON-RPC

class Server:
    def __init__(self, source=None):
        self.source = source
        self._cat = None

    @property
    def cat(self):
        if self._cat is None:
            self._cat = Catalog(self.source)
            log(f"catalog loaded: {len(self._cat.ideas)} ideas")
        return self._cat

    def handle(self, msg):
        """Return the reply for one JSON-RPC message, or None for a notification."""
        method, mid, params = msg.get("method"), msg.get("id"), msg.get("params") or {}
        if mid is None:
            return None
        try:
            result = self.dispatch(method, params)
            return {"jsonrpc": "2.0", "id": mid, "result": result}
        except KeyError as exc:
            return {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"method not found: {exc}"}}
        except Exception as exc:  # report, never crash the server
            return {"jsonrpc": "2.0", "id": mid, "error": {"code": -32603, "message": f"{type(exc).__name__}: {exc}"}}

    def dispatch(self, method, params):
        if method == "initialize":
            asked = params.get("protocolVersion")
            return {"protocolVersion": asked if asked in (PROTOCOL, "2025-03-26", "2024-11-05") else PROTOCOL,
                    "capabilities": {"tools": {"listChanged": False}, "resources": {"listChanged": False}, "prompts": {"listChanged": False}},
                    "serverInfo": SERVER_INFO,
                    "instructions": "Hebrew catalog of software project ideas that serve real people. Use recommend_ideas to pick "
                                    "ideas for a person, search_ideas for a topic, get_idea for the full text, related_ideas for "
                                    "close ideas and cross-world bridges. Ideas are in Hebrew; answer in the user's language."}
        if method == "ping":
            return {}
        if method == "tools/list":
            return {"tools": TOOLS}
        if method == "tools/call":
            try:
                out = call_tool(self.cat, params.get("name"), params.get("arguments") or {})
            except ToolError as exc:
                return {"content": [{"type": "text", "text": str(exc)}], "isError": True}
            if isinstance(out, str):
                return {"content": [{"type": "text", "text": out}]}
            return {"content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False, indent=1)}], "structuredContent": out}
        if method == "resources/list":
            return {"resources": [{"uri": "ideas://catalog", "name": "catalog", "title": "תיאור הקטלוג",
                                   "mimeType": "application/json", "description": "Worlds, facets and counts"}]}
        if method == "resources/templates/list":
            return {"resourceTemplates": [{"uriTemplate": "ideas://idea/{id}", "name": "idea", "mimeType": "text/markdown",
                                           "description": "One idea as Markdown"}]}
        if method == "resources/read":
            uri = params.get("uri", "")
            if uri == "ideas://catalog":
                text = json.dumps(call_tool(self.cat, "list_facets", {}), ensure_ascii=False)
                return {"contents": [{"uri": uri, "mimeType": "application/json", "text": text}]}
            if uri.startswith("ideas://idea/"):
                idea = self.cat.by_id.get(uri.rsplit("/", 1)[-1])
                if idea:
                    return {"contents": [{"uri": uri, "mimeType": "text/markdown", "text": markdown(self.cat, idea)}]}
            raise ValueError(f"unknown resource {uri}")
        if method == "prompts/list":
            return {"prompts": PROMPTS}
        if method == "prompts/get":
            about = (params.get("arguments") or {}).get("about_me", "")
            text = ("Help me choose a software project from the 'project-ideas' catalog. Ask me at most three short questions "
                    "(whom I want to help, how much time I have, my level and team), then call recommend_ideas, and show "
                    "3-5 ideas with one line each on why they fit. Offer get_idea for the one I pick.")
            if about:
                text += f"\nWhat I already told you: {about}"
            return {"messages": [{"role": "user", "content": {"type": "text", "text": text}}]}
        raise KeyError(method)


def run_stdio(server):
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            reply = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "parse error"}}
        else:
            if isinstance(msg, list):
                reply = [r for r in (server.handle(m) for m in msg) if r] or None
            else:
                reply = server.handle(msg)
        if reply is not None:
            sys.stdout.write(json.dumps(reply, ensure_ascii=False) + "\n")
            sys.stdout.flush()


def run_http(server, port, host):
    class Handler(BaseHTTPRequestHandler):
        def _send(self, code, body=None, headers=None):
            data = json.dumps(body, ensure_ascii=False).encode("utf-8") if body is not None else b""
            self.send_response(code)
            for k, v in (headers or {}).items():
                self.send_header(k, v)
            if body is not None:
                self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_POST(self):
            if self.path.rstrip("/") != "/mcp":
                return self._send(404, {"error": "use /mcp"})
            # Only local pages may call a server on this machine (DNS-rebinding guard).
            origin = self.headers.get("Origin")
            if origin and not re.match(r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$", origin):
                return self._send(403, {"error": "origin not allowed"})
            length = int(self.headers.get("Content-Length") or 0)
            try:
                msg = json.loads(self.rfile.read(length).decode("utf-8"))
            except json.JSONDecodeError:
                return self._send(400, {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "parse error"}})
            reply = [r for r in (server.handle(m) for m in msg) if r] if isinstance(msg, list) else server.handle(msg)
            if not reply:
                return self._send(202)
            self._send(200, reply)

        def do_GET(self):
            self._send(405, {"error": "this server answers POST /mcp with JSON; no event stream"}, {"Allow": "POST"})

        def log_message(self, fmt, *args):
            log("http:", fmt % args)

    httpd = ThreadingHTTPServer((host, port), Handler)
    log(f"MCP over HTTP at http://{host}:{port}/mcp")
    httpd.serve_forever()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", help="URL of the published site; default: site/data of this repository")
    ap.add_argument("--http", type=int, metavar="PORT", help="serve MCP over HTTP on this port instead of stdio")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--no-meaning", action="store_true", help="search by words only")
    args = ap.parse_args()
    server = Server(args.source)
    if args.no_meaning:
        server.cat.semantic_error = "disabled by --no-meaning"
    if args.http:
        run_http(server, args.http, args.host)
    else:
        run_stdio(server)


if __name__ == "__main__":
    main()
