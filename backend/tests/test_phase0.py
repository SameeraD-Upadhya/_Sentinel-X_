import os
os.environ["MONGODB_DATABASE"] = "sentinel_x_test"

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import get_db, init_db, close_db, get_client


@pytest.fixture(autouse=True)
def clean_db():
    """Use sentinel_x_test; drop all collections between tests."""
    init_db()
    yield
    db = get_db()
    for name in db.list_collection_names():
        db[name].delete_many({})
    close_db()


client = TestClient(app)


def test_health_ok():
    r = client.get("/api/health")
    assert r.status_code == 200
    data = r.json()
    assert data["api"] == "ok"
    assert data["mongo"] == "ok"
    assert "time" in data


def test_init_db_idempotent():
    """Calling init_db twice must not raise."""
    assert init_db() is True
    assert init_db() is True


def test_config_validation():
    from app.config import Settings
    s = Settings(MONGODB_URI="mongodb://127.0.0.1:27017", MONGODB_DATABASE="test")
    assert s.LAB_MAX_REQUESTS_PER_RUN == 200
    assert s.DET_AUTH_THRESHOLD == 5
    assert s.HTTPS is False


def test_health_mongo_down_and_recovery(monkeypatch):
    from pymongo import MongoClient
    import app.database as db_mod

    # Point client to unreachable port
    down_client = MongoClient("mongodb://127.0.0.1:27099", serverSelectionTimeoutMS=200)
    monkeypatch.setattr(db_mod, "_client", down_client)

    r = client.get("/api/health")
    assert r.status_code == 200
    data = r.json()
    assert data["api"] == "ok"
    assert data["mongo"] == "down"

    # Restore real client and verify recovery
    monkeypatch.undo()
    db_mod.close_db()
    r_recovered = client.get("/api/health")
    assert r_recovered.status_code == 200
    data_recovered = r_recovered.json()
    assert data_recovered["api"] == "ok"
    assert data_recovered["mongo"] == "ok"

