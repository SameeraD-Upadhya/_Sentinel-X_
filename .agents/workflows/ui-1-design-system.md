# UI 1 - Design system, color scheme and theme (both apps)

Description: Implement the new color tokens and the light/dark/system theme, and remove hard-coded colors. Spec: `docs/improve/UI_REDESIGN_SPEC.md` sections 1-3 and 6 (read only those). Rules: `.agents/rules/sentinel-x-improve.md`.

Depends on: Phase 3 gate. Run BEFORE Fix Phase 5 so its charts use the tokens. Files: `defense-center/src/styles/tokens.css`, `index.css`, `tailwind.config.js`, `index.html`, `components/common/SeverityChip.jsx`, `StaleBanner.jsx`, `components/layout/TopBar.jsx`, `pages/auth/Login.jsx`, `Network.jsx`, `Dashboard.jsx`, `Response.jsx`, `IncidentDetail.jsx`, `LegalPage.jsx`, `MitreAttack.jsx`, `Events.jsx`; `redlab/src/styles/tokens.css`, `tailwind.config.js`, `components/StatusStrip.jsx`, `pages/LegalPage.jsx`, `RunHistory.jsx`, `ScenarioDetail.jsx`, `ScenarioLibrary.jsx`. Protected: layout, copy, behavior, API calls, fonts.

## Tasks
1. Defense Center `tokens.css`: dark values, light values under `:root[data-theme="light"]` and `@media (prefers-color-scheme: light)`, `color-scheme`, new tokens (`success, warning, focus, chart-grid, chart-axis`); map new tokens in `tailwind.config.js`.
2. No-flash inline script in `index.html`; `useTheme` hook (System/Light/Dark, `sx_theme`, try/catch); toggle button in `TopBar.jsx` with an accessible label.
3. Replace every hard-coded hex and Tailwind palette color class in the listed files with tokens (`text-success`, `bg-critical/15`, ...). `SeverityChip` uses token + icon + text. Keep one change per file; no layout edits.
4. REDLAB `tokens.css`: new values from spec section 3 (`--neon-text`, `--success`, `--warning`, `--critical`); replace Tailwind palette classes in the listed files; terminal result colors per spec.
5. Measure contrast: run a 15-line Python script (WCAG formula) over each text token vs `--surface` and `--raised` for both themes and the REDLAB set; every pair >= 4.5:1. Report the table. Adjust a token only if a pair fails.
6. Gate: `grep -rnE "#[0-9A-Fa-f]{6}|emerald|amber-|red-[0-9]|blue-[0-9]|sky-|yellow-|rose-" src` in both apps (only token files may match); both builds; both vitest; browser check (if available) of Dashboard, Incidents, Response, Settings in dark and light, and REDLAB Library + Terminal. Screenshots to `docs/screenshots/` only if a browser tool exists.

Acceptance: both themes readable, no flash on load, contrast table all >= 4.5, grep clean, builds green. Commit `style(ui-1): ...`, gate report, stop.
