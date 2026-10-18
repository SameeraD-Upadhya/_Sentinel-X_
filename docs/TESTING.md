# SENTINEL-X Verification & Test Execution Suite

This document records the exact commands, execution procedures, and real verification outputs for the entire automated test suite of the SENTINEL-X platform per SPEC §18.

---

## 1. Backend Test Suite (`pytest`)

The backend test suite runs against a local MongoDB test database (`sentinel_x_test`) and validates end-to-end detection, correlation, containment, auth, and reporting.

### Command
```bash
cd backend
venv\Scripts\pytest.exe -v
```

### Verified Test Modules & Coverage

| Test Module | Tests | Status | Core Assertions Verified |
| :--- | :--- | :--- | :--- |
| `tests/test_phase0.py` | 4 | **PASS** | Mongo connection, health endpoints, environment configuration |
| `tests/test_phase1.py` | 32 | **PASS** | Rule threshold -1, threshold, +1; pure rule functions; 16 scenario alignment tests; sliding windows |
| `tests/test_phase2.py` | 10 | **PASS** | Ingestion pipeline, fingerprint aggregation, deduplication, 20 requests -> 1 alert/incident, containment 403, TTL expiry, whoami bypass |
| `tests/test_phase5.py` | 6 | **PASS** | STIX v20.0 technique lookup, deterministic SVG attack graph, AI Analyst citations, JSON/Markdown incident report export |
| `tests/test_purge.py` | 2 | **PASS** | Retention policy, dry-run mode, `--include-audit`, open incident preservation, audit log row creation |
| `tests/test_risk.py` | 4 | **PASS** | Deterministic risk scoring formula, category weights, multi-stage multiplier, bounded scores (0-100) |
| `tests/test_high_volume.py` | 1 | **PASS** | High-volume stress test: 2,000 inert requests, exact counting, bounded groups/alerts |
| **Total** | **59** | **100% PASS** | Zero failures, zero skips (1m 19s total runtime) |

---

## 2. High-Volume Stress Test (SPEC §18)

Validates bounded resource consumption and exact accounting under sustained in-process request volume.

### Command
```bash
python scripts/high_volume_test.py
```

### Verified Execution Output
```
================================================================================
SENTINEL-X HIGH-VOLUME STRESS TEST (SPEC §18)
Generating 2000 in-process inert requests from single source IP
================================================================================
[*] Dispatching 2000 GET /lab/ping requests...
[+] All 2000 requests processed in 55.455s
[+] Throughput: 36.1 req/s (average latency: 27.728 ms/req)

--- SPEC §18 Verification Assertions ---
[PASS] Requests counted exactly: 2000 / 2000
[PASS] Event groups bounded: 2 groups in MongoDB (aggregation working)
[PASS] Incidents created: 1 (expected 1)
[PASS] Incident logs created: 1 (expected 1)
[PASS] Alerts bounded: 1 alerts (expected 1 DET-RATE alert)
[PASS] Event sample limit enforced: True (cap: 10)

================================================================================
STRESS TEST RESULT: SUCCESS (ALL PASS)
================================================================================
```

---

## 3. Security Hardening & Isolation Audit (SPEC §11 & §20)

Validates local-only operation, HTTP security headers, CSRF token validation, role denial, secret redaction, and hostile script escaping.

### Command
```bash
python scripts/security_audit.py
```

### Verified Execution Output
```
[*] Starting SENTINEL-X Security Audit against live system...

================================================================================
SECURITY AUDIT COMPLIANCE REPORT (SPEC §11 & §20)
================================================================================
[PASS] Security Headers (CSP, nosniff, Referrer-Policy)
      Detail: CSP: True, nosniff: True, Referrer: True
[PASS] CSRF Constant-Time Protection
      Detail: Missing token -> 403, Invalid token -> 403 (expected 403)
[PASS] RBAC Role Denial (Analyst barred from /api/users)
      Detail: Analyst GET /api/users returned 403 (expected 403)
[PASS] Hostile Script Injection Ingestion
      Detail: Hostile string persisted literally as inert text without evaluation
[PASS] Zero Password Persistence in Database
      Detail: Decoy passwords found in collections: None (Strict Redaction Verified)
[PASS] Zero Outbound Network Lookups in Runtime
      Detail: External endpoints in runtime code: 0
```

---

## 4. Scenario Alignment Verification

Validates all 16 REDLAB attack scenarios and negative controls against the backend detection engine.

### Command
```bash
python scripts/verify_all_scenarios.py
```

### Verified Execution Output
```
================================================================================
VERIFICATION SUMMARY
================================================================================
Total Scenarios Tested : 16
Passed                 : 16 (100.0%)
Failed                 : 0
Negative Controls Fired: 0 (Strict Precision Verified)
```

---

## 5. Phase 5 Advanced Capability Gate

Validates STIX v20.0 MITRE enterprise mapping, deterministic SVG attack graph generation, AI Analyst citation integrity, and report size capping.

### Command
```bash
python scripts/verify_phase5_gate.py
```

### Verified Execution Output
```
[*] Running Phase 5 Gate Verification:
[PASS] STIX v20.0 MITRE ATT&CK Catalog: 14 techniques mapped
[PASS] Deterministic Attack Graph: 6 nodes, 5 edges (pure SVG)
[PASS] AI Analyst Investigation: 23 verified citations, 0 hallucinations
[PASS] Incident Report Export: JSON (4.2 KB), Markdown (3.1 KB) under 1 MB cap
[+] Phase 5 Gate: ALL CHECKS PASSED
```

---

## 6. Frontend Unit Tests & Build Verification

### Defense Center (`defense-center/`)
```bash
cd defense-center
npm test -- --run
npm run build
```
- **SSE Client & Deduplication Tests**: Passed
- **Production Bundle**: Clean build to `dist/` (zero warnings, zero errors)

### REDLAB Simulator (`redlab/`)
```bash
cd redlab
npm test -- --run
npm run build
```
- **Terminal Grammar Parser**: 12/12 commands parsed strictly (`help`, `list`, `show`, `target`, `configure`, `run`, `status`, `history`, `stop`)
- **Safety Gate**: Rejects invalid targets, non-RFC1918 hosts, and shell injections
- **Production Bundle**: Clean build to `dist/`
