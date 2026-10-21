# UI 3 - REDLAB redesign (color, scenario cards, pipeline, terminal, mobile)

Description: Apply the REDLAB palette and dynamic behaviors. Spec: `docs/improve/UI_REDESIGN_SPEC.md` sections 3 and 5 (read only those). Rules: `.agents/rules/sentinel-x-improve.md`.

Depends on: Fix Phase 2 (run lifecycle) and UI 1. Files: `redlab/src/**` only. Protected: runner logic, terminal grammar, API calls, limits.

## Tasks
1. Scenario cards in `ScenarioLibrary.jsx`: category left border (tokens), title, expected rules, "control" tag; search and category chips keep their behavior.
2. Pipeline in `ScenarioDetail.jsx`: stage dots pending / active (CSS pulse) / done / failed from the real run state and timestamps; reduced-motion shows a static ring.
3. Result trio (Execution, Detection, Response) as three cards with distinct semantic colors; control scenarios with no alert show "detector held" (success); never merge the three.
4. Terminal: prompt `--neon-text`, per-status colors from the spec, timestamps muted, bounded buffer unchanged.
5. Glow only on the single active control; remove other glows.
6. Mobile (<= 600 px): bottom tab bar (Library, Scenario, Terminal, History), 48 px targets, pinned `StatusStrip`; no hover-only actions.
7. Gate: build, vitest, grep for hard-coded colors (only `tokens.css` may match), run `auth-burst` and `auth-below-threshold` in the browser and check the three result states at 390 px and 1440 px.

Acceptance: contrast >= 4.5 on all text; stage dots reflect real state; controls render as success when no alert fires; no horizontal scroll at 390 px. Commit `feat(ui-3): ...`, gate report, stop.
