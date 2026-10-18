# Append-only audit logger per SPEC §5, §11, §20
from datetime import datetime
from typing import Any

from app.clock import now
from app.database import get_db


def log_audit_event(
    actor: str,
    action: str,
    target: str,
    outcome: str = "success",
    detail: dict[str, Any] | None = None,
    source_ip: str = "127.0.0.1",
    ts: datetime | None = None,
) -> dict:
    """Write an append-only audit log entry.

    Ensures no passwords, tokens, or raw cookies are recorded.
    """
    db = get_db()
    current_time = ts or now()

    # Sanitise detail to ensure no secret leakage
    sanitised_detail: dict[str, Any] = {}
    if detail:
        for k, v in detail.items():
            k_lower = k.lower()
            if any(secret_term in k_lower for secret_term in ("password", "token", "secret", "cookie", "auth")):
                sanitised_detail[k] = "[REDACTED]"
            else:
                sanitised_detail[k] = str(v)[:256] if isinstance(v, str) else v

    doc = {
        "ts": current_time,
        "actor": actor[:64],
        "action": action[:64],
        "target": target[:128],
        "outcome": outcome[:32],
        "detail": sanitised_detail,
        "source_ip": source_ip[:64],
    }
    db.audit_logs.insert_one(doc)
    doc["_id"] = str(doc.get("_id", ""))
    return doc
