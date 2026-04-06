"""
WebSocket endpoint for real-time log streaming.
Clients connect to /ws/logs/{incident_id} to receive live log entries.
"""
import asyncio
import json
import logging
from typing import Optional

from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from ..database import AsyncSessionLocal
from ..models import Incident, LiveLog, LogLevel
from ..services.log_generator import stream_live_logs

logger = logging.getLogger(__name__)

_INCIDENT_TYPES: dict[int, str] = {}  # incident_id -> type (cached)


async def _get_incident_type(incident_id: int) -> str:
    """Fetch incident type hint from tags."""
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(Incident).where(Incident.id == incident_id)
        )
        inc = result.scalar_one_or_none()
        if not inc:
            return "timeout"
        tags = inc.tags or []
        type_map = {
            "database": "database",
            "connection-pool": "connection_pool",
            "memory": "oom",
            "oom": "oom",
            "authentication": "authentication",
            "jwt": "authentication",
            "payments": "payment",
            "stripe": "payment",
            "cache": "cache",
            "redis": "cache",
            "kubernetes": "kubernetes",
            "k8s": "kubernetes",
            "network": "network",
            "disk": "disk",
        }
        for tag in tags:
            if tag in type_map:
                return type_map[tag]
        return "timeout"


async def log_stream_handler(websocket: WebSocket, incident_id: int) -> None:
    await websocket.accept()
    logger.info("WebSocket client connected for incident %d", incident_id)

    incident_type = _INCIDENT_TYPES.get(incident_id)
    if not incident_type:
        incident_type = await _get_incident_type(incident_id)
        _INCIDENT_TYPES[incident_id] = incident_type

    generator = stream_live_logs(incident_type)

    try:
        while True:
            log_entry = next(generator)
            await websocket.send_text(json.dumps(log_entry))

            # Save to DB for replay
            async with AsyncSessionLocal() as session:
                level_map = {
                    "FATAL": LogLevel.FATAL,
                    "ERROR": LogLevel.ERROR,
                    "WARN":  LogLevel.WARN,
                    "INFO":  LogLevel.INFO,
                    "DEBUG": LogLevel.DEBUG,
                }
                live = LiveLog(
                    incident_id=incident_id,
                    level=level_map.get(log_entry["level"], LogLevel.INFO),
                    service=log_entry["service"],
                    message=log_entry["message"],
                )
                session.add(live)
                await session.commit()

            # Send one log every 1.5–4 seconds
            delay = 1.5 + (hash(log_entry["message"]) % 25) / 10
            await asyncio.sleep(delay)

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected from incident %d", incident_id)
    except Exception as e:
        logger.error("WebSocket error for incident %d: %s", incident_id, str(e))
        try:
            await websocket.close(code=1011)
        except Exception:
            pass
