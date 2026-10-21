# IMPROVEMENT_ROADMAP.md

| Phase | Theme | Bugs | Depends on | Est. | Parallel |
|---|---|---|---|---|---|
| 1 | Baseline and crash fixes | 003, 006, 007, 015, 016 | - | 1.5 h | - |
| 2 | Run lifecycle, incident integrity | 001, 002, 005, 013, 017, 018, 019, 028 | 1 | 2.5 h | - |
| 3 | Event loop, realtime, performance | 004, 010, 011, 024, 025, 026, 027 | 2 | 2 h | - |
| 4 | Containment, Clear/Reset, users | 008, 009, 014, 021, 022, 033 | 3 | 2 h | with 5 |
| 5 | Dynamic UI and dashboard | 012, 029, 030 + UX list | 3 | 3 h | with 4 |
| 6 | Hardening and hygiene | 020, 023, 031, 034, 035 | 4 | 1.5 h | - |
| 7 | Regression tests, docs, final validation | 032 + sweep | 1-6 | 2 h | - |

| UI 1 | Design system, color scheme, light/dark theme | hard-coded colors (13 files) | 3 (before 5) | 1.5 h | with 4 |
| UI 2 | Defense Center dynamic UI polish | UX list in UI_REDESIGN_SPEC §4 | 5, UI 1 | 2 h | with 6 |
| UI 3 | REDLAB redesign | UX list in UI_REDESIGN_SPEC §5 | 2, UI 1 | 1.5 h | with 4-6 |
| any | `/fix-bug` intake | new bugs | - | 15-30 min each | - |

Order rationale: crashes and startup safety first (1); data integrity before anything that displays data (2); performance and the realtime channel before UI work that depends on it (3, 5); destructive operations after counters are trustworthy (4); cleanup last (6); proof at the end (7). Sequential order: 1, 2, 3, UI 1, 4 (or 5 in parallel), 5, UI 3, UI 2, 6, 7. Bug-fix phases about 14.5 h; UI workflows add about 5 h.

Rollback: one commit per phase (`git revert <sha>`). Risks: phase 2 touches the ingestion path (run the high-volume test at its gate); phase 3 changes the SSE contract additively (`boot_id`), keep message names; phase 4 touches deletes (test only against `sentinel_x_test`).
