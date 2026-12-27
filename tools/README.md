# Daily reserve production

The old task fetched individual HTML pages repeatedly, hitting request limits and terminating before the audit finished. Use a fresh repository checkout instead.

- `python3 tools/reserve.py`: audit every crossword HTML file, including archive, practice and dated files. Report duplicate normalized filled grids, unordered answer sets and mystery words within the 30-day future reserve.
- `python3 tools/reserve.py --prepare`: build up to ten missing/recycled future dates from unused, manually reviewed themed banks in `word_banks.txt`. Never overwrites a non-recycled existing dated file. Stops if no eligible bank exists. Changes are local only.
- `python3 -m unittest discover -s tools`: structural regression tests.
- `node tools/test_daily_theme.cjs`: public theme rendering and keyboard heading placement regression checks.
- `python3 tools/reserve.py --verify-live`: compares the deployed schedule and every valid future page exactly with the repository; fails if deployment or reserve is incomplete.

Editorial reviewers must check every clue, theme, mystery and difficulty before publishing. The structural validator does not infer semantic accuracy. Add fresh curated banks before the current ones are exhausted: one pipe-delimited line of difficulty, target, hint, semicolon-separated WORD:clue pairs, and a short public theme title. Format: `difficulty|target|hint|WORD:clue;WORD:clue|theme`. The title appears on the home card, daily introduction and puzzle screen; keep it broad and never include the mystery word. Avoid already-used targets. Easy 5–6, Medium 7–8, Hard 8–10 mystery letters (longer than the early prototypes). Familiar vocabulary, not obscure filler.

Publish all new dates and schedule together with a single normal fast-forward commit, after checking that the remote head still matches the audited checkout. If it changed, obtain a fresh checkout and redo the audit. Never force-push. Wait for GitHub Pages and verify live bytes before claiming publication. Leave today's and past dates, storage keys, gameplay and streak history untouched.

## Difficulty editorial standard (December 2026)
Design for casual daily word-game players, not crossword specialists. Difficulty should come mainly from the clue's cleverness, the number of entries, and the mystery-letter arrangement—not obscure vocabulary or domain knowledge.

- Easy: common answers and mostly clear clues, with a few gentle indirect clues (aim for about 2–4 minutes).
- Medium: preserve the current balance of familiar vocabulary, some less-common words and moderately indirect clues (aim for about 4–6 minutes).
- Hard: use recognizable everyday answers and familiar mystery words. Keep the 15-entry grid and 8–10-letter mystery, include several approachable crossing anchors, and use more indirect or playful clues for the rest (aim for about 6–9 minutes). Avoid specialist jargon, rare proper names, abbreviations and definitions that require expert knowledge. If a word is commonly known in another sense, give a fair clue that can be solved without specialist knowledge. Do not use another crossword's clue text; write original, accurate clues.

These are editorial goals, not a timer or guarantees. Evaluate clue/answer difficulty manually, including the mystery; grid validation alone cannot measure it. Preserve already-played daily puzzles and saved data. When editing archive clue wording for accessibility, preserve every answer, coordinate, gold mark, mystery and storage key.
