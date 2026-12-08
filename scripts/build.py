#!/usr/bin/env python3
"""Build the site data from ideas/*.jsonl.

Writes site/data/ideas.json (every valid idea in full), site/data/index.json
(the compact records that the catalog grid and the search use) and
site/data/stats.json (distributions and the domain x se_area matrix).
Ideas that break the contract are left out, so one bad line never breaks the site.
"""
import json
import sys
from collections import Counter
from datetime import datetime, timezone

from ideas_lib import ROOT, LEVELS, SIZES, check_idea, load_taxonomy, normalize, read_ideas

OUT = ROOT / "site" / "data"
SEARCH_FIELDS = ("title", "tagline", "problem", "solution", "wow", "value")
SEARCH_LISTS = ("tech", "interests", "mvp", "extensions", "integrations")


def search_blob(idea):
    parts = [idea[f] for f in SEARCH_FIELDS]
    for name in SEARCH_LISTS:
        parts += idea[name]
    parts.append(idea["id"])
    return normalize(" ".join(parts))


def index_record(idea):
    return {
        "id": idea["id"],
        "title": idea["title"],
        "tagline": idea["tagline"],
        "domain": idea["domain"],
        "se_areas": idea["se_areas"],
        "platform": idea["platform"],
        "tech": idea["tech"],
        "interests": idea["interests"],
        "size": idea["size"],
        "level": idea["level"],
        "team": idea["team"],
        "s": search_blob(idea),
        # The first screen is enough to draw the card thumbnail without the full file.
        "thumb": {"frame": idea["demo"]["frame"], "screen": idea["demo"]["screens"][0]},
    }


def write_json(name, data):
    path = OUT / name
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return path.stat().st_size


def main():
    taxonomy = load_taxonomy()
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
        ideas.append(idea)

    ideas.sort(key=lambda i: i["id"])
    by = {name: Counter() for name in
          ("domain", "se_area", "platform", "size", "level", "team", "tech", "interest", "frame")}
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

    def full(counter, keys):
        return {k: counter.get(k, 0) for k in keys}

    stats = {
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "total": len(ideas),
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
        "matrix": [[matrix.get((d, a), 0) for a in taxonomy["se_areas"]] for d in taxonomy["domains"]],
    }

    OUT.mkdir(parents=True, exist_ok=True)
    sizes = {
        "ideas.json": write_json("ideas.json", {"count": len(ideas), "ideas": ideas}),
        "index.json": write_json("index.json", {"count": len(ideas), "ideas": [index_record(i) for i in ideas]}),
        "stats.json": write_json("stats.json", stats),
    }
    print(f"built {len(ideas)} ideas ({skipped} lines skipped; run scripts/validate.py for details)")
    for name, size in sizes.items():
        print(f"  site/data/{name}: {size / 1024:.0f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
