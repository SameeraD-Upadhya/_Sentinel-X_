# Phase 6 - Governance, hardening, documentation and final validation

Description: Legal pages, retention, bounded-volume test, security checks, UI polish, documentation and the final evidence report. Add no unrelated features. Target time: 3 hours plus buffer.

Read first: `docs/SPEC.md` §17, §18, §19, §20, and `docs/TRACEABILITY.md`.

## Steps
1. Retention: TTL fields verified, `scripts/purge.py` with `--include-audit`, test.
2. Legal: create `docs/DATA-INVENTORY.md` from the real code and collection fields first; then `legal/terms.md` and `legal/privacy.md` (front-matter `version`, config placeholders show "Not configured"), `docs/LEGAL-NOTES.md`. Verify both apps render them, footers link, REDLAB acknowledgement gate blocks the first run and re-prompts on a version change, setup requires acknowledgement, acceptance is audited. Remove any claim the code does not support.
3. Security checks: run through SPEC §11 and §20 against the live app (CSRF, session expiry, role denial, origin guard on `/api`, CSP header present, hostile `<script>` user agent renders as text, no secrets or passwords in any collection or log). Scan the source and a network log for outbound requests in default mode; expect none.
4. High-volume test (SPEC §18): 2,000 inert requests from one source in-process. Report requests counted, event groups, alerts, incidents, incident logs (must be 1), dropped/rejected/sampled, duration, and process memory if measured. Do not claim scalability.
5. UI polish pass with the browser agent: both apps at desktop, tablet and 390 px widths; fix overflow, contrast, focus order, empty/error/stale states, console errors. Capture final screenshots from the running apps only.
6. Documentation (SPEC §19): README with architecture diagram, run commands, URLs and ports, phone use, limits, screenshots, future work (P2 list); `ARCHITECTURE.md` with the short threat model, `DETECTION-RULES.md`, `TESTING.md` with real command output, `MOBILE-LAB-SETUP.md`, `DEMO-GUIDE.md` (REDLAB scenario, alert, incident, ATT&CK, graph, analyst, approve block, 403, verified, report, Clear, repeat).
7. Full run: `pytest -q`, `vitest` for both apps, both production builds, start script, the demo flow end to end, Clear then a new run.
8. Update `docs/TRACEABILITY.md` completely: every row `Not implemented`, `Implemented` or `Verified` with the test or run that proves it.

## Final report (exactly these sections)
1. Project structure. 2. Prerequisites and install commands. 3. Run commands. 4. URLs and ports (laptop and LAN). 5. MongoDB configuration and verification evidence. 6. Real test output. 7. Requirement status table with evidence. 8. Known limitations and everything not tested (phone/LAN if not on a real device). 9. Demo and reset flow. 10. Security and safety boundaries.
Do not inflate results. Stop after reporting.
