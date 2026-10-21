# UI 2 - Defense Center dynamic UI and layout polish

Description: Make the console feel live and consistent without faking data. Spec: `docs/improve/UI_REDESIGN_SPEC.md` section 4 (read only that). Rules: `.agents/rules/sentinel-x-improve.md`.

Depends on: Fix Phase 3, UI 1 and Fix Phase 5 gates. Files: `defense-center/src/components/**`, `pages/Dashboard.jsx`, `Incidents.jsx`, `IncidentDetail.jsx`, `Response.jsx`, `hooks/*`, `styles/index.css`. Protected: API contracts, stream/useLive semantics from Phase 3, token values from UI 1.

## Tasks (one small change set each)
1. `Panel` header component: title, definition tooltip, window, `Updated hh:mm:ss` from the last successful fetch.
2. Skeleton component sized to content; use it in Dashboard, Incidents, Alerts, Response, Audit.
3. Live feedback: `useFlash(value)` hook adds a CSS class for <= 300 ms when a KPI value changes; new feed/queue rows get the <= 200 ms highlight; both disabled by `prefers-reduced-motion`. No count-up.
4. Connection pill: Live / Reconnecting / Polling / Offline + last message time, `aria-live="polite"`.
5. Density toggle (compact/comfortable) in `DataTable`, persisted as `sx_density`.
6. Incident queue rows: severity left border, risk bar from the real score, row opens the drawer.
7. Incident detail: sticky header (id, status control, severity chip, risk), section anchors, factor table with points bars.
8. Consistent empty and error states on every page (same components); route-level `ErrorBoundary` (keep the existing one).
9. Print stylesheet: force light theme tokens, hide nav and controls.
10. Gate: build, vitest, browser pass at 1440 / 768 / 390 px in dark and light with populated and empty data; report console errors (expect none) and bundle size change.

Acceptance: panels show freshness; no blank loading states; no fabricated numbers; reduced-motion respected; both themes pass a visual check. Commit `feat(ui-2): ...`, gate report, stop.
