# Fix Phase 1 - Baseline and crash fixes

Description: Establish a real test baseline, fix the confirmed crash and startup defects, commit the existing work-tree fixes. Bugs: BUG-003, 006, 007, 015, 016. Read only those rows in `docs/improve/BUG_REGISTER.md`. Rules: `.agents/rules/sentinel-x-improve.md`.

Depends on: MongoDB running locally. Files: `backend/app/runs.py`, `clock.py`, `main.py`, `database.py`, `scripts/start.ps1`, `defense-center/src/components/common/DataTable.jsx`, `pages/Users.jsx`, `Assets.jsx`, `AuditLogs.jsx`, `components/common/ErrorBoundary.jsx`. Protected: everything else.

## Tasks (in order)
1. **Baseline (no edits):** `cd backend; venv\Scripts\python -m pytest -q` and, in both frontends, `npm run build` and `npx vitest run`. Record pass/fail counts verbatim. If backend tests fail, list failing test names only; do not fix them yet unless a bug in this phase causes them.
2. BUG-003: import `timezone` in `runs.py`; add `as_utc(dt)` to `clock.py`; replace the repeated naive-datetime blocks in `runs.py` (and `auth.py` if it has the same pattern) with it. Check: `ruff check --select F821 backend/app` is clean (install ruff only if missing).
3. BUG-006: add a `PyMongoError` exception handler returning 503 JSON; make `init_db` run again lazily after `ping_mongo()` recovers (or block startup until MongoDB answers, with a clear message). Add one test for the 503.
4. BUG-007: add the missing indexes in `init_db` (idempotent); decide and document `acknowledgements`.
5. BUG-015: make `start.ps1` stop only this project's processes, never arbitrary ones; refuse to start the API when MongoDB is not reachable.
6. BUG-016: single DataTable column contract (`field`, optional `render(row)`), explicit `rowKey` prop, remove `accessor` and the page-specific key logic; null-safe renders. Keep `ErrorBoundary`.
7. Re-run: the changed backend tests, then the full backend suite, both builds, both vitest runs. Commit: `fix(phase-1): ...`.

Acceptance: baseline numbers recorded; `ruff F821` clean; 503 test passes; indexes present; Users/Assets/Audit pages render with data and with empty data without console errors (browser check or vitest render test); full suite not worse than baseline.
Definition of done: gate report from the rule file, one commit. Stop.
