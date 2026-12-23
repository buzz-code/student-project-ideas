#!/usr/bin/env python3
"""Check every idea in ideas/*.jsonl against docs/CONTRACT.md and report near-duplicates.

Exit code 1 when a contract error exists. Near-duplicates and warnings do not
change the exit code unless --strict is given.
"""
import argparse
import sys
from collections import defaultdict

# check_idea also checks the optional `pain` object (ideas_lib.check_pain).
from ideas_lib import ROOT, check_idea, jaccard, load_taxonomy, read_ideas, shingles, stems


def find_near_duplicates(ideas, k, threshold):
    """Compare only pairs that share a shingle, so 1000+ ideas stay fast."""
    sets = []
    for idea in ideas:
        text = " ".join(str(idea.get(f, "")) for f in ("title", "tagline", "solution"))
        sets.append(shingles(stems(text), k))
    title_sets = [set(stems(str(i.get("title", "")))) for i in ideas]

    posting = defaultdict(list)
    for n, sh in enumerate(sets):
        for s in sh:
            posting[s].append(n)
    shared = set()
    for members in posting.values():
        if len(members) > 200:      # a very common shingle says nothing about a pair
            continue
        for x in range(len(members)):
            for y in range(x + 1, len(members)):
                shared.add((members[x], members[y]))

    found = {}
    for a, b in shared:
        score = jaccard(sets[a], sets[b])
        if score >= threshold:
            found[(a, b)] = ("text", score)

    by_title = defaultdict(list)
    for n, ts in enumerate(title_sets):
        by_title[" ".join(sorted(ts))].append(n)
    for members in by_title.values():
        for x in range(len(members)):
            for y in range(x + 1, len(members)):
                found.setdefault((members[x], members[y]), ("title", 1.0))
    return sorted(found.items(), key=lambda kv: -kv[1][1])


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--threshold", type=float, default=0.5, help="Jaccard threshold (default 0.5)")
    ap.add_argument("--k", type=int, default=2, help="words per shingle (default 2)")
    ap.add_argument("--strict", action="store_true", help="near-duplicates also fail the run")
    ap.add_argument("--quiet", action="store_true", help="do not print warnings")
    args = ap.parse_args()

    taxonomy = load_taxonomy()
    ideas, first_seen = [], {}
    n_errors = n_warnings = n_lines = 0
    for path, line, idea, parse_error in read_ideas():
        n_lines += 1
        where = f"{path.relative_to(ROOT)}:{line}"
        if parse_error:
            print(f"ERROR {where}: {parse_error}")
            n_errors += 1
            continue
        errors, warnings = check_idea(idea, taxonomy)
        idea_id = idea.get("id")
        label = f"{where} [{idea_id}]"
        if isinstance(idea_id, str):
            if idea_id in first_seen:
                errors.append(f"id: duplicate of {first_seen[idea_id]}")
            else:
                first_seen[idea_id] = where
        for msg in errors:
            print(f"ERROR {label}: {msg}")
        if not args.quiet:
            for msg in warnings:
                print(f"WARN  {label}: {msg}")
        n_errors += len(errors)
        n_warnings += len(warnings)
        idea["_where"] = where
        ideas.append(idea)

    dupes = find_near_duplicates(ideas, args.k, args.threshold)
    for (a, b), (kind, score) in dupes:
        ia, ib = ideas[a], ideas[b]
        reason = "same title words" if kind == "title" else f"Jaccard {score:.2f}"
        print(f"DUP   {ia.get('id')} ({ia['_where']}) ~ {ib.get('id')} ({ib['_where']}): {reason}")
        print(f"        {ia.get('title')}  |  {ib.get('title')}")

    n_pain = sum(1 for i in ideas if "pain" in i)
    print(f"\n{n_pain} ideas carry a real pain (pain field)")
    print(f"{n_lines} ideas checked: {n_errors} errors, {n_warnings} warnings, "
          f"{len(dupes)} near-duplicate pairs (k={args.k}, threshold={args.threshold})")
    return 1 if n_errors or (args.strict and dupes) else 0


if __name__ == "__main__":
    sys.exit(main())
