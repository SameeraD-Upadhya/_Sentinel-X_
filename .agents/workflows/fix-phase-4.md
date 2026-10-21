# Fix Phase 4 - Containment, Clear/Reset, users

Description: Make containment state correct and Clear/Reset safe. Bugs: BUG-008, 009, 014, 021, 022, 033. Read only those rows. May run in parallel with Phase 5 (disjoint folders) after Phase 3.

Depends on: Phase 3. Files: `backend/app/labctl.py`, `response.py`, `ingest.py` (`check_containment` only), `api/response.py`, `api/records.py`, `database.py` (only if an index is needed), tests. Protected: `audit_logs` (never deleted), the 403/429 semantics for `/lab/*`, `/lab/whoami` and `/lab/health` exemption.

## Tasks
1. BUG-009: expire actions when the block expires; approve only from `proposed` (409 otherwise); real risk score and incident validation on manual proposals; `created_at`; only open/investigating -> contained. Tests: approve rejected -> 409; after TTL a new proposal is possible.
2. BUG-008: run-scope Clear by event `run_id` -> incident ids -> alerts/logs; do not delete incidents that include other runs (report them); real drain wait (poll up to 5 s); restore the previous `lab_enabled`; leave disabled on failed verification; verify both scopes; audit failures too. Tests: two runs, clear one, other intact with no orphans; kill switch stays off after Clear.
3. BUG-014: last-admin guard also for role change. BUG-033: delete sessions on password change; refuse to delete an asset referenced by incidents; incident asset id from configuration, not a literal.
4. BUG-021: allowlist accepts IP or CIDR via `ipaddress`, 422 on invalid.
5. BUG-022: apply `RATE_LIMIT_PER_10S` to `rate_limit` entries (count per source per 10 s).
6. Gate: changed tests, full backend suite. Manual script: approve block -> 403 -> verified -> wait/expire -> new proposal possible -> Clear(run) -> Reset.

Acceptance: Verify columns pass; Clear/Reset leave no orphan documents (report counts per collection). Commit `fix(phase-4): ...`, gate report, stop.
