# Dashboard aggregations API router per SPEC §13 and §14
from datetime import timedelta
from typing import Any

from fastapi import APIRouter, Depends, Query

from app.auth import get_current_user
from app.clock import now
from app.database import get_db
from app.risk import compute_effective_risk

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


def parse_time_range(range_str: str):
    current = now()
    if range_str == "15m":
        return current - timedelta(minutes=15)
    elif range_str == "1h":
        return current - timedelta(hours=1)
    elif range_str == "7d":
        return current - timedelta(days=7)
    # Default 24h
    return current - timedelta(hours=24)


@router.get("")
def get_dashboard_data(
    range: str = Query("24h", pattern="^(15m|1h|24h|7d)$"),
    user: dict = Depends(get_current_user),
):
    db = get_db()
    current_time = now()
    start_time = parse_time_range(range)

    # 1. KPI: Occurrences and Groups
    ev_pipeline = [
        {"$match": {"last_seen": {"$gte": start_time}}},
        {
            "$group": {
                "_id": None,
                "total_occurrences": {"$sum": "$occurrence_count"},
                "total_groups": {"$sum": 1},
            }
        },
    ]
    ev_stats = list(db.events.aggregate(ev_pipeline))
    occurrences = ev_stats[0]["total_occurrences"] if ev_stats else 0
    groups = ev_stats[0]["total_groups"] if ev_stats else 0

    # 2. KPI: Open Alerts (split critical and high)
    crit_alerts = db.alerts.count_documents({"status": "new", "severity": "critical", "last_seen": {"$gte": start_time}})
    high_alerts = db.alerts.count_documents({"status": "new", "severity": "high", "last_seen": {"$gte": start_time}})
    total_open_alerts = db.alerts.count_documents({"status": "new", "last_seen": {"$gte": start_time}})

    # 3. KPI: Open Incidents
    open_incidents_count = db.incidents.count_documents({
        "status": {"$in": ["open", "investigating"]},
        "last_seen": {"$gte": start_time},
    })

    # 4. KPI: Active Blocks
    active_blocks_count = db.blocked_sources.count_documents({
        "expires_at": {"$gt": current_time},
    })

    # 5. KPI: Latency metrics (median / p95)
    latency_alerts = list(
        db.alerts.find(
            {"last_seen": {"$gte": start_time}, "detection_latency_ms": {"$gt": 0}},
            {"detection_latency_ms": 1},
        ).sort("detection_latency_ms", 1)
    )
    latencies = [a["detection_latency_ms"] for a in latency_alerts]
    n_samples = len(latencies)
    median_lat = 0.0
    p95_lat = 0.0
    if n_samples > 0:
        median_lat = latencies[n_samples // 2]
        p95_idx = int(0.95 * n_samples)
        p95_lat = latencies[min(p95_idx, n_samples - 1)]

    # 6. Incident Queue ordered by effective risk
    raw_incidents = list(
        db.incidents.find(
            {"status": {"$in": ["open", "investigating", "contained"]}},
            {"_id": 0},
        ).sort("last_seen", -1).limit(20)
    )
    incident_queue = []
    for inc in raw_incidents:
        eff_risk = compute_effective_risk(
            raw_score=inc.get("risk_score", 0),
            last_seen=inc.get("last_seen", current_time),
            status=inc.get("status", "open"),
            as_of=current_time,
        )
        inc["risk_effective"] = eff_risk
        incident_queue.append(inc)
    incident_queue.sort(key=lambda x: x["risk_effective"], reverse=True)

    # 7. Top Rules
    top_rules_pipeline = [
        {"$match": {"last_seen": {"$gte": start_time}}},
        {"$group": {"_id": "$rule_id", "count": {"$sum": "$occurrence_count"}}},
        {"$sort": {"count": -1}},
        {"$limit": 6},
    ]
    top_rules_res = list(db.alerts.aggregate(top_rules_pipeline))
    top_rules = [{"rule_id": r["_id"], "count": r["count"]} for r in top_rules_res]

    # 8. Active Containment with countdown
    active_blocks = list(
        db.blocked_sources.find(
            {"expires_at": {"$gt": current_time}},
            {"_id": 0},
        ).sort("expires_at", 1).limit(10)
    )
    for b in active_blocks:
        b["remaining_seconds"] = max(0, int((b["expires_at"] - current_time).total_seconds()))

    # 9. Live Event Feed
    recent_events = list(
        db.events.find(
            {"last_seen": {"$gte": start_time}},
            {"_id": 1, "source_ip": 1, "endpoint": 1, "method": 1, "event_type": 1, "severity": 1, "action": 1, "status_code": 1, "rule_ids": 1, "last_seen": 1},
        ).sort("last_seen", -1).limit(25)
    )
    event_feed = []
    for ev in recent_events:
        event_feed.append({
            "fingerprint": ev["_id"],
            "source_ip": ev.get("source_ip"),
            "endpoint": ev.get("endpoint"),
            "method": ev.get("method"),
            "event_type": ev.get("event_type"),
            "severity": ev.get("severity", "low"),
            "action": ev.get("action", "allowed"),
            "status_code": ev.get("status_code", 200),
            "rule_ids": ev.get("rule_ids", []),
            "time": ev.get("last_seen").isoformat() if hasattr(ev.get("last_seen"), "isoformat") else str(ev.get("last_seen")),
        })

    return {
        "time_range": range,
        "kpi": {
            "occurrences": occurrences,
            "event_groups": groups,
            "open_alerts": {
                "total": total_open_alerts,
                "critical": crit_alerts,
                "high": high_alerts,
            },
            "open_incidents": open_incidents_count,
            "active_blocks": active_blocks_count,
            "detection_latency": {
                "median_ms": median_lat,
                "p95_ms": p95_lat,
                "sample_count": n_samples,
            },
        },
        "incident_queue": incident_queue,
        "top_rules": top_rules,
        "active_containment": active_blocks,
        "live_feed": event_feed,
    }
