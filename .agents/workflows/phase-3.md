# Phase 3 - Defense Center interface (React + Tailwind)

Description: Build the professional SOC console against the real APIs. Files only under `defense-center/` (plus `legal/` reads). Target time: 3 hours.

Read first: `docs/SPEC.md` §12, §13, §14. Do not change backend contracts; if one is wrong, report it instead of working around it.

## Steps
1. Foundation: token CSS and Tailwind mapping, local fonts, `lib/api.js` (fetch wrapper with credentials, CSRF header, 401 redirect, 503 degraded state), `lib/stream.js` (EventSource, dedupe by id, generation check, backoff 1/2/4/8/15 s, polling fallback after 2 failures), `useLive` hook, shared components from SPEC §14 item 5 (`SeverityChip`, `IpCell`, `TimeCell`, `DataTable`, `EmptyState`, `ErrorState`, `StaleBanner`, `Drawer`, `ConfirmDialog` with typed confirmation).
2. Shell: sidebar, top bar with global time range, health pills and stream state indicator, route guard, Setup and Login pages (setup includes the terms acknowledgement).
3. P0 pages: Dashboard (SPEC §14 panels, every metric with definition and window), Incidents list and detail (factor table, timeline, alerts, paginated evidence, consolidated log with five totals, notes, status control, printable Report view), Alerts (filters, acknowledge, close), Response (proposals, blocks with countdown, history, kill-switch state, Approve/Reject/Release/Extend), Audit Logs, Settings (DB status, limits, retention, lab state, allowlist, Clear and Reset dialogs with preview counts and typed confirmation).
4. P1 pages backed by existing APIs: Assets (admin CRUD), Users (admin CRUD), Network, Detection Rules, Terms, Privacy (render from `/api/legal/*`).
5. States: every page has loading skeleton, empty, error, stale/disconnected. Hostile strings render as text. Keyboard navigation and visible focus. `prefers-reduced-motion`.
6. `vitest`: stream client (dedupe, generation, backoff) and API wrapper CSRF behaviour.
7. Production build is served by the API at `http://<LAN-or-127.0.0.1>:8000/`.

Not in this phase: ATT&CK, Threat Intelligence, Attack Graph, AI Analyst pages (Phase 5b). They are not in the navigation yet.

## Gate
- `npm run build` and `vitest` green.
- Using the browser agent (or manual steps if unavailable): set up admin, run a REDLAB-style burst with `curl`/script, watch the dashboard update live without refresh, open the incident, approve the proposed block, see the countdown and `verified`. Capture screenshots of Dashboard, Incident detail and Response from the running app into `docs/screenshots/`.
- No console errors; no fabricated rows on an empty database (show the empty-state screenshot). Update TRACEABILITY and stop.
