#!/usr/bin/env python3
"""Report what docs/tags.json does not cover yet, so the tag vocabulary can grow with new batches.

  python3 scripts/tags_report.py [--rare N] [--all]

Prints:
  1. unmapped interests: free `interests` values that docs/tags.json does not list.
     Each line shows the closest known tags, to help decide where the value belongs.
  2. rare tags: tags that fewer than N ideas hold (default 2). A rare tag is a
     candidate to become a synonym of a wider tag.
  3. mistakes in docs/tags.json (a name listed under two tags, a derived key that
     is not in the taxonomy).
The exit code is 0 unless docs/tags.json has a mistake, because an unmapped
interest is still shown on the site under its own name.
"""
import argparse
import sys
from collections import Counter

from ideas_lib import TagMapper, check_idea, load_taxonomy, read_ideas, stems, tag_key


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--rare", type=int, default=2, help="a tag is rare below this number of ideas")
    parser.add_argument("--all", action="store_true", help="also print every tag with its count")
    args = parser.parse_args()

    taxonomy = load_taxonomy()
    mapper = TagMapper()
    problems = list(mapper.problems)
    for field, known in (("domain", taxonomy["domains"]), ("se_areas", taxonomy["se_areas"])):
        table = mapper.by_domain if field == "domain" else mapper.by_area
        problems += [f"derived.{field}: '{k}' is not in docs/TAXONOMY.md" for k in table if k not in known]

    counts, total = Counter(), 0
    examples = {}
    for _, _, idea, parse_error in read_ideas():
        if parse_error or check_idea(idea, taxonomy)[0]:
            continue
        total += 1
        tags, own = mapper.tags_for(idea)
        counts.update(tags)
        for name in idea["interests"]:
            examples.setdefault(tag_key(name), idea["id"])

    known_stems = {tag: set(stems(tag)) for tag in set(mapper.canonical.values())}

    def closest(name):
        words = set(stems(name))
        near = [tag for tag, s in known_stems.items() if words & s]
        return sorted(near, key=lambda t: -counts[t])[:3]

    unmapped = sorted(mapper.unmapped.items(), key=lambda kv: (-kv[1], kv[0]))
    print(f"{total} ideas, {len(counts)} tags, {len(set(mapper.canonical.values()))} tags in docs/tags.json")
    print(f"\n== unmapped interests ({len(unmapped)}) ==")
    for key, n in unmapped:
        hint = closest(key)
        print(f"  {n:>3}  {mapper.first_name[key]}" + (f"   (near: {', '.join(hint)})" if hint else "")
              + f"   e.g. {examples[key]}")

    rare = sorted((t for t, n in counts.items() if n < args.rare), key=lambda t: (counts[t], t))
    print(f"\n== rare tags, fewer than {args.rare} ideas ({len(rare)}) ==")
    for tag in rare:
        print(f"  {counts[tag]:>3}  {tag}" + ("" if tag_key(tag) in mapper.canonical else "   (unmapped)"))

    unused = sorted(t for t in set(mapper.canonical.values()) if not counts[t])
    if unused:
        print(f"\n== tags in docs/tags.json that no idea holds ({len(unused)}) ==")
        print("  " + ", ".join(unused))
    if args.all:
        print("\n== all tags ==")
        for tag, n in counts.most_common():
            print(f"  {n:>3}  {tag}")
    if problems:
        print(f"\n== mistakes in docs/tags.json ({len(problems)}) ==")
        for p in problems:
            print("  " + p)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
