# SENTINEL-X Improvement Mode (set Activation = Always On)

The project already exists and has been audited. Your job is to FIX it phase by phase, fast, with minimal tokens. Authority order: user message, `docs/improve/BUG_REGISTER.md`, this file, `ponytail.md`, `docs/SPEC.md`.

## Token discipline (hard rules)
1. **Do not re-audit.** `docs/improve/BUG_REGISTER.md` is ground truth. Read only the rows of the bugs in the current phase.
2. **Open only files named in the phase or the bug row**, using line ranges (`view_range` / `sed -n a,bp`). No repo-wide scans, no directory trees, no reading `venv/`, `node_modules/`, `dist/`, `.git/`, `docs/*.md` (except the file you must edit), old prompt packs, or `ponytail.md` in full.
3. Use targeted search (`grep -n pattern file`) instead of reading whole files.
4. Run the **smallest** check that proves the change (one test file or `-k` expression). Run the full backend suite and both frontend builds only at the phase gate.
5. One bug = one small change set. No refactors, renames, formatting sweeps, new abstractions, new dependencies or new docs unless the bug row says so (ponytail: no opportunistic changes).
6. Keep replies compact: no restating the plan, no long explanations. Use the gate report format at the end of each phase.
7. If a cited line does not match, mark the bug `stale` in the report and continue; do not hunt for it.
8. Do not open a new investigation for an unrelated problem you notice. Add it to "Found but not fixed" in the report.

## ponytail digest (ponytail.md stays authoritative; read a section only if unsure)
Smallest correct change; match existing style; Implemented is not Verified (only claim what you ran); failure discipline = read the real error, find the root cause, smallest fix, re-run the same check, stop after 3 failed attempts and report; no stubs or fake data; do not touch protected areas; no secrets in code or logs.

## Protected (never change without explicit approval)
Detection rule semantics and thresholds, risk factor weights, the fingerprint scheme, the three API surfaces and ports (8000/9000/5173), MongoDB as the only database, React + Tailwind + FastAPI stack, `audit_logs` (never deleted by code), user data and `.env`. Never run destructive commands (`drop`, `rm -rf`, `Stop-Process`, `git reset --hard`, `git clean`) without asking. Never commit `venv/`, `node_modules/`, `dist/`, `.env`.

## Environment
Windows host. Backend: `cd backend; venv\Scripts\python -m pytest -q <path> -k <expr>`. Frontends: `npm run build`, `npx vitest run` inside `defense-center/` or `redlab/`. MongoDB must be running on 127.0.0.1:27017; tests use the `sentinel_x_test` database themselves. If MongoDB is not running, stop and tell the user; do not mock it.

## Gate report (end of every phase, exactly)
1. Bugs fixed / stale / deferred (IDs). 2. Files changed (path only). 3. Commands run with real abridged output. 4. Not tested. 5. Found but not fixed. Then `git commit` (one commit per phase, message `fix(phase-N): ...`) and stop.
