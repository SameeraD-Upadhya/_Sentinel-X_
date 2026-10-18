import ipaddress
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import settings
from app.database import init_db, is_mongo_ok, ping_mongo
from app.clock import now


# --- Origin guard middleware (blocks cross-origin requests to /api) ---

class OriginGuardMiddleware(BaseHTTPMiddleware):
    """Reject /api requests whose Origin header indicates a different site.

    Per SPEC §3: /api is same-origin only. An Origin header present and not
    matching the request's own host (or the Vite dev origin) is rejected.
    """

    async def dispatch(self, request: Request, call_next):
        # /api/health is public per SPEC §13
        if request.url.path.startswith("/api") and request.url.path != "/api/health":
            origin = request.headers.get("origin")
            if origin:
                # Same-origin: origin matches the request host
                host = request.headers.get("host", "")
                scheme = "https" if settings.HTTPS else "http"
                own_origin = f"{scheme}://{host}"
                vite_dev = f"{scheme}://localhost:5173"
                if origin not in (own_origin, vite_dev):
                    return Response(
                        content='{"error":"origin_rejected"}',
                        status_code=403,
                        media_type="application/json",
                    )
        return await call_next(request)


# --- Source IP resolution ---

def resolve_source_ip(request: Request) -> str:
    """Return the client IP, honouring TRUSTED_PROXIES for X-Forwarded-For."""
    peer = request.client.host if request.client else "127.0.0.1"
    # Normalise IPv4-mapped IPv6
    if peer.startswith("::ffff:"):
        peer = peer[7:]

    if settings.TRUSTED_PROXIES:
        trusted = {p.strip() for p in settings.TRUSTED_PROXIES.split(",") if p.strip()}
        if peer in trusted:
            xff = request.headers.get("x-forwarded-for")
            if xff:
                peer = xff.split(",")[0].strip()
                if peer.startswith("::ffff:"):
                    peer = peer[7:]
    return peer


# --- Lifespan ---

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


# --- App ---

app = FastAPI(title="SENTINEL-X", lifespan=lifespan)

# Add Origin guard first so CORSMiddleware wraps it and is outermost
app.add_middleware(OriginGuardMiddleware)

# CORS added last so it is outermost (SPEC §3 / §20 pitfall 1)
redlab_origins = [
    o.strip()
    for o in settings.REDLAB_ALLOWED_ORIGINS.split(",")
    if o.strip()
] if settings.REDLAB_ALLOWED_ORIGINS else [
    "http://127.0.0.1:9000",
    "http://localhost:9000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=redlab_origins,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "X-Lab-Run-Id", "X-Lab-Scenario", "X-Lab-Step", "X-Lab-Simulated-UA"],
    expose_headers=["X-Lab-Event", "Retry-After"],
    allow_credentials=False,
)



# --- Health endpoint (public) ---

@app.get("/api/health")
def health():
    mongo_ok = ping_mongo()
    return {
        "api": "ok",
        "mongo": "ok" if mongo_ok else "down",
        "time": now().isoformat(),
    }


# --- Serve built Defense Center if dist exists (production mode per SPEC §3) ---
import os
from fastapi.staticfiles import StaticFiles

dc_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "defense-center", "dist"))
if os.path.exists(dc_dist):
    app.mount("/", StaticFiles(directory=dc_dist, html=True), name="defense_center")

