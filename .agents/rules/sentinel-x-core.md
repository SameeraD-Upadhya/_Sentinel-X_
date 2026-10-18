# SENTINEL-X Core Rules (set Activation = Always On)

Build SENTINEL-X from a clean implementation: a local defensive SOC (**Defense Center**) plus a controlled test-traffic app (**REDLAB**). Full spec: `docs/SPEC.md` (cite `§n`). Code discipline: `ponytail.md`. Work only on the phase the user invokes (`/phase-N`), run its gate, report, then stop.

## Precedence
1. Latest user instruction. 2. `docs/SPEC.md`. 3. This file. 4. `ponytail.md`. This is a from-scratch build: `ponytail.md` and these prompt files are the only inputs. Do not assume any other document or old code exists.
Where `ponytail.md` says "no tests/docs unless requested" or "no neon", the SPEC overrides: the tests and documents it lists are required and REDLAB has a controlled neon-red accent. Record real conflicts and assumptions in `docs/BASELINE.md`; never choose silently.

## Fixed stack (no substitutions)
- Frontend, both apps: React 18, Vite, Tailwind CSS 3.4, JavaScript/JSX, in `defense-center/` and `redlab/`. Allowed extras only: react-router-dom, lucide-react, recharts (Defense Center), react-markdown, @fontsource/ibm-plex-sans and -mono, vitest.
- Backend: Python 3.10+, FastAPI, Uvicorn (one worker, `--no-proxy-headers`), Pydantic v2, PyMongo (sync, `tz_aware=True`), argon2-cffi, pytest, httpx.
- Database: local MongoDB only (`MONGODB_URI`, `MONGODB_DATABASE`). No SQLite, mock DB, in-memory store, cloud DB or silent fallback. Tests use the real database `sentinel_x_test`.
- No CDN, remote font/icon, analytics or outbound request in default configuration.

## Ports and API surfaces
API 8000 (also serves the built Defense Center). REDLAB UI 9000. Defense Center dev server 5173 proxies `/api`.
`/lab/*` = inert decoys, open on LAN. `/redlab/api/*` = run lifecycle, private peers only. `/api/*` = admin, session + CSRF, same-origin only. Admin lab controls are `/api/lab-control/*`, never under `/lab`.
REDLAB scenario traffic goes from the browser straight to `/lab/*` (never through a proxy) so the phone is the observed source IP.

## Truth rules
- No fabricated data. Every number, chart row, alert, graph edge, status and metric comes from MongoDB or a labelled live measurement. No data means an empty state.
- Keep these stages separate: observed, detected, alerted, correlated, response proposed, applied, verified. A later stage is never inferred from an earlier one.
- A "completed" run is not a defence success. Report execution, detection and response separately.
- Mark a requirement `Implemented` when the code exists and `Verified` only after you ran a test or the app and saw the result. Never write "tests pass" without running them. If something cannot be run here (real phone, LAN), say so and write the manual steps.

## Safety rules
- Inert, predefined lab traffic only, to `/lab/*` on loopback/RFC1918 targets, enforced server-side (`LAB_ALLOW_NON_PRIVATE_TARGETS=false`). No malware, exploit payloads, credential capture, scanning, `eval`, shell or template execution. Markers such as `SXLAB-SQLI-TEST-7f3a` are plain strings.
- Containment is application level only (403/429 on `/lab/*`). Never touch the OS firewall or routes. Never block the Defense Center, `/api`, `/redlab/api` or any UI. `/lab/whoami` and `/lab/health` are never blocked.
- Never store passwords, cookies, authorization headers or full bodies. Bound every stored and displayed string. Escape on render; never use `dangerouslySetInnerHTML`.
- Every limit (requests, concurrency, duration, payload, samples, feed rows, terminal lines, report size) is server-enforced and configurable.
- Clear and Reset: scoped deletes only, never `drop`, `audit_logs` never cleared, authenticated, confirmed, audited, verified afterwards.

## Engineering discipline
- Smallest correct design: functions over classes, direct PyMongo calls, no repository or service wrappers, no registries, no dependency injection, no unneeded files.
- Do not invent endpoints, fields or collections beyond the SPEC. If the SPEC is silent, choose the smallest option and record it in `docs/BASELINE.md`.
- No stubs, TODOs, `pass`, fake handlers or placeholder pages that look working. A page that is not built is not in the navigation.
- Detection rules are pure functions. Time comes from `app/clock.py` so tests can control it.
- Specific exceptions at boundaries (database, network, input). Never `except: pass`. A database failure is shown as a degraded state, never hidden.
- On failure: read the actual error, find the root cause, make the smallest fix, re-run the failing check. No random retries, no redesign for a local bug.
- Do not edit files outside the phase's scope. Commit at each gate with an imperative message.

## Known pitfalls (full list: SPEC §20)
CORS middleware outermost so 403/429/409 keep CORS headers; no PyMongo in `async def`; tz-aware datetimes; Uvicorn rewrites client IP from `X-Forwarded-For` unless `--no-proxy-headers`; CORS origins must include the detected LAN IP; Vite `host: true` for REDLAB; SSE must not be buffered by the dev proxy; thresholds, scenario defaults and expected rules come from one config and one alignment test.

## UI rules (SPEC §14, §15)
Defense Center: charcoal, steel-teal accent, dense tables, IBM Plex bundled locally, tabular numerals, 4 px grid, 1 px borders, 4-6 px radius, no gradients, glass, orbs or emoji; severity is colour + icon + text. REDLAB: glossy black, controlled neon-red accents, terminal-driven, mobile first, 48 px touch targets. Both: loading, empty, error and stale/disconnected states on every page, `prefers-reduced-motion`, AA contrast, no sample data, no marketing copy.

## Gate report (end of every phase, exactly this format)
1. Files created or changed. 2. Commands run with real, abridged output. 3. Rows updated in `docs/TRACEABILITY.md` (Not implemented / Implemented / Verified). 4. Open problems and anything not tested. Then stop and wait.
