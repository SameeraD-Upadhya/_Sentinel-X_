# SENTINEL-X Requirements Traceability Matrix

> Seeded per SPEC §21 and Phase 0 step 6. All requirements initialised to `Not implemented`. Updates occur as phases deliver and verify implementations.

## 1. Primary Requirements (SPEC §21)

| Req # | Requirement Description | Phase | Implementing Artifacts | Test / Evidence | Status |
|---|---|---|---|---|---|
| 1 | Event ingestion including blocked requests | 1 | `backend/app/ingest.py`, `backend/app/lab.py` | `test_gate_limits_and_cors`, `test_fingerprint_grouping_and_counts`, real curl /lab/search | Verified |
| 2 | Detection rules aligned to scenario thresholds | 1 | `backend/app/rules.py`, `backend/app/scenarios.py` | `test_scenario_alignment` (all 16 scenarios pass), `test_det_*` threshold tests | Verified |
| 3 | Risk scoring | 2 | `backend/app/risk.py` | Minimal risk_score: 0 stored in Phase 1 incidents; full risk engine in Phase 2 | Implemented (Phase 1 minimal) |
| 4 | Incident correlation with persisted state | 2 | `backend/app/incidents.py` | Minimal incident creation with category/rule/run tracking; full lifecycle in Phase 2 | Implemented (Phase 1 minimal) |
| 5 | Containment with expiry and audit | 2 | `backend/app/response.py` | Containment reader in ingest.py; actions creation in Phase 2 | Not implemented |
| 6 | Live dashboard with SSE and polling fallback | 2, 3 | `backend/app/realtime.py`, `defense-center/src/pages/Dashboard.jsx` | — | Not implemented |
| 7 | Incident investigation (timeline, linked alerts, risk reasons, evidence, response history) | 2, 3 | `backend/app/api/incidents.py`, `defense-center/src/pages/IncidentDetail.jsx` | — | Not implemented |
| 8 | AI Analyst (database evidence, audited approvals) | 5 | `backend/app/analyst.py`, `defense-center/src/pages/Analyst.jsx` | — | Not implemented |
| 9 | Network page | 3 | `backend/app/api/network.py`, `defense-center/src/pages/Network.jsx` | — | Not implemented |
| 10 | Attack graph from real relationships | 5 | `backend/app/graph.py`, `defense-center/src/pages/AttackGraph.jsx` | — | Not implemented |
| 11 | Detection Rules page | 3 | `backend/app/api/rules.py`, `defense-center/src/pages/Rules.jsx` | — | Not implemented |
| 12 | REDLAB browser-originated traffic | 1, 4 | `backend/app/scenarios.py`, `backend/app/runs.py` | 16 scenario plans, run lifecycle, budget/cooldown/target validation verified | Implemented |
| 13 | Mobile/LAN support, CORS, source IP | 0, 1, 4, 6 | `scripts/start.ps1`, `scripts/start.sh`, `backend/app/main.py` | Outermost CORS on 200/400/403/413/429/503 verified; LAN IP start scripts | Verified |
| 14 | Threat intelligence | 5 | `backend/app/intel.py`, `backend/app/data/threat_indicators.json` | — | Not implemented |
| 15 | ATT&CK mapping | 5 | `backend/app/data/attack_techniques.json`, `scripts/build_attack_subset.py` | — | Not implemented |
| 16 | Reports | 5, 6 | `backend/app/report.py`, `defense-center/src/pages/Report.jsx` | — | Not implemented |
| 17 | Authentication and session expiry | 2 | `backend/app/auth.py`, `backend/app/database.py` | — | Not implemented |
| 18 | RBAC | 2 | `backend/app/auth.py` | — | Not implemented |
| 19 | CSRF | 2 | `backend/app/auth.py`, `backend/app/main.py` | — | Not implemented |
| 20 | Audit logs | 2 | `backend/app/audit.py` | — | Not implemented |
| 21 | Simulator safety enforced on the server | 1, 2 | `backend/app/runs.py`, `backend/app/lab.py` | Target validation, acknowledgement gate (428), run budget, cancel (409), password safety | Verified |
| 22 | Privacy and terms | 6 | `legal/terms.md`, `legal/privacy.md` | — | Not implemented |
| 23 | Automated tests | 0-6 | `backend/tests/` | 36/36 automated pytest tests passing | Verified |
| 24 | Documentation | 6 | `docs/` | — | Not implemented |

## 2. Specification Structural Groups (SPEC §0–§20)

| Section | Group Title | Primary Target Files | Status |
|---|---|---|---|
| §0 | Precedence, scope and priorities | `docs/SPEC.md`, `docs/BASELINE.md` | Verified |
| §1 | Stack (fixed) | `backend/requirements.txt`, `package.json` | Verified |
| §2 | Repository layout | Directory structure | Verified |
| §3 | Processes, ports, API surfaces, CORS, source IP | `backend/app/main.py`, `scripts/start.ps1` | Verified |
| §4 | Configuration | `backend/app/config.py` | Verified |
| §5 | MongoDB datastore | `backend/app/database.py` | Verified |
| §6 | Ingestion pipeline | `backend/app/ingest.py` | Verified |
| §7 | Detection rules | `backend/app/rules.py` | Verified |
| §8 | Risk engine | `backend/app/risk.py` | Not implemented |
| §9 | Alerts, incidents, one incident / one log | `backend/app/incidents.py` | Implemented (Phase 1 minimal) |
| §10 | Response, runs, Clear / Reset | `backend/app/runs.py`, `backend/app/response.py` | Implemented (Runs portion verified) |
| §11 | Authentication, authorisation, security | `backend/app/auth.py` | Not implemented |
| §12 | Real-time SSE | `backend/app/realtime.py` | Not implemented |
| §13 | API contract | `backend/app/lab.py`, `backend/app/runs.py` | Implemented (Lab & REDLAB surfaces verified) |
| §14 | Defense Center UI | `defense-center/src/` | Implemented (Phase 0 status page) |
| §15 | REDLAB simulator UI | `backend/app/scenarios.py`, `redlab/src/` | Implemented (Phase 0 status page & scenarios) |
| §16 | Intelligence (ATT&CK, threat intel, graph, analyst) | `backend/app/intel.py`, `analyst.py`, `graph.py` | Not implemented |
| §17 | Reports, retention, legal | `backend/app/report.py`, `scripts/purge.py`, `legal/` | Not implemented |
| §18 | Testing and quality gates | `backend/tests/` | Verified |
| §19 | Documents | `docs/` | Implemented (Baseline, Traceability, Spec) |
| §20 | Pitfall checklist | Architecture & validation checks | Verified |
