# Fix Phase 2 - Run lifecycle and incident integrity

Description: Make runs finish correctly, stop creating incidents for harmless traffic, and make run outcomes honest. Bugs: BUG-001, 002, 005, 013, 017, 018, 019, 028. Read only those rows.

Depends on: Phase 1 gate passed. Files: `backend/app/runs.py`, `ingest.py`, `incidents.py`, `legal` front-matter reader if present, `redlab/src/lib/runner.js`, `redlab/src/lib/api.js`, `redlab/src/pages/RunHistory.jsx`, `ScenarioDetail.jsx`, `backend/tests/test_phase1.py` / `test_phase2.py` (add only the tests named below). Protected: detection rules, thresholds, risk weights, fingerprint scheme.

## Tasks
1. BUG-002 first (largest data impact): create an incident only on a rule finding; attach to an existing open incident otherwise. Tests: 3 failed logins -> 0 incidents; 5 -> 1; 20 pings -> 0.
2. BUG-013: validate params against each scenario's min/max (422), clamp plan length to `LAB_MAX_REQUESTS_PER_RUN`, overrides only for stages that declare the param. Tests: out-of-range and non-int.
3. BUG-001 + 017: runner sends final PATCH `{state, sent, last_status}`; server validates state transitions (BUG-019); run detail returns `expected_rules`, `is_control`, `containment_proposed` (from actions) and applied/verified (from action states). History shows `client_reported.sent` / `observed.requests`.
4. BUG-005: evaluate outcome from alerts touched during the run (record `touched_alert_ids` on the run when a finding fires with that `run_id`). Test: burst run, then control run within 60 s -> control shows no alert.
5. BUG-019: only the owning source IP can read/patch/cancel a run; cancel never overwrites a finished state; longer run ids.
6. BUG-018: acknowledgement version read from `legal/terms.md` front-matter; runner never auto-acknowledges; re-prompt when the version changes.
7. BUG-028: only if a threaded reproduction fails with duplicates; otherwise mark `not reproduced`.
8. Gate: run the changed tests, then the full backend suite, `redlab` build + vitest. Manual (browser or script): run `auth-burst`, `auth-below-threshold`, `full-campaign`; show run docs end as `completed` with sent == observed and no incident for the control.

Acceptance: every Verify column in the register for these bugs passes; no regression versus the Phase 1 baseline. Commit `fix(phase-2): ...`, gate report, stop.
