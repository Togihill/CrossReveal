# Daily reserve production

The old task fetched individual HTML pages repeatedly, hitting request limits and terminating before the audit finished. Use a fresh repository checkout instead.

- `python3 tools/reserve.py`: audit every crossword HTML file, including archive, practice and dated files. Report duplicate normalized filled grids, unordered answer sets and mystery words within the 30-day future reserve.
- `python3 tools/reserve.py --prepare`: build up to ten missing/recycled future dates from unused, manually reviewed themed banks in `word_banks.txt`. Never overwrites a non-recycled existing dated file. Stops if no eligible bank exists. Changes are local only.
- `python3 -m unittest discover -s tools`: structural regression tests.
- `python3 tools/reserve.py --verify-live`: compares the deployed schedule and every valid future page exactly with the repository; fails if deployment or reserve is incomplete.

Editorial reviewers must check every clue, theme, mystery and difficulty before publishing. The structural validator does not infer semantic accuracy. Add fresh curated banks before the current ones are exhausted: one pipe-delimited line of difficulty, target, hint and semicolon-separated WORD:clue pairs. Avoid already-used targets. Easy 5–6, Medium 7–8, Hard 8–10 mystery letters (longer than the early prototypes). Familiar vocabulary, not obscure filler.

Publish all new dates and schedule together with a single normal fast-forward commit, after checking that the remote head still matches the audited checkout. If it changed, obtain a fresh checkout and redo the audit. Never force-push. Wait for GitHub Pages and verify live bytes before claiming publication. Leave today's and past dates, storage keys, gameplay and streak history untouched.
