# Phase 5 - ATT&CK, threat intelligence, attack graph, AI Analyst, reports

Description: Investigation intelligence. 5a is backend and can run in parallel with Phases 3 and 4. 5b is Defense Center UI and starts after Phase 3 passes its gate. Target time: 3 hours total.

Read first: `docs/SPEC.md` §13 (intelligence routes), §16, §17 (Report), §18.

## 5a Backend (`backend/app/intel.py`, `analyst.py`, `graph.py`, `report.py`, `scripts/build_attack_subset.py`)
1. Download the official Enterprise ATT&CK STIX bundle (verify the current URL), generate `data/attack_techniques.json` with `attack_version`, `retrieved_on` and only the mapped techniques. If the network is unavailable, stop and report; do not type IDs from memory. Test: every technique id and name used in code exists in the file.
2. Mapping logic with evidence conditions from SPEC §16; incidents store `technique_ids` only when justified; `GET /api/attack/techniques`, `/attack/coverage`.
3. Threat indicators: seed lab-authored indicators from `data/threat_indicators.json` (markers, scanner UA signatures); admin add; `GET/POST /threat-intel`, `/threat-intel/match`; the `threat_intel` risk factor uses real matches. No outbound lookups.
4. `GET /api/graph` from stored events and incidents only; deterministic node and edge schema from SPEC §16; sparse when data is sparse.
5. `POST /api/analyst/investigate`: retrieval, `observed` with record ids, `interpretation` with confidence and gaps, `proposed_actions`; citation validator; proposals become response actions only through the existing approve route (audited).
6. `GET /api/incidents/{id}/report?format=json|md` with caps and truncation labels.
7. Tests: dataset validation, mapping with and without evidence, graph has no edge without a record, fabricated citation is dropped/flagged, report caps, offline operation.

## 5b Frontend (`defense-center/`)
8. Pages: MITRE ATT&CK (version and date shown; coverage; technique, tactic, rule, incident, evidence, or "no direct mapping" with reason), Threat Intelligence (columns from SPEC §16, admin add form), Attack Graph (plain SVG, pan/zoom, node detail with record ids, live refresh on `graph` messages, honest sparse and empty states), AI Analyst (select incident, Observed Evidence and Interpretation blocks visibly separate, proposals with Approve), printable incident report view wired to `/report`.
9. Add these pages to the navigation only now that they work.

## Gate
- `pytest -q` and `npm run build` green with real output.
- Run `full-campaign`, then show: ATT&CK mappings on the incident, graph nodes/edges with their source record ids, the analyst output with validated citations, and the exported report size under the cap.
- Screenshots of ATT&CK, Graph and Analyst from the running app. Update TRACEABILITY and stop.
