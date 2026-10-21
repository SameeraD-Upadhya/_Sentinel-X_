# Fix Bug - quick intake for any new bug (use after the phases or between them)

Description: Fix one reported bug fast and cheaply. The user pastes the symptom and, if available, the error text or screenshot description. Rules: `.agents/rules/sentinel-x-improve.md` (token discipline applies).

## Steps (stop at the first failure condition)
1. Restate the bug in one line: where (page/route/file), what happens, what was expected. If the symptom is unclear, ask ONE question; otherwise continue.
2. Check `docs/improve/BUG_REGISTER.md` with one `grep -n` for keywords. If the bug is already listed, tell the user the ID and run the matching phase instead of fixing it ad hoc.
3. Locate: at most 3 targeted `grep -n` searches (error text, route, component). Open only the matching function (line range). Do not scan directories.
4. Reproduce with the smallest check: a pytest `-k`, a vitest case, a `curl`/httpx call or a browser step. No reproduction = say so and ask for one missing data point; do not guess a fix.
5. Root cause: name the line and the reason in one sentence, with the evidence (error text, value, trace).
6. Smallest fix. No refactor, no new dependency, no unrelated cleanup. Protected areas from the rule file stay untouched.
7. Verify: re-run the same reproduction, then the nearest existing test file. Report real output. After 3 failed attempts, stop and report what was tried.
8. Append one row to `BUG_REGISTER.md` (next free `BUG-0NN`, evidence level `V` if reproduced, file, fix, verify). Commit `fix: <short description>`.

Report (max 10 lines): cause, change (file:lines), check run and result, not tested, follow-ups.
