# REDLAB Run Lifecycle and API routes per SPEC §3, §10, and §13
import ipaddress
import secrets
from datetime import timedelta
from typing import Any

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel

from app.clock import now
from app.config import settings
from app.database import get_db
from app.scenarios import SCENARIOS, get_scenario

router = APIRouter(prefix="/redlab/api", tags=["redlab"])


def is_private_or_loopback(host_str: str) -> bool:
    """Verify host or IP is localhost, loopback, or RFC1918."""
    host = host_str.split(":")[0].strip()
    if host in ("localhost", "127.0.0.1", "::1", "testserver", "testclient"):
        return True
    try:
        ip = ipaddress.ip_address(host)
        return ip.is_loopback or ip.is_private
    except ValueError:
        return False


class RunCreatePayload(BaseModel):
    scenario_id: str
    params: dict[str, Any] | None = None
    parameters: dict[str, Any] | None = None
    acknowledge: bool | None = None


class RunUpdatePayload(BaseModel):
    state: str | None = None
    stage: str | None = None
    sent: int | None = None
    last_status: int | None = None


class AcknowledgePayload(BaseModel):
    version: str = "1.0"
    accepted: bool = True


def expand_scenario_plan(sc: dict[str, Any], user_params: dict[str, Any]) -> list[dict[str, Any]]:
    """Expand scenario stages into an ordered, executable step sequence for the runner."""
    steps = []
    plan_stages = sc.get("plan", [])
    for stage in plan_stages:
        method = stage.get("method", "GET")
        delay_ms = int(user_params.get("delay_ms", stage.get("delay_ms", 50)))
        count = int(user_params.get("count", stage.get("count", 1)))
        stage_name = stage.get("stage", "")
        headers = dict(stage.get("headers", {}))

        if "paths" in stage:
            for p in stage["paths"]:
                step = {
                    "stage": stage_name,
                    "method": method,
                    "path": p,
                    "delay_ms": delay_ms,
                }
                if headers:
                    step["headers"] = headers
                if "X-Lab-Simulated-UA" in headers:
                    step["simulated_ua"] = headers["X-Lab-Simulated-UA"]
                steps.append(step)
        elif "path_template" in stage:
            for i in range(1, count + 1):
                p = stage["path_template"].replace("{id}", str(i)).replace("{i}", str(i))
                step = {
                    "stage": stage_name,
                    "method": method,
                    "path": p,
                    "delay_ms": delay_ms,
                }
                if headers:
                    step["headers"] = headers
                if "X-Lab-Simulated-UA" in headers:
                    step["simulated_ua"] = headers["X-Lab-Simulated-UA"]
                steps.append(step)
        else:
            base_p = stage.get("path", "/lab/ping")
            for i in range(1, count + 1):
                body = None
                if "body_template" in stage:
                    body = {
                        k: v.replace("{i}", str(i)) if isinstance(v, str) else v
                        for k, v in stage["body_template"].items()
                    }
                elif "body" in stage:
                    body = stage["body"]

                step = {
                    "stage": stage_name,
                    "method": method,
                    "path": base_p,
                    "delay_ms": delay_ms,
                }
                if body is not None:
                    step["body"] = body
                if headers:
                    step["headers"] = headers
                if "X-Lab-Simulated-UA" in headers:
                    step["simulated_ua"] = headers["X-Lab-Simulated-UA"]
                steps.append(step)

    return steps


# --- Catalog & Status ---

@router.get("/scenarios")
def list_scenarios():
    return {"scenarios": SCENARIOS, "count": len(SCENARIOS)}


@router.get("/config")
def get_lab_config():
    return {
        "max_requests_per_run": settings.LAB_MAX_REQUESTS_PER_RUN,
        "max_concurrency": settings.LAB_MAX_CONCURRENCY,
        "max_duration_seconds": settings.LAB_MAX_DURATION_SECONDS,
        "cooldown_seconds": settings.LAB_COOLDOWN_SECONDS,
        "max_payload_bytes": settings.LAB_MAX_PAYLOAD_BYTES,
        "det_auth_threshold": settings.DET_AUTH_THRESHOLD,
        "det_recon_distinct": settings.DET_RECON_DISTINCT,
        "det_rate_threshold": settings.DET_RATE_THRESHOLD,
        "det_api_calls": settings.DET_API_CALLS,
        "det_multistage_categories": settings.DET_MULTISTAGE_CATEGORIES,
    }


@router.get("/status")
def get_lab_status(request: Request):
    db = get_db()
    source_ip = request.state.source_ip if hasattr(request.state, "source_ip") else request.client.host

    lab_settings = db.settings.find_one({"_id": "lab"}) or {}
    lab_enabled = lab_settings.get("lab_enabled", True)
    reset_in_progress = lab_settings.get("reset_in_progress", False)

    # Check caller acknowledgement
    ack = db.acknowledgements.find_one({"source_ip": source_ip, "version": "1.0"})

    # Check active run for caller
    active_run = db.lab_runs.find_one(
        {"source_ip": source_ip, "state": {"$in": ["ready", "running"]}},
        sort=[("created_at", -1)],
    )

    return {
        "lab_enabled": lab_enabled,
        "reset_in_progress": reset_in_progress,
        "acknowledged": bool(ack and ack.get("accepted")),
        "active_run_id": active_run["run_id"] if active_run else None,
        "time": now().isoformat(),
    }


# --- Acknowledgement Gate ---

@router.post("/acknowledge")
def acknowledge_terms(request: Request, payload: AcknowledgePayload):
    db = get_db()
    source_ip = request.state.source_ip if hasattr(request.state, "source_ip") else request.client.host
    current_time = now()

    db.acknowledgements.update_one(
        {"source_ip": source_ip, "version": payload.version},
        {
            "$set": {
                "accepted": payload.accepted,
                "acknowledged_at": current_time,
            }
        },
        upsert=True,
    )
    return {"status": "ok", "version": payload.version, "accepted": payload.accepted}


# --- Run Lifecycle ---

@router.post("/runs")
def create_run(request: Request, payload: RunCreatePayload):
    db = get_db()
    source_ip = request.state.source_ip if hasattr(request.state, "source_ip") else request.client.host
    current_time = now()
    if current_time.tzinfo is None:
        current_time = current_time.replace(tzinfo=timezone.utc)

    # 1. Target validation (server-side, §3)
    if not settings.LAB_ALLOW_NON_PRIVATE_TARGETS:
        host_header = request.headers.get("host", "127.0.0.1")
        if not is_private_or_loopback(source_ip) or not is_private_or_loopback(host_header):
            raise HTTPException(status_code=400, detail="non_private_target_rejected")

    # 2. Acknowledgement check (auto-acknowledge if payload specifies acknowledge=True)
    if payload.acknowledge:
        db.acknowledgements.update_one(
            {"source_ip": source_ip, "version": "1.0"},
            {"$set": {"accepted": True, "acknowledged_at": current_time}},
            upsert=True,
        )

    ack = db.acknowledgements.find_one({"source_ip": source_ip, "version": "1.0"})
    if not ack or not ack.get("accepted"):
        raise HTTPException(
            status_code=428,
            detail="terms_acknowledgement_required",
        )

    # 3. Validate scenario
    sc = get_scenario(payload.scenario_id)
    if not sc:
        raise HTTPException(status_code=404, detail="scenario_not_found")

    user_params = payload.params or payload.parameters or {}

    # 4. Check active run for this source
    active = db.lab_runs.find_one({
        "source_ip": source_ip,
        "state": {"$in": ["ready", "running"]},
    })
    if active:
        # Check watchdog expiration
        created_at = active.get("created_at", current_time)
        if created_at and created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)
        if (current_time - created_at).total_seconds() > settings.LAB_MAX_DURATION_SECONDS:
            db.lab_runs.update_one(
                {"_id": active["_id"]},
                {"$set": {"state": "failed", "ended_at": current_time, "fail_reason": "timeout"}},
            )
        else:
            raise HTTPException(status_code=409, detail="active_run_exists")

    # 5. Cooldown check
    last_run = db.lab_runs.find_one(
        {"source_ip": source_ip, "state": {"$in": ["completed", "failed", "cancelled"]}},
        sort=[("ended_at", -1)],
    )
    if last_run and last_run.get("ended_at"):
        ended_at = last_run["ended_at"]
        if ended_at and ended_at.tzinfo is None:
            ended_at = ended_at.replace(tzinfo=timezone.utc)
        elapsed = (current_time - ended_at).total_seconds()
        if elapsed < settings.LAB_COOLDOWN_SECONDS:
            remaining = int(settings.LAB_COOLDOWN_SECONDS - elapsed)
            raise HTTPException(
                status_code=429,
                detail=f"cooldown_active_{remaining}s",
                headers={"Retry-After": str(remaining)},
            )

    # 6. Create run document and expanded plan
    run_id = f"RUN-{secrets.token_hex(4).upper()}"
    limits = {
        "max_requests": sc["limits"].get("max_requests", settings.LAB_MAX_REQUESTS_PER_RUN),
        "timeout_seconds": sc["limits"].get("timeout_seconds", settings.LAB_MAX_DURATION_SECONDS),
    }
    expires_at = current_time + timedelta(seconds=limits["timeout_seconds"])
    expanded_plan = expand_scenario_plan(sc, user_params)

    run_doc = {
        "run_id": run_id,
        "scenario_id": payload.scenario_id,
        "source_ip": source_ip,
        "params": user_params,
        "limits": limits,
        "plan": expanded_plan,
        "state": "ready",
        "created_at": current_time,
        "started_at": None,
        "ended_at": None,
        "cancel_requested": False,
        "client_reported": {
            "sent": 0,
            "last_status": None,
            "stage": None,
        },
        "observed": {
            "requests": 0,
            "rejected": 0,
            "blocked": 0,
            "rate_limited": 0,
        },
        "outcome": {
            "execution": "pending",
            "detection": {
                "rule_ids": [],
                "alert_ids": [],
                "incident_id": None,
            },
            "response": {
                "blocked": 0,
                "rate_limited": 0,
                "verified": False,
            },
        },
    }
    db.lab_runs.insert_one(run_doc)

    return {
        "run_id": run_id,
        "scenario_id": payload.scenario_id,
        "limits": limits,
        "expires_at": expires_at.isoformat(),
        "state": "ready",
        "plan": expanded_plan,
    }


@router.get("/runs")
def list_runs(request: Request):
    db = get_db()
    source_ip = request.state.source_ip if hasattr(request.state, "source_ip") else request.client.host

    runs = list(
        db.lab_runs.find(
            {"source_ip": source_ip},
            {"_id": 0},
            sort=[("created_at", -1)],
            limit=50,
        )
    )
    return {"runs": runs, "count": len(runs)}


def evaluate_run_outcome(run: dict) -> dict:
    """Compute honest evaluation of run results directly from MongoDB."""
    db = get_db()
    run_id = run["run_id"]
    source_ip = run["source_ip"]
    created_at = run.get("created_at")
    if created_at and created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)

    # Find alerts linked to this run or source in that time window
    alerts = list(
        db.alerts.find({
            "source_ip": source_ip,
            "last_seen": {"$gte": created_at},
        })
    )
    rule_ids = sorted(list({a["rule_id"] for a in alerts}))
    alert_ids = sorted(list({a["alert_id"] for a in alerts}))

    incident_id = alerts[0]["incident_id"] if alerts else None
    if not incident_id:
        inc = db.incidents.find_one({"source_ip": source_ip, "run_ids": run_id})
        if inc:
            incident_id = inc["incident_id"]

    observed = run.get("observed", {})
    blocked = observed.get("blocked", 0)
    rate_limited = observed.get("rate_limited", 0)

    # Check verified status
    verified = False
    verified_act = db.response_actions.find_one({"source_ip": source_ip, "state": "verified"})
    if verified_act or blocked > 0:
        verified = True

    return {
        "execution": run.get("state", "completed"),
        "detection": {
            "rule_ids": rule_ids,
            "alert_ids": alert_ids,
            "incident_id": incident_id,
        },
        "response": {
            "blocked": blocked,
            "rate_limited": rate_limited,
            "verified": verified,
        },
    }


@router.get("/runs/{run_id}")
def get_run_detail(run_id: str):
    db = get_db()
    run = db.lab_runs.find_one({"run_id": run_id}, {"_id": 0})
    if not run:
        raise HTTPException(status_code=404, detail="run_not_found")

    # Watchdog timeout check
    current_time = now()
    if current_time.tzinfo is None:
        current_time = current_time.replace(tzinfo=timezone.utc)

    if run.get("state") == "running":
        started = run.get("started_at") or run.get("created_at")
        if started and started.tzinfo is None:
            started = started.replace(tzinfo=timezone.utc)
        timeout_sec = run.get("limits", {}).get("timeout_seconds", settings.LAB_MAX_DURATION_SECONDS)
        if started and (current_time - started).total_seconds() > timeout_sec:
            db.lab_runs.update_one(
                {"run_id": run_id},
                {"$set": {"state": "failed", "ended_at": current_time, "fail_reason": "timeout"}},
            )
            run["state"] = "failed"
            run["fail_reason"] = "timeout"

    outcome = evaluate_run_outcome(run)
    run["outcome"] = outcome
    run["status"] = run.get("state")
    run["observed_requests"] = run.get("observed", {}).get("requests", 0)
    run["rules_fired"] = outcome.get("detection", {}).get("rule_ids", [])
    run["alerts_count"] = len(outcome.get("detection", {}).get("alert_ids", []))
    run["containment_proposed"] = bool(outcome.get("response", {}).get("blocked", 0) > 0)
    run["containment_applied"] = bool(outcome.get("response", {}).get("blocked", 0) > 0)
    return run


@router.patch("/runs/{run_id}")
def update_run_progress(run_id: str, payload: RunUpdatePayload):
    db = get_db()
    run = db.lab_runs.find_one({"run_id": run_id})
    if not run:
        raise HTTPException(status_code=404, detail="run_not_found")

    current_time = now()
    updates: dict = {}
    set_fields: dict = {}

    if payload.state:
        set_fields["state"] = payload.state
        if payload.state == "running" and not run.get("started_at"):
            set_fields["started_at"] = current_time
        elif payload.state in ("completed", "failed"):
            set_fields["ended_at"] = current_time

    if payload.stage is not None:
        set_fields["client_reported.stage"] = payload.stage
    if payload.sent is not None:
        set_fields["client_reported.sent"] = payload.sent
    if payload.last_status is not None:
        set_fields["client_reported.last_status"] = payload.last_status

    if set_fields:
        updates["$set"] = set_fields
        db.lab_runs.update_one({"run_id": run_id}, updates)

    updated = db.lab_runs.find_one({"run_id": run_id}, {"_id": 0})
    updated["outcome"] = evaluate_run_outcome(updated)
    return updated


@router.post("/runs/{run_id}/cancel")
def cancel_run(run_id: str):
    db = get_db()
    current_time = now()
    res = db.lab_runs.update_one(
        {"run_id": run_id},
        {
            "$set": {
                "cancel_requested": True,
                "state": "cancelled",
                "ended_at": current_time,
            }
        },
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="run_not_found")
    return {"status": "cancelled", "run_id": run_id}
