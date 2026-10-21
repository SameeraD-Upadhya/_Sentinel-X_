# Fix Phase 3 - Event loop, realtime and performance

Description: Stop the pipeline from blocking the event loop, fix the frozen live UI after restart, and cut refetch storms. Bugs: BUG-004, 010, 011, 024, 025, 026, 027. Read only those rows.

Depends on: Phase 2. Files: `backend/app/lab.py`, `main.py` (GateMiddleware only), `realtime.py`, `incidents.py` (`compute_incident_totals`), `ingest.py` (log lines), `defense-center/src/lib/stream.js`, `hooks/useLive.js` and the pages that call `useLive` (only to stabilise `eventTypes`), `defense-center/src/lib/*.test.js`. Protected: message names and payload shapes (SPEC §12).

## Tasks
1. BUG-004: make `lab_login` and `lab_search` plain `def` (body via `Body(...)`) or run the pipeline in `run_in_threadpool`; remove the sync Mongo read from the async middleware (thread or 1 s cache). Check: during a 60-request burst, time 20 calls to `/api/health`; report p95 before and after.
2. BUG-010: server sends a per-process `boot_id`; client dedupes by `(boot_id, id)` and calls `reload` once after every reconnect; guard `_seq` with a lock. vitest: simulated restart (ids reset) still delivers messages.
3. BUG-011: server coalesces `event` messages per 500 ms and caches the generation (refresh on reset); client debounces reload (trailing 500 ms) and uses stable `eventTypes`. Check: `/api/dashboard` calls during `request-burst` <= 3/s.
4. BUG-024: re-validate the session on each heartbeat; close the stream when invalid.
5. BUG-025: replace the in-Python totals with a Mongo `$group`.
6. BUG-026: replace silent `except: pass` with `logging.exception` where listed.
7. BUG-027: reproduce first (one test); fix only if it reproduces.
8. Gate: changed tests, full backend suite, defense-center build + vitest.

Acceptance: measured numbers reported; live UI still updates after an API restart (manual: restart uvicorn, run a scenario, no page reload). Commit `fix(phase-3): ...`, gate report, stop.
