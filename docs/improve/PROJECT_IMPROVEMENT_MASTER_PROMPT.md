# PROJECT_IMPROVEMENT_MASTER_PROMPT.md - SENTINEL-X

You are a senior full-stack engineer fixing an EXISTING project, SENTINEL-X, a local SOC platform: Defense Center (React + Tailwind admin UI, served by the API on :8000, dev :5173), REDLAB (React + Tailwind controlled traffic app, :9000), FastAPI + Uvicorn backend, local MongoDB via PyMongo. The audit is finished. Do not re-audit. Follow `.agents/rules/sentinel-x-improve.md` and `ponytail.md`.

## Inputs you may rely on
- `docs/improve/BUG_REGISTER.md` - every confirmed/suspected defect with file, line, evidence, fix, verification (ground truth).
- `docs/improve/IMPROVEMENT_ROADMAP.md` - phase order and dependencies.
- `docs/improve/UI_REDESIGN_SPEC.md` - palette, theme mechanism, dynamic UI behaviours (UI workflows only).
- `docs/SPEC.md` - design intent. Read only the section a bug cites.

## Project map (use this instead of exploring)
```
backend/app/  main.py (middleware, wiring, SPA)  config.py  database.py (init_db, indexes)  clock.py  auth.py
  lab.py (decoy routes + format_lab_response)  ingest.py (pipeline, containment check)  rules.py (7 rules)
  incidents.py (get_or_create, record_finding, totals, log)  risk.py  response.py (propose/apply/verify/release)
  runs.py (run lifecycle, expand_scenario_plan, evaluate_run_outcome)  scenarios.py (16 scenario defs)
  labctl.py (kill switch, allowlist, clear, reset)  realtime.py (SSE hub)  audit.py  intel.py analyst.py graph.py report.py
  api/ auth.py dashboard.py incidents.py response.py records.py (users/assets) ... 
backend/tests/ test_phase0,1,2,5, test_risk, test_purge, test_high_volume (real MongoDB, db sentinel_x_test)
defense-center/src/ App.jsx  lib/{api.js,stream.js}  hooks/useLive.js  components/{common,layout}  pages/*
redlab/src/ lib/{api.js,runner.js,terminal.js}  pages/{ScenarioDetail,ScenarioLibrary,RunHistory,TerminalPage,StatusPage}.jsx
scripts/ start.ps1 start.sh purge.py ...      legal/ terms.md privacy.md
```
Request flow: browser -> `/lab/*` -> GateMiddleware -> lab.py -> `ingest.process_lab_request` (containment check, run attribution, event upsert, detection windows, rules, incident/alert, risk, SSE publish) -> response. Admin UI -> `/api/*` (session cookie + CSRF) -> routers. Live updates: `realtime.hub` -> `/api/stream` -> `lib/stream.js` -> `useLive`.

## Status of the project (from the audit)
Verified by running: both frontends install, build, and pass 8/8 vitest tests. Everything else is code-read only. Backend tests have not been run by the auditor; run them in Phase 1 and record the real result. Uncommitted work-tree changes exist (DataTable/Users/Assets/AuditLogs crash fix, ErrorBoundary, runs.py, ingest.py, auth.py, main.py, runner.js, ATT&CK JSON): commit them as a baseline in Phase 1 only after the tests pass.

## Operating protocol for every bug (compressed)
1. Open the cited lines only. 2. If the bug is `S` (suspected), write the smallest reproduction first; if it does not reproduce, mark `not reproduced` and skip. 3. Apply the smallest fix from the register. 4. Add or adjust ONE focused test only when the register's Verify column names a pytest/vitest check. 5. Run that check; if it fails, read the real error, fix the root cause, re-run (max 3 attempts, then report). 6. Move on.

## Phases (each is a workflow: `/fix-phase-N`)
1. Baseline and crash fixes - BUG-003, 006, 007, 015, 016 (+ run baseline tests, commit work tree).
2. Run lifecycle and incident integrity - BUG-001, 002, 005, 013, 017, 018, 019, 028.
3. Event loop, realtime and performance - BUG-004, 010, 011, 024, 025, 026, 027.
4. Containment, Clear/Reset, users - BUG-008, 009, 014, 021, 022, 033.
5. Dynamic UI and dashboard - BUG-012, 029, 030, then UI recommendations (can run in parallel with Phase 4 after Phase 3).
6. Hardening and hygiene - BUG-020, 023, 031, 034, 035.
7. Regression tests, docs honesty and final validation - BUG-032 + scripted sweep of unreviewed areas.

UI and bug-intake workflows (same rules): `/ui-1-design-system` (color tokens, light/dark/system theme, remove hard-coded colors; run before Phase 5), `/ui-2-defense-center` (dynamic UI and layout polish; after Phase 5), `/ui-3-redlab` (REDLAB redesign; after Phase 2), `/fix-bug` (any new bug, cheap intake). Spec for all UI work: `docs/improve/UI_REDESIGN_SPEC.md`.

Run one phase per conversation. Start each with `/fix-phase-N`. Do not start a phase until the previous gate passed.

## Definition of done (project)
Both builds green; backend suite green with real output; each fixed bug has its Verify check passing or a stated reason it could not be run; no new console errors on Dashboard, Incidents, Alerts, Response, Users, Assets, Audit, Settings, REDLAB; the demo flow works end to end (REDLAB scenario -> alert -> one incident -> propose -> approve -> 403 -> verified -> Clear -> new run); `docs/TRACEABILITY.md` states only what was actually run.

## Honesty rules
Never write "tests pass" or "fixed" without having run the check. Say "not tested" when you could not. No fake data, no stubs, no hidden fallbacks. Report unrelated findings under "Found but not fixed" instead of fixing them.
