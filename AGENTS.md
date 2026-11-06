# SENTINEL-X AI Agent Invariants & Operational Guide

> **Audience:** Any AI coding agent (Google Antigravity, Claude Code, Cursor, Codex) working on this codebase.

---

## 1. Instruction Precedence & Governing Documents

1. **System & Platform Safety Constraints** (Highest priority).
2. **Explicit User Directives:**
   - **STRICT:** **Never perform `git commit` or `git push`** unless explicitly instructed by the user.
   - Maintain token efficiency and persist all findings/progress in [`docs/audit/EXECUTION_TRACKER.md`](file:///d:/Projects/_Sentinel-X_/docs/audit/EXECUTION_TRACKER.md).
3. **`ponytail.md` (v2.0.0):** Mandatory architecture rules, verification gates, and coding standards. Must remain preserved at root.
4. **`cybersecurity-vibecoding-skillpack/`:** Grounded cybersecurity skills and workflows.
5. **This `AGENTS.md` and the Master Prompt Pack.**

---

## 2. Core Architecture Invariants

- **Backend:** Python 3.10+ with FastAPI.
- **Datastore:** MongoDB 6.0+ via PyMongo (`sentinel_x` on `mongodb://127.0.0.1:27017`).
  - Do NOT migrate to SQLite or relational engines; MongoDB is the verified single source of operational truth.
  - Timestamps must be stored in UTC (`tz_aware=True`).
- **Frontends:** React 18 + Vite 5 + Tailwind CSS.
  - Defense Center: Analyst console hosted on port `8000` (or `5173` in development mode).
  - REDLAB: Controlled attack simulator hosted on port `9000`.
- **Identity & Access Control:**
  - Reserved SOC Administrator: `sentinel.admin`.
  - Bootstrap: `python backend/app/bootstrap_admin.py` reading `SENTINEL_BOOTSTRAP_ADMIN_PASSWORD` (min 16 characters).
  - Immutability: User record has `is_reserved: True` and is guarded against API deletion, demotion, or deactivation.
  - Password Hashing: Argon2id.
- **Telemetry & Containment Scope:**
  - Scope is strictly application-level telemetry across `/lab/*` decoy endpoints and REDLAB runs.
  - Containment is non-destructive application-level HTTP 403 (block) and HTTP 429 (rate-limit). Never manipulate OS firewalls or iptables.
- **Audit Logging:**
  - Append-only cryptographic SHA-256 canonical hash chain (`previous_hash` + `record_hash`) under thread lock.
  - Verified via `GET /api/audit/verify`.

---

## 3. Standard Verification & Test Commands

Always verify changes empirically using these real commands:

### Backend Pytest Suite:
```powershell
backend\venv\Scripts\pytest -v backend/tests
```

### Defense Center Vitest Suite:
```powershell
cd defense-center; npm test -- --run; npm run build; cd ..
```

### REDLAB Vitest Suite:
```powershell
cd redlab; npm test -- --run; npm run build; cd ..
```

### Headless Bootstrap Admin Verification:
```powershell
$env:SENTINEL_BOOTSTRAP_ADMIN_PASSWORD="YourSecurePassword2026!"
backend\venv\Scripts\python.exe backend\app\bootstrap_admin.py
```

### Clean Packaging:
```powershell
backend\venv\Scripts\python.exe scripts\package_clean_source.py
```

---

## 4. Key Artifact Locations

- Progress Tracking: [`docs/audit/EXECUTION_TRACKER.md`](file:///d:/Projects/_Sentinel-X_/docs/audit/EXECUTION_TRACKER.md)
- Instruction Compliance: [`docs/audit/AGENT_INSTRUCTION_COMPLIANCE.md`](file:///d:/Projects/_Sentinel-X_/docs/audit/AGENT_INSTRUCTION_COMPLIANCE.md)
- Current Bug Register: [`docs/audit/BUG_REGISTER_CURRENT.md`](file:///d:/Projects/_Sentinel-X_/docs/audit/BUG_REGISTER_CURRENT.md)
- Claims Verification Matrix: [`docs/audit/CLAIM_VERIFICATION_MATRIX.md`](file:///d:/Projects/_Sentinel-X_/docs/audit/CLAIM_VERIFICATION_MATRIX.md)
- Verified Test Results: [`docs/TEST_RESULTS.md`](file:///d:/Projects/_Sentinel-X_/docs/TEST_RESULTS.md)
- Demonstration Script: [`docs/DEMO_WALKTHROUGH.md`](file:///d:/Projects/_Sentinel-X_/docs/DEMO_WALKTHROUGH.md)

