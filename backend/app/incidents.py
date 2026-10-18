# Minimal incident and alert correlation helper for Phase 1 per SPEC §5 and §9
import secrets
from datetime import timedelta
from pymongo.errors import DuplicateKeyError

from app.clock import now
from app.config import settings
from app.database import get_db
from app.rules import Finding


def get_or_create_open_incident(source_ip: str, run_id: str | None = None) -> dict:
    """Find an active open/investigating/contained incident within CORRELATION_WINDOW_MINUTES,

    or create a new minimal incident.
    """
    db = get_db()
    current_time = now()
    window_start = current_time - timedelta(minutes=settings.CORRELATION_WINDOW_MINUTES)

    # Search for an existing active incident for this source_ip
    incident = db.incidents.find_one({
        "source_ip": source_ip,
        "status": {"$in": ["open", "investigating", "contained"]},
        "last_seen": {"$gte": window_start},
    })

    if incident:
        update_fields: dict = {"$set": {"last_seen": current_time}, "$inc": {"occurrence_total": 1}}
        if run_id:
            update_fields["$addToSet"] = {"run_ids": run_id}
        db.incidents.update_one({"_id": incident["_id"]}, update_fields)
        incident["last_seen"] = current_time
        return incident

    # Create new minimal incident
    incident_id = f"INC-{secrets.token_hex(4).upper()}"
    new_doc = {
        "incident_id": incident_id,
        "source_ip": source_ip,
        "status": "open",
        "severity": "low",
        "risk_score": 0,
        "risk_factors": [],
        "categories": [],
        "rule_ids": [],
        "run_ids": [run_id] if run_id else [],
        "technique_ids": [],
        "asset_id": "asset-lab-decoy",
        "first_seen": current_time,
        "last_seen": current_time,
        "occurrence_total": 1,
        "notes": [],
        "response_state": "none",
    }
    db.incidents.insert_one(new_doc)
    return new_doc


SEVERITY_ORDER = {"low": 0, "medium": 1, "high": 2, "critical": 3}


def record_finding(
    incident: dict,
    finding: Finding,
    evidence_event_id: str,
    latency_ms: float = 0.0,
) -> dict:
    """Record or update alert with unique (incident_id, rule_id) constraint.

    Update incident categories, rule_ids, and severity if finding is higher.
    """
    db = get_db()
    current_time = now()
    incident_id = incident["incident_id"]
    source_ip = incident["source_ip"]

    # Upsert alert: unique (incident_id, rule_id)
    alert_filter = {"incident_id": incident_id, "rule_id": finding.rule_id}
    try:
        db.alerts.update_one(
            alert_filter,
            {
                "$setOnInsert": {
                    "alert_id": f"ALT-{secrets.token_hex(4).upper()}",
                    "category": finding.category,
                    "severity": finding.severity,
                    "status": "new",
                    "source_ip": source_ip,
                    "first_seen": current_time,
                },
                "$set": {
                    "last_seen": current_time,
                    "detection_latency_ms": latency_ms,
                },
                "$inc": {"occurrence_count": 1},
                "$addToSet": {"evidence_event_ids": {"$each": [evidence_event_id]}},
            },
            upsert=True,
        )
    except DuplicateKeyError:
        # Retry once on race condition per SPEC §5
        db.alerts.update_one(
            alert_filter,
            {
                "$set": {
                    "last_seen": current_time,
                    "detection_latency_ms": latency_ms,
                },
                "$inc": {"occurrence_count": 1},
                "$addToSet": {"evidence_event_ids": {"$each": [evidence_event_id]}},
            },
        )

    # Trim evidence_event_ids to <= 20
    db.alerts.update_one(
        alert_filter,
        {"$push": {"evidence_event_ids": {"$slice": -20}}},
    )

    # Update incident with category, rule_id, and severity promotion
    incident_updates: dict = {
        "$addToSet": {
            "categories": finding.category,
            "rule_ids": finding.rule_id,
        },
        "$set": {"last_seen": current_time},
    }

    # Elevate severity if finding is more severe
    current_sev = incident.get("severity", "low")
    if SEVERITY_ORDER.get(finding.severity, 0) > SEVERITY_ORDER.get(current_sev, 0):
        incident_updates["$set"]["severity"] = finding.severity

    db.incidents.update_one({"incident_id": incident_id}, incident_updates)
    return db.alerts.find_one(alert_filter)
