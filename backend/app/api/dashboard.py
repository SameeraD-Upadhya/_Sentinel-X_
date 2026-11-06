# Dashboard aggregations API router per SPEC §13 and §14
from datetime import timedelta

from fastapi import APIRouter, Depends, Query

from app.auth import get_current_user
from app.clock import now
from app.config import settings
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
    time_range: str = Query("24h", alias="range", pattern="^(15m|1h|24h|7d)$"),
    user: dict = Depends(get_current_user),
):
    db = get_db()
    current_time = now()
    start_time = parse_time_range(time_range)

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

    # 3. Unified Active Incident Definition (open, investigating, contained) per BUG-012
    active_incidents_filter = {
        "status": {"$in": ["open", "investigating", "contained"]},
        "last_seen": {"$gte": start_time},
    }
    open_incidents_count = db.incidents.count_documents(active_incidents_filter)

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

    # 6. Incident Queue ordered by risk in the query per BUG-012
    raw_incidents = list(
        db.incidents.find(
            active_incidents_filter,
            {"_id": 0},
        ).sort([("risk_score", -1), ("last_seen", -1)])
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

    # 7. Volume and Risk Trend calculation over time buckets per SPEC §14 & BUG-012
    if time_range == "15m":
        bucket_count = 15
        bucket_seconds = 60
        time_format = "%H:%M"
    elif time_range == "1h":
        bucket_count = 12
        bucket_seconds = 300
        time_format = "%H:%M"
    elif time_range == "7d":
        bucket_count = 14
        bucket_seconds = 43200
        time_format = "%m-%d %H:%M"
    else:  # 24h
        bucket_count = 24
        bucket_seconds = 3600
        time_format = "%H:%M"

    volume = []
    for i in range(bucket_count):
        b_start = start_time + timedelta(seconds=i * bucket_seconds)
        time_str = b_start.strftime(time_format)
        volume.append({
            "time": time_str,
            "bucket": time_str,
            "low": 0,
            "medium": 0,
            "high": 0,
            "critical": 0,
            "total": 0,
        })

    events_in_range = list(db.events.find(
        {"last_seen": {"$gte": start_time}},
        {"last_seen": 1, "severity": 1, "occurrence_count": 1},
    ))
    for ev in events_in_range:
        ev_time = ev.get("last_seen")
        if not ev_time:
            continue
        delta_sec = (ev_time - start_time).total_seconds()
        if 0 <= delta_sec < (bucket_count * bucket_seconds):
            idx = min(int(delta_sec // bucket_seconds), bucket_count - 1)
            sev = (ev.get("severity") or "low").lower()
            cnt = ev.get("occurrence_count", 1)
            if sev in ("critical", "high", "medium", "low"):
                volume[idx][sev] += cnt
            else:
                volume[idx]["low"] += cnt
            volume[idx]["total"] += cnt

    # Risk Trend
    incidents_in_range = list(db.incidents.find(
        {"last_seen": {"$gte": start_time}},
        {"last_seen": 1, "risk_score": 1, "status": 1, "created_at": 1},
    ))
    risk_trend = []
    for i in range(bucket_count):
        b_start = start_time + timedelta(seconds=i * bucket_seconds)
        b_end = b_start + timedelta(seconds=bucket_seconds)
        is_last_bucket = (i == bucket_count - 1)
        b_incidents = [
            inc for inc in incidents_in_range
            if inc.get("last_seen") and (
                (b_start <= inc["last_seen"] <= b_end) if is_last_bucket
                else (b_start <= inc["last_seen"] < b_end)
            )
        ]
        if b_incidents:
            max_r = max(inc.get("risk_score", 0) for inc in b_incidents)
            avg_r = round(sum(inc.get("risk_score", 0) for inc in b_incidents) / len(b_incidents), 1)
        else:
            max_r = 0
            avg_r = 0.0

        time_str = b_start.strftime(time_format)
        risk_trend.append({
            "time": time_str,
            "bucket": time_str,
            "max_risk": max_r,
            "avg_risk": avg_r,
            "incidents": len(b_incidents),
        })

    # 8. Top Rules
    top_rules_pipeline = [
        {"$match": {"last_seen": {"$gte": start_time}}},
        {"$group": {"_id": "$rule_id", "count": {"$sum": "$occurrence_count"}}},
        {"$sort": {"count": -1}},
        {"$limit": 6},
    ]
    top_rules_res = list(db.alerts.aggregate(top_rules_pipeline))
    top_rules = [{"rule_id": r["_id"], "count": r["count"]} for r in top_rules_res]

    # 9. Active Containment with countdown
    active_blocks = list(
        db.blocked_sources.find(
            {"expires_at": {"$gt": current_time}},
            {"_id": 0},
        ).sort("expires_at", 1).limit(10)
    )
    for b in active_blocks:
        b["remaining_seconds"] = max(0, int((b["expires_at"] - current_time).total_seconds()))

    # 10. Live Event Feed using settings.MAX_LIVE_FEED_ITEMS
    recent_events = list(
        db.events.find(
            {"last_seen": {"$gte": start_time}},
            {"_id": 1, "source_ip": 1, "endpoint": 1, "method": 1, "event_type": 1, "severity": 1, "action": 1, "status_code": 1, "rule_ids": 1, "last_seen": 1},
        ).sort("last_seen", -1).limit(settings.MAX_LIVE_FEED_ITEMS)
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
        "time_range": time_range,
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
        "volume": volume,
        "risk_trend": risk_trend,
        "incident_queue": incident_queue,
        "top_rules": top_rules,
        "active_containment": active_blocks,
        "live_feed": event_feed,
    }
