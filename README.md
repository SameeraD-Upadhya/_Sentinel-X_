# SENTINEL-X

**An Integrated SOC Defensive Operations Console and Security Telemetry Monitoring System, with REDLAB, a controlled attack simulator.**

---

## 1. Overview

**SENTINEL-X** is a local defensive Security Operations Center (SOC) console paired with **REDLAB**, an in-browser controlled attack simulator designed for educational analysis, detection engineering, and incident response validation.

### Problem Statement
Commercial SIEM and SOAR platforms are cloud-dependent, computationally heavy, and frequently operate as opaque black boxes. In many organizations, detection, correlation, and response are decoupled, resulting in alert fatigue and uncontrolled automated actions lacking operator oversight.

### Core Objectives
1. **Lightweight Local SOC Console:** Real-time telemetry monitoring, incident queue triage, and investigation without cloud overhead.
2. **Transparent Pure-Function Detection Engine:** Explainable, testable detection rules for authentication bursts, reconnaissance path probing, injection markers, volumetric rate abuse, scanner user-agents, and API enumeration.
3. **Deterministic Factor-Based Risk Scoring:** Transparent additive scoring engine correlating related alerts into unified incident campaigns with 30-minute half-life decay.
4. **Safe Application-Level Containment:** Non-destructive containment (HTTP 403 blocking and HTTP 429 rate-limiting on decoy surfaces) with strict human-in-the-loop approval.
5. **Evidence-First Threat Analysis:** Grounded analysis citing stored event fingerprints, timeline milestones, and local intelligence mappings without external LLM dependencies.
6. **Cryptographic Audit Hash Chain:** Append-only SHA-256 canonical hash chaining linking prior records under concurrency locks with `/api/audit/verify` verification.

---

## 2. Architecture & Data Flow

```mermaid
flowchart LR
    subgraph Client["Client Browser / Mobile Phone"]
        DC["Defense Center UI\n(Port 8000 / 5173)"]
        RL["REDLAB Simulator\n(Port 9000)"]
    end

    subgraph API["SENTINEL-X Backend (Port 8000)"]
        CORS["CORS Middleware\n(Outermost)"]
        OG["Origin Guard\n(/api same-origin)"]
        GM["Gate Middleware\n(Caps & Kill-Switch)"]
        PIPE["Ingestion Pipeline\n(/lab/*)"]
        RULES["Pure Detection Rules\n(DET-AUTH, RECON, INJ, etc.)"]
        RUNS["REDLAB Run API\n(/redlab/api/*)"]
    end

    subgraph Storage["Datastore"]
        MONGO[("Local MongoDB\n(sentinel_x)")]
    end

    RL -->|Direct HTTP Traffic| CORS
    DC -->|REST & SSE Stream| CORS
    CORS --> OG --> GM
    GM --> PIPE --> RULES
    GM --> RUNS
    RULES -->|Alerts & Events| MONGO
    PIPE -->|Sliding Windows| MONGO
    RUNS -->|Run History| MONGO
```

### Network Topology and API Surfaces
- **`/lab/*` (Inert Decoys):** Open on LAN to allowed REDLAB origins. Monitored decoys for simulated attack traffic. Application-level containment active here.
- **`/redlab/api/*` (Run Lifecycle):** Private peers only. Serves the 16 scenario catalogs, run state machines, budgets, and watchdog management.
- **`/api/*` (Admin & Console):** Strict same-origin protection. Session-authenticated management of incidents, alerts, response actions, and system settings.

---

## 3. Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Backend** | Python / FastAPI | Python 3.10+, FastAPI 0.115+ | High-throughput asynchronous web framework |
| **Server** | Uvicorn | 0.34+ | ASGI server (1 worker, `--no-proxy-headers`) |
| **Database** | MongoDB | 6.0+ via PyMongo (sync) | Document datastore with `tz_aware=True` |
| **Frontends** | React 18, Vite 5, Tailwind CSS 3.4 | Node 20+ | Responsive operations console & terminal range |
| **Typography** | IBM Plex Sans & Mono | Local npm fonts | Clean, tabular numeral data visualization (fully offline) |
| **Testing** | Pytest, Vitest | Pytest 8.4+ | Automated unit, threshold, and scenario alignment suites |

---

## 4. Port Layout

| Service | Port | Description |
|---|---|---|
| **API & Defense Center** | `8000` | FastAPI server and production host for Defense Center UI |
| **REDLAB Simulator** | `9000` | Standalone terminal-driven simulator frontend |
| **Defense Center Dev** | `5173` | Vite development server (proxies `/api` to 8000) |
| **Local MongoDB** | `27017` | Local operational database (`sentinel_x`) |

---

## 5. Quickstart & Setup

### Prerequisites
- Python 3.10 or higher
- Node.js 20 or higher
- Local MongoDB running on `mongodb://127.0.0.1:27017`

### 1. Initial Setup
```bash
# Clone or navigate to the repository
cd _Sentinel-X_

# Create virtual environment and install backend dependencies
python -m venv backend/venv
backend/venv/Scripts/pip install -r backend/requirements.txt   # Windows
# source backend/venv/bin/activate && pip install -r backend/requirements.txt # Linux/macOS

# Install frontend dependencies and build assets
cd defense-center && npm install && npm run build && cd ..
cd redlab && npm install && npm run build && cd ..
```

### 2. Initialize Reserved Administrator
Bootstrap the persistent master SOC administrator `sentinel.admin` using a private secret (minimum 16 characters):

**Windows (PowerShell):**
```powershell
$env:SENTINEL_BOOTSTRAP_ADMIN_PASSWORD="YourSecurePassword2026!"
backend\venv\Scripts\python.exe backend\app\bootstrap_admin.py
```

**Linux / macOS (Bash):**
```bash
export SENTINEL_BOOTSTRAP_ADMIN_PASSWORD="YourSecurePassword2026!"
backend/venv/bin/python backend/app/bootstrap_admin.py
```

### 3. Launching the Lab
Run the platform startup script, which dynamically discovers your host's LAN IP and configures origins:

**Windows (PowerShell):**
```powershell
.\scripts\start.ps1
```

**Linux / macOS (Bash):**
```bash
./scripts/start.sh
```

### 4. Verify Health
```bash
curl http://127.0.0.1:8000/api/health
# Expected: {"api":"ok","mongo":"ok","lab_enabled":true,"reset_in_progress":false,"time":"..."}
```

Open your browser to:
- **Defense Center:** [http://127.0.0.1:8000](http://127.0.0.1:8000) (Login: `sentinel.admin`)
- **REDLAB Range:** [http://127.0.0.1:9000](http://127.0.0.1:9000)

For a complete step-by-step verified demonstration guide, see [`docs/DEMO_WALKTHROUGH.md`](file:///d:/Projects/_Sentinel-X_/docs/DEMO_WALKTHROUGH.md).

---

## 6. Testing & Quality Gates

Run the automated test suite against the local test database (`sentinel_x_test`):

```bash
backend/venv/Scripts/pytest -v backend/tests
```

Key verified test areas:
- **Rule Threshold Boundaries:** Every rule tested at threshold −1, threshold, and threshold +1.
- **Scenario Alignment:** All 16 predefined scenarios verified against expected rule firings.
- **Negative Controls:** Verifies benign below-threshold traffic triggers 0 alerts.
- **Security Boundaries:** Enforces body/path caps, target validation, and zero plaintext password persistence.

---

## 7. Mobile & LAN Attack Simulation

REDLAB is designed to originate real HTTP traffic directly from mobile phones or secondary laptops on the local network so the server observes a real external source IP:

1. Connect your mobile phone to the same Wi-Fi network as the host.
2. In your phone's browser, open:
   ```text
   http://<YOUR_LAN_IP>:9000
   ```
3. Target backend automatically points to:
   ```text
   http://<YOUR_LAN_IP>:8000
   ```
4. Acknowledge the acceptable use notice and execute any scenario. The Defense Center console immediately reflects the phone's LAN IP as the attacker source.

---

---

## 8. Interface Screenshots

The running Defense Center and REDLAB consoles captured during active simulation:

### Live Security Operations Dashboard
![Defense Center Live Dashboard](docs/screenshots/dashboard_live.png)

### REDLAB Adversary Scenario Catalog
![REDLAB Scenarios](docs/screenshots/redlab_scenarios.png)

### REDLAB Interactive Execution & Terminal
![REDLAB Execution](docs/screenshots/redlab_execution.png)

### STIX v20.0 MITRE ATT&CK Matrix Coverage
![MITRE ATT&CK Matrix](docs/screenshots/mitre_attack.png)

### Deterministic SVG Attack Graph
![Attack Graph](docs/screenshots/attack_graph.png)

### Evidence Analyst Workbench (Deterministic Grounded Evidence)
![Evidence Analyst](docs/screenshots/ai_analyst.png)

---

## 9. Clean Source Packaging
To create a clean, reproducible distribution ZIP strictly excluding `.git`, `backend/venv`, `node_modules`, `dist`, caches, and `.env` secrets:
```bash
python scripts/package_clean_source.py
```
This produces `sentinel_x_clean_source.zip` ready for evaluation.

---

## 10. Honest System Limits

- **Application-Level Containment:** Containment operates strictly via HTTP 403 (block) and HTTP 429 (rate limit) status codes on the `/lab/*` application routes. It **never** modifies operating system firewalls, iptables, routing tables, or network interfaces.
- **Decoy Scope:** Decoy endpoints return static inert JSON payloads. No system commands, database queries, or arbitrary files are executed.
- **Threat Intelligence:** Uses an offline snapshot of verified indicators. No external lookups are performed at runtime.
- **Local Network Isolation:** Guest Wi-Fi networks with Client Isolation (AP Isolation) will block phone-to-laptop connectivity. Use a standard private Wi-Fi profile or mobile hotspot.

---

## 10. Future Work (Deferred Scope / P2)

The following enterprise extensions are deliberately out of scope for this build:
- CEF / Syslog daemon export
- Automated external SOAR webhook dispatchers
- Distributed multi-node remote sensors
- Cloud SIEM forwarders
- Hybrid neural anomaly detection

