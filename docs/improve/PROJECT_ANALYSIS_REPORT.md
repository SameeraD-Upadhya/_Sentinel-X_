# PROJECT_ANALYSIS_REPORT.md - SENTINEL-X

## 1. Executive summary
SENTINEL-X is a substantial, mostly complete implementation (about 12k lines of source: FastAPI + PyMongo backend, two React/Tailwind apps, 44 backend tests, 16 frontend tests). Frontend install, build and tests were verified here. Backend tests could not be run (no MongoDB in the audit sandbox). The code review found 3 P0, 13 P1, 12 P2 and 6 P3 items: a run lifecycle that never reaches `completed`, an incident created for every request, a missing import that raises `NameError`, event-loop blocking in the ingestion path, a live-update channel that freezes after an API restart, incorrect scoped Clear, missing dashboard charts, and no DB-outage handling. The uncommitted work tree already contains a fix for a white-screen crash caused by a DataTable column-contract mismatch. Documentation claims "all 24 requirements Verified, 77 tests passing" that were not reproduced.

## 2. Architecture
Browser (Defense Center, REDLAB) -> FastAPI (:8000, REDLAB static :9000) -> MongoDB. Three surfaces: `/lab/*` (inert decoys), `/redlab/api/*` (run lifecycle), `/api/*` (admin: session + CSRF). Pipeline: Gate middleware -> lab routes -> `ingest.process_lab_request` -> event upsert, 1-second detection windows, 7 pure rules, incident/alert/risk, SSE hub. CORS is outermost (verified by reading). See the project map in the master prompt.

## 3. Feature inventory
| Area | Status | Evidence |
|---|---|---|
| Lab decoys, ingestion, windows, 7 rules | implemented, unverified | code read; tests exist, not run |
| Risk engine (factors, levels, decay) | implemented, unverified | `risk.py` read |
| Incidents / alerts / one log | partial | BUG-002, 007, 008, 028 |
| Containment (block, 429, verify) | partial | BUG-009, 021, 022 |
| Clear / Reset | partial (run scope broken) | BUG-008 |
| Auth, sessions, RBAC, CSRF | implemented, unverified | code read; BUG-014, 033 |
| SSE + polling fallback | partial | BUG-010, 011, 024 |
| Dashboard | partial | BUG-012 (charts missing) |
| REDLAB library, runner, terminal | partial | BUG-001, 005, 013, 017 |
| ATT&CK, TI, graph, analyst, reports | implemented, unreviewed | tests exist (test_phase5), pages not reviewed |
| Legal pages, acknowledgement | partial | BUG-018 |
| Frontend build and unit tests | verified working | npm ci, build, vitest 8/8 x2 |
| Responsive Defense Center | missing | BUG-029 |

## 4. Verified strengths
Frontend builds and tests pass from a clean install; no `dangerouslySetInnerHTML`; CORS middleware is outermost; Argon2id, CSRF constant-time compare, per-request active-user check, login lockout; unique indexes on alerts and blocked sources; request-time block expiry; real MongoDB used for tests; scenario definitions are data-driven. (Code-read except the frontend items.)

## 5. Bug register
See `BUG_REGISTER.md` (35 items with file, line, evidence level, fix and verification).

## 6. Missing functionality
Dashboard volume/risk-trend/top-rules charts (SPEC §14); responsive layout; server-side 500 ms event batching; CIDR allowlist; rate-limit counting; action `expired` state; body scanning for POST; DB-outage 503; run `completed` state.

## 7. Data integrity
Incidents for benign traffic (002); orphan alerts/logs after run-scoped Clear (008); missing unique indexes (007); run outcome attribution by IP/time (005); expired actions block re-proposal (009); stale grouped `incident_id` (035, suspected); possible duplicate open incidents under concurrency (028, suspected).

## 8. Security and performance
Security: unauthenticated run endpoints without ownership (019), unvalidated run params (013), client-asserted acknowledgement (018), SSE not re-checking sessions (024), last-admin demotion (014), `Stop-Process -Force` in the start script (015), unversioned terms. Performance: sync pipeline on the event loop (004), publish does a DB read per call (011), refetch storm (011), totals loaded in Python (025), 505 kB bundle (030).

## 9. UI/UX recommendations
Single DataTable contract; route-level error boundaries; global time range; connection pill with last message; skeletons and stale banner; collapsible sidebar and horizontally scrolling tables; charts with definitions and empty states; lazy-loaded heavy pages; keep the existing token system.

## 10. Prioritised improvements
P0: BUG-001, 002, 003. P1: 004-016. P2: 017-029, 032, 033. P3: 026, 027, 030, 031, 034, 035.

## 11. Phased roadmap
See `IMPROVEMENT_ROADMAP.md`.

## 12. Risks and blockers
Backend suite not run by the auditor, so the real baseline is unknown until Phase 1. Root cause of the naive datetimes seen earlier is unknown (client is `tz_aware=True`). Phone/LAN behaviour not tested. Unreviewed files are listed in the register; Phase 7 sweeps them with scripted checks. The audit is not a claim that unreviewed areas are correct.

## 13. Master prompt
`PROJECT_IMPROVEMENT_MASTER_PROMPT.md` and the always-on rule `.agents/rules/sentinel-x-improve.md`.

## 14. Phase-specific prompts
`.agents/workflows/fix-phase-1.md` ... `fix-phase-7.md` (run as `/fix-phase-N`), `ui-1-design-system.md`, `ui-2-defense-center.md`, `ui-3-redlab.md`, `fix-bug.md`; UI design details in `UI_REDESIGN_SPEC.md` (single dark theme today; no success/warning token; 13 files use off-token colors).

## 15. Final acceptance checklist
- [ ] Phase 1 baseline numbers recorded from real runs
- [ ] `ruff F821` clean; 503 handler tested; indexes present
- [ ] Runs end `completed`; sent equals observed; no incident for harmless traffic
- [ ] Burst does not stall `/api/health`; live UI survives an API restart; dashboard refetch <= 3/s
- [ ] Clear (both scopes) leaves no orphans; kill switch preserved; approve-guard works
- [ ] Dashboard charts and counters consistent; usable at 390 px; no console errors
- [ ] UI 1-3 done: light/dark/system theme, no hard-coded colors, contrast table all >= 4.5:1
- [ ] Hardening items done; both builds and all tests green with pasted output
- [ ] TRACEABILITY/TESTING/README contain only measured claims
