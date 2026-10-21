# Fix Phase 5 - Dynamic UI and dashboard

Description: Make the Defense Center UI consistent, responsive and live, and implement the missing dashboard panels. Bugs: BUG-012, 029, 030 plus the recommendations below. Frontend + `backend/app/api/dashboard.py` only.

Depends on: Phase 3 (useLive/stream) and UI 1 (`/ui-1-design-system`) so charts use the color tokens. Files: `defense-center/src/**` (layout, pages/Dashboard.jsx, components/common, styles), `backend/app/api/dashboard.py`. Protected: API routes other than additive dashboard fields; design tokens in SPEC §14 (colours, fonts).

## Tasks
1. BUG-012 backend: one definition of active incident (open, investigating, contained) for KPI and queue; sort by risk in the query; add `volume` (time buckets x severity) and `risk_trend` computed from stored data; feed limit from settings.
2. BUG-012 frontend: add event-volume stacked bar, risk trend and top-rules charts with the existing recharts dependency; each panel shows its definition and window; empty state when no data; no fabricated values.
3. BUG-029: collapsible sidebar below `lg` (drawer on mobile), table containers scroll horizontally, top bar usable at 390 px.
4. Dynamic UI recommendations (do all, keep each small): global time range drives all dashboard panels; connection pill shows Live/Reconnecting/Polling with last-message time; loading skeletons instead of blank panels; `StaleBanner` when data is older than 30 s; new-row highlight <= 200 ms with reduced-motion off switch; every page has loading/empty/error states; keyboard focus visible; route-level `ErrorBoundary` so one page crash never blanks the shell.
5. BUG-030: lazy-load Graph, ATT&CK, Analyst and chart pages with `React.lazy`.
6. Gate: `npm run build` (report bundle sizes before/after), `npx vitest run`, then browser check at 1440, 768 and 390 px of Dashboard, Incidents, Response, Users, Assets, Audit, Settings with a populated and an empty database; report console errors (expected: none). Save screenshots to `docs/screenshots/` only if a browser tool is available.

Acceptance: KPI counts equal the queue; charts render real data; no horizontal page scroll at 390 px; main bundle smaller than 505 kB. Commit `fix(phase-5): ...`, gate report, stop.
