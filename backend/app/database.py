from pymongo import MongoClient, ASCENDING
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError

from app.config import settings
from app.clock import now

_client: MongoClient | None = None
_db = None
_mongo_ok = False


def get_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(
            settings.MONGODB_URI,
            tz_aware=True,
            serverSelectionTimeoutMS=2000,
        )
    return _client


def get_db():
    global _db
    if _db is None:
        _db = get_client()[settings.MONGODB_DATABASE]
    return _db


def is_mongo_ok() -> bool:
    return _mongo_ok


def ping_mongo() -> bool:
    global _mongo_ok
    try:
        get_client().admin.command("ping")
        _mongo_ok = True
        return True
    except (ConnectionFailure, ServerSelectionTimeoutError):
        _mongo_ok = False
        return False


def init_db() -> bool:
    """Idempotent: ping, create indexes for Phase-0 collections, seed settings docs."""
    if not ping_mongo():
        return False

    db = get_db()

    # Settings docs (upsert so idempotent)
    db.settings.update_one(
        {"_id": "lab"},
        {"$setOnInsert": {
            "lab_enabled": True,
            "reset_in_progress": False,
            "generation": 1,
            "allowlist": [],
        }},
        upsert=True,
    )
    db.settings.update_one(
        {"_id": "setup"},
        {"$setOnInsert": {"complete": False}},
        upsert=True,
    )

    # Phase-0 indexes (more added in later phases as collections are created)
    db.users.create_index([("username", ASCENDING)], unique=True)
    db.sessions.create_index([("session_id", ASCENDING)], unique=True)
    db.sessions.create_index("expires_at", expireAfterSeconds=0)
    db.audit_logs.create_index([("ts", ASCENDING)])
    db.audit_logs.create_index([("action", ASCENDING), ("ts", ASCENDING)])

    return True


def close_db():
    global _client, _db, _mongo_ok
    if _client:
        _client.close()
    _client = None
    _db = None
    _mongo_ok = False
