# Phase 0 - Preflight, baseline and scaffold

Description: Verify the machine, record the baseline, scaffold backend and both frontends so everything builds and talks to real MongoDB. No product features yet. Target time: 45 minutes.

Read first: `ponytail.md` and `docs/SPEC.md` §0-§5, §20, §21. These are the only inputs; there is no earlier code or document.

## Steps
1. Write `docs/BASELINE.md` (40 lines max): files read, decisions taken from SPEC, assumptions, any ambiguity found. Do not invent anything.
2. Preflight and report versions: Python >= 3.10, Node >= 20, MongoDB. Ping MongoDB at `MONGODB_URI` with PyMongo. If `mongod` is missing or not running, stop and give the exact install or Docker command from SPEC §1. Never substitute another database.
3. Backend: venv, pinned `requirements.txt`, `.env.example`, `.gitignore` (`.env`, venv, node_modules, dist), `app/main.py`, `config.py` (validated settings from SPEC §4), `clock.py`, `database.py` (`init_db()` idempotent: ping, indexes from SPEC §5 for collections that exist so far, `settings` docs), `GET /api/health` returning `{api, mongo, time}`. Origin guard and CORS wiring from SPEC §3 (outermost CORS, `/api` same-origin only). Uvicorn flags per SPEC §3.
4. `defense-center/` and `redlab/`: Vite + React + Tailwind 3.4, token CSS and Tailwind mapping from SPEC §14 and §15, bundled IBM Plex fonts, router with one status page each that shows the real `/api/health` result (MongoDB up or down). REDLAB `host: true`, port 9000. `backend/redlab_server.py` serves `redlab/dist` with SPA fallback on 9000.
5. `scripts/start.ps1` and `scripts/start.sh`: detect the LAN IP (`LAN_IP` override), export `REDLAB_ALLOWED_ORIGINS`, build or start both UIs and the API, print real URLs.
6. Seed `docs/TRACEABILITY.md` with the 24 rows of SPEC §21 plus one row per requirement group in SPEC §0-§20, all `Not implemented`.
7. `git init`, first commit.

## Gate
- `pytest -q` passes (health route, `init_db()` twice without error, config validation).
- `npm run build` succeeds in both frontends.
- Start script runs; `curl http://127.0.0.1:8000/api/health` shows `mongo: ok`. Stop MongoDB: health shows `mongo: down`, process stays alive, DB routes would return 503. Restart MongoDB and show recovery.
- Both status pages open and show the real state. Report in the gate format, then stop.
