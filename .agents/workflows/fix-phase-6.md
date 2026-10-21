# Fix Phase 6 - Hardening and hygiene

Description: Close the remaining security and hygiene items. Bugs: BUG-020, 023, 031, 034, 035. Read only those rows.

Depends on: Phase 4. Files: `backend/app/lab.py`, `ingest.py`, `main.py` (GateMiddleware), `backend/requirements.txt`, `defense-center/package.json`, `tsconfig.json`, unused assets, `redlab/src/lib/runner.js`, `scripts/start.ps1`, `start.sh`.

## Tasks
1. BUG-020: pass bounded body fields (<= 120 chars) into marker scanning and samples; never store the password. Test: POST `/lab/search` with a marker -> `DET-INJ` fires.
2. BUG-023: body cap only on `/lab` and `/redlab/api`, enforced while reading (chunked included). Test with a chunked body.
3. BUG-031: remove `typescript`/`tsconfig.json` and unused scaffold assets only after confirming nothing imports them (`grep -rn`); pin `pydantic` and `pydantic-settings`; delete the duplicated plan expansion in `runner.js` if Phase 2 made the server return the plan; fix F401/F841 reported by `ruff` on `backend/app`.
4. BUG-034: `LAN_IP` override documented, chosen adapter printed.
5. BUG-035: only if reproduced by one test.
6. Gate: changed tests, full backend suite, both builds.

Acceptance: Verify checks pass; `ruff check --select F backend/app` clean; both builds green. Commit `fix(phase-6): ...`, gate report, stop.
