# Real-time SSE Hub and streaming endpoint per SPEC §5, §12
import asyncio
import json
import logging
from typing import Any

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse

from app.auth import get_current_user
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(tags=["realtime"])


class RealtimeHub:
    def __init__(self):
        self._subscribers: set[asyncio.Queue] = set()
        self._loop: asyncio.AbstractEventLoop | None = None
        self._seq: int = 0

    def set_loop(self, loop: asyncio.AbstractEventLoop):
        self._loop = loop

    def get_generation(self) -> int:
        try:
            db = get_db()
            lab_doc = db.settings.find_one({"_id": "lab"}) or {}
            return int(lab_doc.get("generation", 1))
        except Exception:
            return 1

    def next_id(self) -> int:
        self._seq += 1
        return self._seq

    def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue(maxsize=256)
        self._subscribers.add(q)
        return q

    def unsubscribe(self, q: asyncio.Queue):
        self._subscribers.discard(q)

    def publish(self, event_type: str, data: Any):
        """Thread-safe publish to all active SSE subscribers."""
        msg_id = self.next_id()
        gen = self.get_generation()
        payload = {
            "id": msg_id,
            "generation": gen,
            "data": data,
        }
        sse_text = f"event: {event_type}\ndata: {json.dumps(payload, default=str)}\n\n"

        if not self._subscribers:
            return

        if self._loop and self._loop.is_running():
            for q in list(self._subscribers):
                try:
                    self._loop.call_soon_threadsafe(self._safe_put, q, sse_text)
                except Exception as e:
                    logger.debug("Failed to put message in subscriber queue: %s", e)
        else:
            for q in list(self._subscribers):
                self._safe_put(q, sse_text)

    def _safe_put(self, q: asyncio.Queue, msg: str):
        try:
            q.put_nowait(msg)
        except asyncio.QueueFull:
            try:
                q.get_nowait()
                q.put_nowait(msg)
            except Exception:
                pass


hub = RealtimeHub()


@router.get("/api/stream")
async def stream_events(
    request: Request,
    user: dict = Depends(get_current_user),
):
    """Server-Sent Events endpoint per SPEC §12. Requires authenticated session."""
    # Ensure hub has reference to running loop
    loop = asyncio.get_running_loop()
    hub.set_loop(loop)

    client_queue = hub.subscribe()

    async def event_generator():
        try:
            # Send initial connected event
            gen = hub.get_generation()
            init_payload = json.dumps({"id": hub.next_id(), "generation": gen, "data": {"status": "connected"}})
            yield f"event: health\ndata: {init_payload}\n\n"

            while True:
                # Wait for next event or 15s timeout for heartbeat
                try:
                    msg = await asyncio.wait_for(client_queue.get(), timeout=15.0)
                    yield msg
                except asyncio.TimeoutError:
                    # SPEC §12: Heartbeat comment every 15s
                    yield ": heartbeat\n\n"

                # Check if client disconnected
                if await request.is_disconnected():
                    break
        finally:
            hub.unsubscribe(client_queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
