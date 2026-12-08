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
        "tags": idea["tags"],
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


def domain_labels():
    """Read the Hebrew domain names from site/js/labels.js, the one place that holds them."""
    text = LABELS_JS.read_text(encoding="utf-8")
    block = text.split("export const DOMAINS = {", 1)[1].split("};", 1)[0]
    return dict(re.findall(r"'([^']+)':\s*'([^']+)'", block))


def write_embeddings(ideas):
    """Write one int8 vector per idea, in the order of index.json. Return the index.json entry."""
    target = OUT / "embeddings.bin"
    try:
        import numpy as np
        from semantic_lib import DIM, MODEL_ONNX, VOCAB_JSON, Embedder, passage_text
        embedder = Embedder()
    except Exception as exc:  # a missing package or model must not stop the build
        target.unlink(missing_ok=True)
        print(f"  semantic search: skipped ({type(exc).__name__}: {exc}). "
              "Install numpy and onnxruntime to build it.")
        return None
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
            "download_bytes": model_bytes + extra + VOCAB_JSON.stat().st_size + target.stat().st_size}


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
    }

    OUT.mkdir(parents=True, exist_ok=True)
    sizes = {
        "ideas.json": write_json("ideas.json", {"count": len(ideas), "ideas": ideas}),
        "stats.json": write_json("stats.json", stats),
    }
    print(f"built {len(ideas)} ideas ({skipped} lines skipped; run scripts/validate.py for details)")
    semantic = None if "--no-semantic" in sys.argv else write_embeddings(ideas)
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
        "semantic": semantic,
    })
    for name, size in sizes.items():
        print(f"  site/data/{name}: {size / 1024:.0f} KB")
    print(f"  tags: {len(by['tag'])} ({len(mapper.unmapped)} interests are not in docs/tags.json; "
          "see scripts/tags_report.py)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
