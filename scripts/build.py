#!/usr/bin/env python3
"""Build the site data from ideas/*.jsonl.

Writes site/data/ideas.json (every valid idea in full), site/data/index.json
(the compact records that the catalog grid and the search use) and
site/data/stats.json (distributions and the domain x se_area matrix).
Ideas that break the contract are left out, so one bad line never breaks the site.

Each idea gets a `tags` list: its free `interests` mapped through docs/tags.json,
plus the tags that the file derives from the domain, the se_areas and the tech.

When the numpy and onnxruntime packages are installed, the build also writes
site/data/embeddings.bin: one vector per idea for the semantic search. Without
them the build still succeeds and the site searches by words only.

  python3 scripts/build.py [--no-semantic | --require-semantic]
"""
import json
import re
import sys
from collections import Counter
from datetime import datetime, timezone

from ideas_lib import ROOT, LEVELS, SIZES, TagMapper, check_idea, load_taxonomy, normalize, read_ideas

OUT = ROOT / "site" / "data"
SEARCH_FIELDS = ("title", "tagline", "problem", "solution", "wow", "value")
SEARCH_LISTS = ("tech", "interests", "tags", "mvp", "extensions", "integrations")
LABELS_JS = ROOT / "site" / "js" / "labels.js"


def search_blob(idea):
    parts = [idea[f] for f in SEARCH_FIELDS]
    for name in SEARCH_LISTS:
        parts += idea[name]
    parts.append(idea["id"])
    if idea.get("pain"):
        parts += [idea["pain"]["summary"], idea["pain"]["who"]]
    return normalize(" ".join(parts))


def index_record(idea):
    rec = {
        "w": idea["world"],
        "b": idea["bridges"],
        "r": idea["near"],
        "d": idea["depth"],
        "id": idea["id"],
        "title": idea["title"],
        "tagline": idea["tagline"],
        "domain": idea["domain"],
        "se_areas": idea["se_areas"],
        "platform": idea["platform"],
        "tech": idea["tech"],
        "interests": idea["interests"],
        "tags": idea["tags"],
        "size": idea["size"],
        "level": idea["level"],
        "team": idea["team"],
        "s": search_blob(idea),
        # The first screen is enough to draw the card thumbnail without the full file.
        "thumb": {"frame": idea["demo"]["frame"], "screen": idea["demo"]["screens"][0]},
    }
    if idea.get("pain"):
        # Compact: the badge, the sort and the short line need these; the sources stay in the full file.
        p = idea["pain"]
        rec["p"] = {"s": p["summary"], "w": p["who"], "c": p["count"]}
    return rec


def write_json(name, data):
    path = OUT / name
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return path.stat().st_size


def domain_labels():
    """Read the Hebrew domain names from site/js/labels.js, the one place that holds them."""
    text = LABELS_JS.read_text(encoding="utf-8")
    block = text.split("export const DOMAINS = {", 1)[1].split("};", 1)[0]
    return dict(re.findall(r"'([^']+)':\s*'([^']+)'", block))


def write_embeddings(ideas):
    """Write one int8 vector per idea, in the order of index.json.

    Return (the index.json entry, the float vectors), or (None, None) without the model.
    """
    target = OUT / "embeddings.bin"
    try:
        import numpy as np
        from semantic_lib import DIM, MODEL_ONNX, VOCAB_JSON, Embedder, passage_text
        embedder = Embedder()
    except Exception as exc:  # a missing package or model must not stop the build
        target.unlink(missing_ok=True)
        print(f"  semantic search: skipped ({type(exc).__name__}: {exc}). "
              "Install numpy and onnxruntime to build it.")
        return None, None
    labels = domain_labels()
    texts = [passage_text(i, i["tags"], labels.get(i["domain"], "")) for i in ideas]
    vectors = embedder.embed(texts)
    target.write_bytes(np.clip(np.rint(vectors * 127), -127, 127).astype(np.int8).tobytes())
    print(f"  site/data/embeddings.bin: {target.stat().st_size / 1024:.0f} KB ({len(ideas)} x {DIM})")
    # The site shows the download size before it loads the model, and uses it for the progress bar.
    extra = sum(f.stat().st_size for f in (ROOT / "site" / "vendor" / "ort").glob("*") if f.is_file())
    model_bytes = MODEL_ONNX.stat().st_size
    return {"file": "embeddings.bin", "dim": DIM, "count": len(ideas), "scale": 127,
            "model": MODEL_ONNX.name, "model_bytes": model_bytes,
            "download_bytes": model_bytes + extra + VOCAB_JSON.stat().st_size + target.stat().st_size}, vectors


WORLDS_JSON = ROOT / "docs" / "worlds.json"
BRIDGES = 3          # links to ideas of other worlds, per idea
NEAR = 4             # closest ideas in any world, per idea


def load_worlds():
    return json.loads(WORLDS_JSON.read_text(encoding="utf-8"))["worlds"]


def depth_score(idea):
    """How fully the idea is described: the length of its main texts and lists, 0-100.

    Thin ideas (one short problem line, one small feature) score about 35; the
    detailed ones about 75 and up. The site can rank by it and mark the detailed ideas.
    """
    chars = sum(len(idea[f]) for f in ("problem", "solution", "wow", "value"))
    chars += sum(len(t) for t in idea["mvp"]) + sum(len(t) for t in idea["extensions"])
    return max(0, min(100, round(chars / 16)))


def _bag(idea):
    return set(idea["tags"]) | {t.lower() for t in idea["tech"]} | set(idea["se_areas"])


def link_ideas(ideas, vectors):
    """Give every idea `near` (closest ideas, any world) and `bridges` (closest ideas of other worlds).

    With the model vectors closeness is the cosine of the vectors; without them it is
    the overlap of tags, technologies and se_areas. The bridges come from different
    worlds when possible, so each idea opens doors to several other worlds.
    """
    n = len(ideas)
    if vectors is not None:
        import numpy as np
        sims = vectors @ vectors.T
        np.fill_diagonal(sims, -1)
        orders = np.argsort(-sims, axis=1)[:, :160]
        ranked = [[int(j) for j in row] for row in orders]
    else:
        bags = [_bag(i) for i in ideas]
        ranked = []
        for a in range(n):
            scores = sorted(((len(bags[a] & bags[b]) / (len(bags[a] | bags[b]) or 1), b)
                             for b in range(n) if b != a), reverse=True)[:160]
            ranked.append([b for _, b in scores])
    for a, idea in enumerate(ideas):
        idea["near"] = [ideas[b]["id"] for b in ranked[a][:NEAR]]
        picked, seen_worlds = [], set()
        for b in ranked[a]:
            w = ideas[b]["world"]
            if w == idea["world"] or w in seen_worlds:
                continue
            picked.append(ideas[b]["id"])
            seen_worlds.add(w)
            if len(picked) == BRIDGES:
                break
        idea["bridges"] = picked


def world_links(ideas, worlds):
    keys = [w["key"] for w in worlds]
    at = {k: n for n, k in enumerate(keys)}
    world_by_id = {i["id"]: i["world"] for i in ideas}
    grid = [[0] * len(keys) for _ in keys]
    for idea in ideas:
        for other in idea["bridges"]:
            grid[at[idea["world"]]][at[world_by_id[other]]] += 1
    return grid


def pain_markdown(pain):
    if not pain:
        return ""
    srcs = "\n".join(f"- [{s['title']}]({s['url']}) ({s['site']})" for s in pain["sources"])
    return f"""
## הכאב (כאב אמיתי)
{pain['summary']}

מי: {pain['who']} · עלה ב־{pain['count']} תלונות

מקורות:
{srcs}
"""


def idea_markdown(idea, titles, world_names, domain_names):
    """One idea as Markdown, for language models and agents."""
    line = lambda items: "\n".join(f"- {t}" for t in items)
    links = lambda ids: "\n".join(f"- [{titles[i]}](./{i}.md) (`{i}`)" for i in ids)
    return f"""# {idea['title']}

`{idea['id']}` · {world_names[idea['world']]} · {domain_names.get(idea['domain'], idea['domain'])}

> {idea['tagline']}

size: {idea['size']} · level: {idea['level']} · team: {idea['team']} · platform: {idea['platform']} · se_areas: {', '.join(idea['se_areas'])}
tech: {', '.join(idea['tech'])}
tags: {', '.join(idea['tags'])}{chr(10) + 'pain: yes (real complaints)' if idea.get('pain') else ''}
{pain_markdown(idea.get('pain'))}
## הבעיה
{idea['problem']}

## מה התוכנה עושה
{idea['solution']}

## הגרסה הראשונה
{line(idea['mvp'])}

## מה מעניין כאן
{idea['wow']}

## למי זה עוזר
{idea['value']}

## איך אפשר להמשיך
{line(idea['extensions'])}

## חיבורים לשירותים קיימים
{line(idea['integrations']) or '-'}

## רעיונות קרובים
{links(idea['near'])}

## גשרים לעולמות אחרים
{links(idea['bridges'])}
"""


def write_agent_files(ideas, worlds, stats):
    """Files for agents and language models: one JSON and one Markdown file per idea,
    the whole catalog as JSON Lines and as one text file, and a catalog description."""
    api = OUT / "api"
    folder = api / "ideas"
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.glob("*"):
        old.unlink()
    titles = {i["id"]: i["title"] for i in ideas}
    world_names = {w["key"]: w["he"] for w in worlds}
    domain_names = domain_labels()
    total = 0
    with (OUT / "ideas.jsonl").open("w", encoding="utf-8") as jl, \
            (OUT / "llms-full.txt").open("w", encoding="utf-8") as full:
        full.write(f"# כרטסת רעיונות: כל {len(ideas)} הרעיונות\n\n")
        for idea in ideas:
            md = idea_markdown(idea, titles, world_names, domain_names)
            record = dict(idea, url=f"#/idea/{idea['id']}", markdown=f"api/ideas/{idea['id']}.md")
            (folder / f"{idea['id']}.json").write_text(json.dumps(record, ensure_ascii=False), encoding="utf-8")
            (folder / f"{idea['id']}.md").write_text(md, encoding="utf-8")
            jl.write(json.dumps(idea, ensure_ascii=False) + "\n")
            full.write(md.replace("](./", "](api/ideas/") + "\n---\n\n")
            total += 2
    catalog = {
        "name": "כרטסת רעיונות",
        "description": "Hebrew catalog of software project ideas. Each idea serves a real person and fits one month of work.",
        "count": len(ideas),
        "generated": stats["generated"],
        "fields": "docs/CONTRACT.md plus: tags, world, depth (0-100), near (ids), bridges (ids in other worlds). "
                  "Optional `pain` {summary, who, count, sources[{url,title,site}]}: the idea was born from real user complaints.",
        "pain_count": stats["pain"],
        "files": {
            "index": "data/index.json",
            "all_ideas_json": "data/ideas.json",
            "all_ideas_jsonl": "data/ideas.jsonl",
            "all_ideas_text": "data/llms-full.txt",
            "one_idea_json": "data/api/ideas/{id}.json",
            "one_idea_markdown": "data/api/ideas/{id}.md",
            "stats": "data/stats.json",
        },
        "site_links": {
            "idea": "#/idea/{id}",
            "search": "#/?q={text}",
            "filter": "#/?pain=yes&tag={tag}&domain={domain}&area={se_area}&platform={platform}&size=S|M|L&level={level}&world={world}",
            "ux": "?ux=catalog|guide|worlds|deck|table",
        },
        "worlds": [dict(w, count=stats["by_world"][w["key"]]) for w in worlds],
        "taxonomy": stats["taxonomy"],
        "tags": stats["tags"][:300],
        "mcp": "mcp/server.py in the repository: python3 mcp/server.py (stdio) or --http 8765",
    }
    (api / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=1), encoding="utf-8")
    return f"{total + 1} files in site/data/api/, site/data/ideas.jsonl, site/data/llms-full.txt"


def main():
    taxonomy = load_taxonomy()
    mapper = TagMapper()
    ideas, seen, skipped = [], set(), 0
    for path, line, idea, parse_error in read_ideas():
        if parse_error:
            skipped += 1
            continue
        errors, _ = check_idea(idea, taxonomy)
        if errors or idea["id"] in seen:
            skipped += 1
            continue
        seen.add(idea["id"])
        # A copy, so the derived field never reaches a file in ideas/.
        idea = dict(idea)
        idea["tags"] = mapper.tags_for(idea)[0]
        ideas.append(idea)

    ideas.sort(key=lambda i: i["id"])
    worlds = load_worlds()
    world_of = {d: w["key"] for w in worlds for d in w["domains"]}
    for idea in ideas:
        idea["world"] = world_of.get(idea["domain"], "tech")
        idea["depth"] = depth_score(idea)
    OUT.mkdir(parents=True, exist_ok=True)
    semantic, vectors = (None, None) if "--no-semantic" in sys.argv else write_embeddings(ideas)
    link_ideas(ideas, vectors)

    by = {name: Counter() for name in
          ("domain", "se_area", "platform", "size", "level", "team", "tech", "interest", "tag", "frame")}
    matrix = Counter()
    for idea in ideas:
        by["domain"][idea["domain"]] += 1
        by["platform"][idea["platform"]] += 1
        by["size"][idea["size"]] += 1
        by["level"][idea["level"]] += 1
        by["team"][str(idea["team"])] += 1
        by["frame"][idea["demo"]["frame"]] += 1
        for area in idea["se_areas"]:
            by["se_area"][area] += 1
            matrix[(idea["domain"], area)] += 1
        for tech in set(idea["tech"]):
            by["tech"][tech] += 1
        for tag in set(idea["interests"]):
            by["interest"][tag] += 1
        for tag in idea["tags"]:
            by["tag"][tag] += 1

    def full(counter, keys):
        return {k: counter.get(k, 0) for k in keys}

    stats = {
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "total": len(ideas),
        "pain": sum(1 for i in ideas if i.get("pain")),
        "skipped": skipped,
        "taxonomy": taxonomy,
        "by_domain": full(by["domain"], taxonomy["domains"]),
        "by_se_area": full(by["se_area"], taxonomy["se_areas"]),
        "by_platform": full(by["platform"], taxonomy["platforms"]),
        "by_size": full(by["size"], SIZES),
        "by_level": full(by["level"], LEVELS),
        "by_team": full(by["team"], ("1", "2", "3", "4")),
        "by_frame": dict(by["frame"]),
        "top_tech": by["tech"].most_common(60),
        "top_interests": by["interest"].most_common(60),
        "tags": by["tag"].most_common(),
        "unmapped_interests": len(mapper.unmapped),
        "matrix": [[matrix.get((d, a), 0) for a in taxonomy["se_areas"]] for d in taxonomy["domains"]],
        "worlds": worlds,
        "by_world": {w["key"]: sum(1 for i in ideas if i["world"] == w["key"]) for w in worlds},
        # How many bridges lead from world A (row) to world B (column), in the order of "worlds".
        "world_links": world_links(ideas, worlds),
    }

    OUT.mkdir(parents=True, exist_ok=True)
    sizes = {
        "ideas.json": write_json("ideas.json", {"count": len(ideas), "ideas": ideas}),
        "stats.json": write_json("stats.json", stats),
    }
    print(f"built {len(ideas)} ideas ({skipped} lines skipped; run scripts/validate.py for details)")
    if semantic is None:
        (OUT / "embeddings.bin").unlink(missing_ok=True)
        if "--require-semantic" in sys.argv:
            # The publish workflow uses this flag, so the public site never loses the semantic search silently.
            print("error: --require-semantic was given, and the idea vectors were not built")
            return 1
    sizes["index.json"] = write_json("index.json", {
        "count": len(ideas),
        "ideas": [index_record(i) for i in ideas],
        # Old links and typed spellings: the key form of a synonym -> its tag.
        "tag_alias": mapper.aliases(),
        "worlds": [{k: w[k] for k in ("key", "he", "en", "everyday", "domains")} for w in worlds],
        "semantic": semantic,
    })
    for name, size in sizes.items():
        print(f"  site/data/{name}: {size / 1024:.0f} KB")
    print(f"  agent files: {write_agent_files(ideas, worlds, stats)}")
    print(f"  tags: {len(by['tag'])} ({len(mapper.unmapped)} interests are not in docs/tags.json; "
          "see scripts/tags_report.py)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
