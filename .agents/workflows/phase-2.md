# Phase 2 - Risk, incidents, security, response, reset and live updates (backend control plane)

Description: Complete the backend: explainable risk, correlation, one incident / one log, authentication and RBAC, containment with verification, audit, Clear/Reset, SSE and the admin read APIs. Backend only. Target time: 3.5 hours. Commit after each sub-step.

Read first: `docs/SPEC.md` §8, §9, §10, §11, §12, §13 (Admin), §18, §20.

## Steps
**2a Risk and incidents**
1. `risk.py` exactly per SPEC §8 (factor list, levels, cap, decay, test vectors a and b).
2. `incidents.py`: incident key and lifecycle (§9), alert dedupe with unique index and one `DuplicateKeyError` retry, `occurrence_total` attach for events without findings, `incident_logs` upsert bounded by `MAX_INCIDENT_LOG_ENTRIES`, the five separate totals, measured `detection_latency_ms`, paginated evidence query.
3. Replace the Phase 1 placeholder risk (`0`) with the real score; update tests.

**2b Authentication and audit**
4. `auth.py`, `audit.py`: first-run setup (once, atomic, terms acknowledgement, seed asset), Argon2id, sessions collection with absolute and idle expiry, cookie flags, CSRF header check, login lockout, role dependency, append-only audit writer. No default credentials.
5. Admin routers (`app/api/`): auth, health, settings, dashboard (real aggregations with defined windows and counting semantics), events, network summary, alerts, incidents (list, detail, events, log, status, notes), audit, rules, assets, users, legal.

**2c Response, Clear/Reset, SSE**
6. `response.py`: proposals when an incident reaches `high`/`critical`, approve/reject, apply `block_source`/`rate_limit`, TTL checked at request time, allowlist, release/extend, verification on the first subsequent blocked request (stores event id), `AUTO_CONTAIN` off by default, kill switch.
7. `labctl.py`: Clear preview and Clear, Reset with guard, run cancellation, verification and generation bump, exactly per SPEC §10. Scoped deletes only; no `drop`; `audit_logs` untouched.
8. `realtime.py`: in-process hub, thread-safe publish, `GET /api/stream` with named messages, ids, generation, heartbeat (SPEC §12). Publish from ingest, incidents, response and reset.
9. Tests (SPEC §18): risk vectors; 20 requests produce one alert per rule, one incident, one log; unrelated sources stay separate; incident survives a re-created app; auth setup-once, expiry (frozen clock), CSRF, role denial, lockout; containment (block, 429, TTL expiry, allowlist, whoami exempt, verification); Clear/Reset scope, permission, idempotent retry, audit preserved, fresh run afterwards; SSE dedupe ids and generation.

## Gate
- `pytest -q` green with real output.
- Scripted end-to-end through HTTP only: setup admin, execute `full-campaign` plan with httpx, show alerts, one incident with factors, the log document, a proposed action, approve, next request gets 403, action becomes `verified`, audit rows exist, Clear preview and Clear, baseline verified, a new run succeeds.
- OpenAPI at `/docs` lists exactly the SPEC §13 routes. Update TRACEABILITY and stop.

## After this gate (parallel work)
The backend contract is now stable. Phases 3, 4 and 5a can run in separate agents at the same time because they touch disjoint folders (`defense-center/`, `redlab/`, `backend/app/intel*`).
