# Phase 1 - Lab endpoints, ingestion and detection (backend data path)

Description: Implement the inert `/lab/*` surface, the full ingestion pipeline, sliding windows, all seven detection rules and the REDLAB run API. Backend only. Target time: 3 hours.

Read first: `docs/SPEC.md` §3, §5, §6, §7, §10 (Runs), §13 (Lab and REDLAB routes), §15 (scenario table), §18, §20.

## Steps
1. `lab.py`: the decoy routes in SPEC §13 and §7 (fixed JSON, no filesystem, no query execution; `/lab/login` always 401; `/lab/whoami` returns the real source, block state and kill-switch state).
2. Gate middleware, source-IP resolution (socket peer, trusted-proxy XFF only), body/path/header caps, CORS for `/lab` and `/redlab/api` only from `REDLAB_ALLOWED_ORIGINS`, origin guard for `/api`.
3. `ingest.py`: the pipeline in SPEC §6 steps 1-9 for events, fingerprint grouping with bounded samples, `detection_windows` upserts (1-second buckets, TTL), classification into categories, sanitising (never store passwords or bodies). Containment checks may read `blocked_sources` but creating blocks is Phase 2.
4. `rules.py`: seven pure rules with the defaults in SPEC §4 and §7, window reader aggregate, marker/UA/decoy lists in one place. Findings are returned and recorded as alerts under a minimal incident record created by `incidents.py` (the full risk and log logic arrives in Phase 2; store `risk_score: 0` with an empty factor list until then and label it in TRACEABILITY).
5. `scenarios.py`: the 16 scenario definitions in SPEC §15 as data. `runs.py` and the `/redlab/api` routes: catalog, config, status, acknowledge, create/list/get/patch/cancel runs with caps, cooldown, one active run per source, target validation, acknowledgement gate (428), watchdog, run budget enforcement in the pipeline, honest outcome evaluation from MongoDB.
6. Tests from SPEC §18 for this phase: every rule at threshold -1/0/+1 with a frozen clock; scenario alignment test (each plan executed through the test client fires exactly its expected rules; controls fire none); fingerprint and count accuracy (20 similar requests); XFF with and without trusted proxy; CORS allow/deny/preflight including CORS headers on 403/409/413/503; body/header limits; run budget, cancel, cooldown, target validation; hostile strings stored bounded; MongoDB down gives 503.

## Gate
- `pytest -q` green with real output pasted.
- Start the API, run `curl` against `/lab/whoami`, `/lab/ping`, a decoy path, a marker request, and show the resulting documents with `mongosh` or a PyMongo one-liner (event group, window bucket, alert).
- Confirm no password value appears in any collection. Update TRACEABILITY and stop.
