# Fix Phase 7 - Regression tests, docs honesty and final validation

Description: Prove the fixes, sweep the unreviewed areas with scripted checks, and make the documentation truthful. Bug: BUG-032. Add no features.

Depends on: Phases 1-6. Files: `backend/tests/*` (add only what earlier phases left out), `docs/TRACEABILITY.md`, `docs/TESTING.md`, `README.md`.

## Tasks
1. **Scripted sweep (no open-ended reading):** `ruff check --select F,B,BLE,PLE --ignore F541 backend/app`; `grep -rn "async def" backend/app` and confirm none call PyMongo; `grep -rn "dangerouslySetInnerHTML" defense-center/src redlab/src` (expect none); `grep -rn "http://\|https://" defense-center/src redlab/src` and list non-local URLs (expect none in default mode); `grep -rn "accessor" defense-center/src` (expect none after Phase 1). Open a file from the "Not reviewed" list only when a sweep command points at it.
2. Regression tests: confirm each phase's named test exists and passes; add only the missing ones from the register's Verify column. Add one end-to-end script (httpx): setup admin -> `full-campaign` plan -> one incident -> propose -> approve -> 403 -> verified -> Clear -> baseline zero -> new run completes.
3. Full validation, real output: backend `pytest -q`; both `npm run build`; both `npx vitest run`; the end-to-end script; the high-volume test.
4. Rewrite `docs/TRACEABILITY.md`, `docs/TESTING.md` and the README status lines from the real outputs only: every row `Not implemented`, `Implemented` or `Verified` with the command that proves it; remove numbers you did not measure; list known limits (no real phone test unless performed).
5. Final report (sections): fixed bugs, not reproduced/stale, deferred, test results, unreviewed areas and their sweep results, risks.

Acceptance: no documentation claim without a matching command output; the demo flow passes end to end. Commit `docs(phase-7): ...`. Stop.
