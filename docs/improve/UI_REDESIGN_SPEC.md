# UI_REDESIGN_SPEC.md - color system and dynamic UI (SENTINEL-X)

Audit facts (code-read): both apps use CSS-variable tokens (`src/styles/tokens.css` mapped in `tailwind.config.js`), **dark only** (no light theme, no `color-scheme`, no theme switch). Defense Center has no `success`/`warning` token: Tailwind palette classes (`emerald-*`, etc.) are used in 13 files (`TopBar, Response, IncidentDetail, LegalPage, MitreAttack, Network, Dashboard, Events`; REDLAB `StatusStrip, LegalPage, RunHistory, ScenarioDetail, ScenarioLibrary`), and hard-coded hex values in `SeverityChip, StaleBanner, TopBar, Login, Network, Dashboard`. Keep the existing token names; add the missing ones. Do not change fonts (IBM Plex), radius (4/6 px) or the 4 px grid.

## 1. Defense Center palette (all pairs measured >= 4.5:1; chip text is measured on its 12 % tint)

| Token | Dark (default) | Light |
|---|---|---|
| `--bg` | #0B0F14 | #F4F6F9 |
| `--surface` | #121820 | #FFFFFF |
| `--raised` | #19212B | #EEF2F6 |
| `--border` | #263140 | #D5DCE5 |
| `--text` | #E8EDF3 | #141A22 |
| `--muted` | #98A5B3 | #52606F |
| `--accent` (teal) | #4DB6C4 | #0A6E7D |
| `--success` (new) | #3FB27F | #17714B |
| `--warning` (new) | #E0A93B | #7A5000 |
| `--critical` | #F5656A | #B72A30 |
| `--high` | #F59A4A | #9E4A09 |
| `--medium` | #E0B343 | #7A5900 |
| `--low` | #58A6E0 | #17639F |
| `--info` | #8B97A5 | #4F5D6C |
| `--focus` (new) | `--accent` | `--accent` |

Semantic rules: green = verified/healthy only; red = critical or destructive only; amber = warning/stale; teal = interactive/selected; severity is always colour + icon + text (never colour alone). Chips: text = token, background = token at 12 % alpha, border = token at 30 %. Charts: series colours come from tokens (`--accent, --medium, --critical, --low, --success, --high`), fixed order, legend + tooltip text, no purple/violet, no gradients.
New tokens `--chart-grid` (= `--border`) and `--chart-axis` (= `--muted`).

## 2. Theme mechanism (Defense Center)
`:root` holds dark values; `:root[data-theme="light"]` light values; `@media (prefers-color-scheme: light)` applies light to `:root:not([data-theme="dark"])`. Set `color-scheme` per theme. Top-bar toggle cycles System / Light / Dark, stored in `localStorage` (`sx_theme`, wrapped in try/catch). A 5-line inline script in `index.html` sets `data-theme` before first paint (no flash). Charts and the print view read tokens, so they follow the theme; the printed report always uses light.

## 3. REDLAB palette (dark only, controlled neon)
Keep: bg #090B11, surface #13151D, raised #1B1118, border #30232A, text #F4F6FA, warm #FFEBB9. Change: `--muted` #A5A7B0 (7.6:1), `--neon` #FF2D55 for fills/borders/glow, **new `--neon-text` #FF4A6B** for text and icons on dark (5.6:1), `--coral` #FF7A5C, new `--success` #38C98A, `--warning` #FFC24B, `--critical` #FF5C6C. Gloss `inset 0 1px 0 rgba(255,235,185,.06)`; glow `0 0 0 1px var(--neon), 0 0 12px rgba(255,45,85,.35)` on the single active control only. HTTP result colours in the terminal: 2xx success, 3xx warm, 401/403/429 warning, 404 muted, 5xx critical, client error coral.

## 4. Dynamic UI behaviours (Defense Center)
- **Live feedback without faking data:** a new feed/queue row gets a <= 200 ms highlight (`--accent` at 15 % fading out); a changed KPI value flashes its text colour once (<= 300 ms). No count-up animations. Disabled under `prefers-reduced-motion`.
- **Freshness:** each panel header shows `Updated hh:mm:ss`; `StaleBanner` after 30 s without data; connection pill: Live / Reconnecting / Polling / Offline.
- **Loading:** skeleton blocks the same size as the content; never a blank panel.
- **Density:** compact/comfortable toggle in tables, persisted (`sx_density`).
- **Dashboard grid (12 columns):** KPI strip (6 tiles) -> volume chart (8) + top rules (4) -> incident queue (8) + active containment (4) -> live feed (12). Queue rows carry a severity left border and a risk bar (width = real risk 0-100).
- **Incident detail:** sticky header (id, status control, severity chip, risk number), section anchors (Summary, Timeline, Alerts, Evidence, Log, ATT&CK, Response, Notes, Report), factor table with points bars.
- **Responsive:** sidebar collapses below `lg` into a drawer; tables scroll horizontally inside their container; touch targets >= 40 px under `md`.
- **Accessibility:** visible `:focus-visible` ring in `--focus`; AA contrast; `aria-live="polite"` only on the connection pill and toasts; no motion required to understand state.

## 5. REDLAB dynamic UI
Scenario cards: left border by category colour (token), title, expected rules, "control" tag for negative controls. Run pipeline: stage dots (pending / active with a CSS pulse / done / failed) timestamped from real events. Result trio: Execution, Detection, Response as three separate cards with distinct semantic colours; a control that raises no alert shows a success "detector held" state. Terminal: prompt `--neon-text`, output `--text`, timestamps `--muted`, results coloured per section 3, bounded buffer. Mobile: bottom tab bar (Library, Scenario, Terminal, History), 48 px targets, status strip pinned.

## 6. Done when
No hard-coded hex or Tailwind palette colour classes remain in components (`grep -rnE "#[0-9A-Fa-f]{6}|emerald|amber-|red-[0-9]|blue-[0-9]|sky-|yellow-|rose-" src` returns only the token files); both themes render every page without unreadable text; both builds green; contrast table re-measured with the commands in the phase file and reported.
