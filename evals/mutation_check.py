"""
"Break the rules on purpose" check.

For each entry below this script makes ONE deliberate mistake in the code (for example: allow two
different pickup places to share a ride), runs the whole test suite, records how many tests failed,
and then puts the original code back. A rule counts as covered if at least one test fails.

Run it from the repo root:   python evals/mutation_check.py
Results are written to:      evals/mutation-results.json
It restores every file it touches, but commit or stash your work first anyway.
"""
import json
import os
import re
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "evals", "mutation-results.json")

# (what we break, file, original text, broken text)
MUTATIONS = [
    ("Different pickup places are allowed to share", "src/lib/route.ts",
     "if (!from || legs.some((l) => l.fromPlaceId !== from))", "if (!from)"),
    ("Opposite directions on the route are allowed", "src/lib/route.ts",
     "    if (!forward && !backward) continue\n", ""),
    ("Spans that only touch no longer count as overlapping", "src/lib/time.ts",
     "return s.start <= s.end ? s : null", "return s.start < s.end ? s : null"),
    ("No 15-minute lead time (set to 0)", "src/config/rules.ts",
     "export const MIN_LEAD_MIN = 15", "export const MIN_LEAD_MIN = 0"),
    ("No 5-minute rounding (set to 1)", "src/config/rules.ts",
     "export const TIME_STEP_MIN = 5", "export const TIME_STEP_MIN = 1"),
    ("A vehicle can be one seat over capacity", "src/lib/capacity.ts",
     "capacityOf(v) >= total) ?? null", "capacityOf(v) >= total - 1) ?? null"),
    ("Same-gender-only is ignored", "src/lib/matching.ts",
     "return genders.every((g) => g !== undefined && g === genders[0])", "return true"),
    ("A user can match with their own trip", "src/lib/matching.ts",
     "if (other.userId === me.userId || other.id === me.id) return reject('self')", ""),
    ("Perfect matches ranked after flexible ones", "src/lib/matching.ts",
     "return a.kind === 'perfect' ? -1 : 1", "return a.kind === 'perfect' ? 1 : -1"),
    ("A host cancelling does not end a ride of three or more", "src/lib/rides.ts",
     "if (ride.hostTripId === tripId || remaining.length < 2) {", "if (remaining.length < 2) {"),
    ("A full ride is not marked full", "src/lib/rides.ts",
     "status: full ? 'full' : 'open'", "status: 'open'"),
    ("Leaving soon uses 30 minutes instead of 60", "src/config/rules.ts",
     "export const LEAVING_SOON_MIN = 60", "export const LEAVING_SOON_MIN = 30"),
]


def main():
    results = []
    for name, rel, old, new in MUTATIONS:
        path = os.path.join(ROOT, rel.replace("/", os.sep))
        with open(path, encoding="utf8", newline="") as f:
            original = f.read()
        crlf = chr(13) + chr(10)
        nl = crlf if crlf in original else chr(10)  # the repo may use Windows line endings
        old, new = old.replace(chr(10), nl), new.replace(chr(10), nl)
        assert old in original, f"could not find the text to break for: {name}"
        with open(path, "w", encoding="utf8", newline="") as f:
            f.write(original.replace(old, new, 1))
        try:
            run = subprocess.run(
                "npx vitest run", cwd=ROOT, shell=True, stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                text=True, encoding="utf8", errors="replace", timeout=280,
            )
            text = run.stdout or ""
            m = re.search(r"Tests\s+(?:(\d+) failed \| )?(\d+) passed", text)
            failed = int(m.group(1) or 0) if m else -1
            first = re.findall(r"FAIL\s+\S+ > (.+)", text)[:1]
        finally:
            with open(path, "w", encoding="utf8", newline="") as f:
                f.write(original)
        results.append({"broken": name, "file": rel, "tests_failed": failed, "example": first[0] if first else ""})
        print(f"{'CAUGHT' if failed != 0 else 'MISSED'}  {failed:>3} failing  {name}")
    with open(OUT, "w", encoding="utf8") as f:
        json.dump(results, f, indent=1, ensure_ascii=False)
    caught = sum(1 for r in results if r["tests_failed"] != 0)
    print(f"\n{caught} of {len(results)} deliberate mistakes were caught by the tests.")


if __name__ == "__main__":
    main()
