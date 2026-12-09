#!/usr/bin/env python3
"""Build the data of the archipelago home page (concepts/archipelago-v2).

Reads only the reviewed flagship ideas: ideas/_pilot/flagship-001.jsonl, plus every
ideas/flagship-NNN.jsonl that has a review file ideas/_reviews/flagship-NNN.md.
A batch without a review is not ready, so it stays off the map.

For each idea the script keeps the fields that the page shows and adds `nb`: up to
five related ideas, each with the strongest thing that the two ideas share
(up to two of: an interest tag, a software area, a technology). Rare shared things count more
than common ones, so "React" alone never links two ideas.

  python3 scripts/build_archipelago.py
"""
import json
import math
import re
import sys
from collections import Counter, defaultdict

from ideas_lib import ROOT, TagMapper, check_idea, load_taxonomy

IDEAS = ROOT / "ideas"
OUT = ROOT / "concepts" / "archipelago-v2" / "data" / "ideas.json"
KEEP = ("id", "title", "tagline", "problem", "solution", "wow", "value", "domain", "se_areas",
        "platform", "tech", "interests", "size", "level", "team", "mvp", "demo")
WEIGHT = {"i": 3.0, "a": 1.0, "t": 1.6}      # interest, software area, technology
NEIGHBOURS = 5
SAME_ISLAND_MAX = 3                          # so every idea also links to other islands


def reviewed_files():
    files = [IDEAS / "_pilot" / "flagship-001.jsonl"]
    for f in sorted(IDEAS.glob("flagship-*.jsonl")):
        if (IDEAS / "_reviews" / f"{f.stem}.md").exists():
            files.append(f)
    return files


def tech_key(name):
    key = re.sub(r"\s+", " ", name.strip().lower())
    key = re.sub(r"^google ", "", key)
    # "OR-Tools CP-SAT" and "OR-Tools" are one technology for linking.
    first = key.split(" ")[0]
    return first if len(first) > 3 and " " in key else key


def main():
    taxonomy = load_taxonomy()
    tags = TagMapper()
    ideas, seen, skipped = [], set(), 0
    for f in reviewed_files():
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            idea = json.loads(line)
            errors, _ = check_idea(idea, taxonomy)
            if errors or idea["id"] in seen:
                skipped += 1
                print(f"skip {f.name}:{n} {idea.get('id')}: {errors[:1] or 'duplicate id'}", file=sys.stderr)
                continue
            seen.add(idea["id"])
            ideas.append(idea)

    # Features of each idea, and how many ideas have each feature.
    spelling = defaultdict(Counter)
    feats = []
    for idea in ideas:
        fs = set()
        for it in idea["interests"]:
            tag, _ = tags.resolve(it)
            fs.add(("i", tag))
        for a in idea["se_areas"]:
            fs.add(("a", a))
        for t in idea["tech"]:
            k = tech_key(t)
            spelling[k][t] += 1
            fs.add(("t", k))
        feats.append(fs)
    df = Counter(x for fs in feats for x in fs)
    n = len(ideas)
    w = {x: WEIGHT[x[0]] * math.log(n / c) for x, c in df.items() if c > 1}

    for a, idea in enumerate(ideas):
        scored = []
        for b, other in enumerate(ideas):
            if a == b:
                continue
            shared = [x for x in feats[a] & feats[b] if x in w]
            if not shared:
                continue
            shared.sort(key=lambda x: -w[x])
            scored.append((sum(w[x] for x in shared), b, shared[:2]))
        scored.sort(key=lambda s: (-s[0], ideas[s[1]]["id"]))
        nb, same = [], 0
        for score, b, best in scored:
            if len(nb) == NEIGHBOURS or score < 3:
                break
            if ideas[b]["domain"] == idea["domain"]:
                if same == SAME_ISLAND_MAX:
                    continue
                same += 1
            why = [[k, spelling[v].most_common(1)[0][0] if k == "t" else v] for k, v in best]
            nb.append([ideas[b]["id"], why])
        idea["nb"] = nb

    out = [{k: idea[k] for k in KEEP} | {"nb": idea["nb"]} for idea in ideas]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"count": len(out), "ideas": out}, ensure_ascii=False, separators=(",", ":")),
                   encoding="utf-8")
    sizes = Counter(i["size"] for i in out)
    print(f"{len(out)} ideas ({sizes['L']} L, {sizes['M']} M) in {len({i['domain'] for i in out})} domains"
          f" from {len(reviewed_files())} files, {skipped} skipped -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
