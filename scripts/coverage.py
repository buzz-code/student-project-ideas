#!/usr/bin/env python3
"""Print how the ideas spread over the taxonomy, and which cells are empty or thin.

Generators read this output to decide what to write next. --json prints the
same data for a program.
"""
import argparse
import json
import sys
from collections import Counter

from ideas_lib import LEVELS, SIZES, check_idea, load_taxonomy, read_ideas


def bar(n, top, width=30):
    return "#" * (round(width * n / top) if top else 0)


def print_dist(title, counts, keys, total, thin):
    print(f"\n== {title} ==")
    top = max([counts.get(k, 0) for k in keys] or [0])
    for k in sorted(keys, key=lambda k: -counts.get(k, 0)):
        n = counts.get(k, 0)
        flag = "  <-- EMPTY" if n == 0 else ("  <-- thin" if n < thin else "")
        share = 100 * n / total if total else 0
        print(f"  {k:<28} {n:>5} {share:>5.1f}%  {bar(n, top)}{flag}")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--thin", type=int, default=None,
                    help="a value with fewer ideas than this is thin (default: 40%% of the even share)")
    ap.add_argument("--json", action="store_true", help="print JSON instead of text")
    ap.add_argument("--all-pairs", action="store_true", help="list every empty domain x se_area pair")
    args = ap.parse_args()

    tax = load_taxonomy()
    ideas = []
    seen = set()
    for _, _, idea, parse_error in read_ideas():
        if parse_error or check_idea(idea, tax)[0] or idea["id"] in seen:
            continue
        seen.add(idea["id"])
        ideas.append(idea)
    total = len(ideas)

    dom = Counter(i["domain"] for i in ideas)
    plat = Counter(i["platform"] for i in ideas)
    size = Counter(i["size"] for i in ideas)
    level = Counter(i["level"] for i in ideas)
    team = Counter(str(i["team"]) for i in ideas)
    area = Counter(a for i in ideas for a in i["se_areas"])
    pair = Counter((i["domain"], a) for i in ideas for a in i["se_areas"])
    tech = Counter(t for i in ideas for t in set(i["tech"]))

    def thin_for(keys, n_assignments):
        return args.thin if args.thin is not None else max(1, round(0.4 * n_assignments / len(keys)))

    empty_pairs = [(d, a) for d in tax["domains"] for a in tax["se_areas"] if pair[(d, a)] == 0]
    report = {
        "total": total,
        "domain": {k: dom[k] for k in tax["domains"]},
        "se_area": {k: area[k] for k in tax["se_areas"]},
        "platform": {k: plat[k] for k in tax["platforms"]},
        "size": {k: size[k] for k in SIZES},
        "level": {k: level[k] for k in LEVELS},
        "team": {k: team[k] for k in "1234"},
        "empty_pairs": empty_pairs,
        "pairs_total": len(tax["domains"]) * len(tax["se_areas"]),
    }
    if args.json:
        json.dump(report, sys.stdout, ensure_ascii=False)
        print()
        return 0

    print(f"{total} valid ideas")
    print_dist("domain", dom, tax["domains"], total, thin_for(tax["domains"], total))
    print_dist("se_area", area, tax["se_areas"], sum(area.values()),
               thin_for(tax["se_areas"], sum(area.values())))
    print_dist("platform", plat, tax["platforms"], total, thin_for(tax["platforms"], total))
    print_dist("size", size, SIZES, total, thin_for(SIZES, total))
    print_dist("level", level, LEVELS, total, thin_for(LEVELS, total))
    print_dist("team", team, list("1234"), total, 1)

    print("\n== top tech ==")
    print("  " + ", ".join(f"{t} ({n})" for t, n in tech.most_common(25)))

    n_pairs = report["pairs_total"]
    print(f"\n== domain x se_area: {n_pairs - len(empty_pairs)} of {n_pairs} pairs have an idea ==")
    print("Empty pairs per domain (se_areas with 0 ideas in that domain):")
    for d in sorted(tax["domains"], key=lambda d: dom[d]):
        missing = [a for a in tax["se_areas"] if pair[(d, a)] == 0]
        shown = missing if args.all_pairs else missing[:8]
        more = "" if len(shown) == len(missing) else f", ... +{len(missing) - len(shown)} (use --all-pairs)"
        print(f"  {d} ({dom[d]} ideas, {len(missing)} empty): {', '.join(shown)}{more}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
