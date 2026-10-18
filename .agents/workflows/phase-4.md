# Phase 4 - REDLAB attack centre (React + Tailwind, mobile first)

Description: Build the controlled scenario library, terminal and run workflow. Files only under `redlab/` and `backend/redlab_server.py`. Target time: 2.5 hours.

Read first: `docs/SPEC.md` §3, §10 (Runs), §13 (REDLAB), §15, §17 (acknowledgement), §20.

## Steps
1. Foundation: tokens and Tailwind mapping, local fonts, `lib/api.js` for `/redlab/api` and `/lab` (default target from `location.hostname`, `credentials:"omit"`, `mode:"cors"`, `cache:"no-store"`), status strip component (connection from a real `/lab/health` check, source IP from `/lab/whoami`, last HTTP status, blocked state).
2. Library: fetch `GET /redlab/api/scenarios`; search, category chips with counts computed from the definitions, status shown from the definition. Selecting only opens the scenario; it never runs.
3. Scenario panel: purpose, expected defensive signal (or "no alert expected" for controls), target, bounded parameter inputs, limits, pre-run review, first-time acknowledgement (renders `/api/legal/terms` summary and the three rules, posts `/acknowledge`), explicit Run, Stop.
4. Runner (`lib/runner.js`): executes a plan one request at a time with delays, `X-Lab-*` headers, `AbortController`, treats 403/429 as displayed results, stops on 409 `run_cancelled` / `run_budget_exceeded`, PATCHes progress, cancels via the API. After the plan, fetch the run and render three separate lines: Execution, Detection, Response. Mismatch between client-sent and server-observed is shown.
5. Pipeline and history: real stage state with timestamps; run history from `/redlab/api/runs`; honest outcomes (completed, failed, cancelled, undetected, blocked, partial).
6. Terminal (`lib/terminal.js`, pure, tested): exact grammar in SPEC §15, bounded buffer (`MAX_TERMINAL_LINES`), summarised repeats. Unknown input prints a message and does nothing.
7. Clear/Reset: read-only status with a link to the Defense Center Settings. No admin credentials in REDLAB.
8. Mobile: one column under 600 px with a bottom tab bar, 48 px targets, no hover-only actions. Terms and Privacy pages and footer links.
9. `vitest` for the terminal parser (every command, malformed input, injection attempts such as `run x; rm -rf`, non-private target rejection) and the runner (stops on 409, abort).

## Gate
- `npm run build` and `vitest` green; `redlab_server.py` serves the build on 9000.
- Run every one of the 16 scenarios against the live API at default parameters from the browser (browser agent or manual). Table the results: scenario, requests sent/observed, rules fired, expected, match yes/no. Controls must raise no alert.
- Show that the observed source IP equals the browser's machine; if a real phone is available, repeat on the phone and report the IP; otherwise write the manual steps and mark the phone test **unverified**.
- Screenshots from the running app into `docs/screenshots/`. Update TRACEABILITY and stop.
