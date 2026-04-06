"""
AegisOps FastAPI Backend
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import settings
from .database import init_db, AsyncSessionLocal
from .security import get_current_user
from .routes import (
    incidents_router,
    analyze_router,
    resolve_router,
    reports_router,
    metrics_router,
    auth_router,
)
from .ws.log_stream import log_stream_handler
from .services.seeder import seed_database

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("aegisops")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("AegisOps backend starting up...")
    await init_db()
    async with AsyncSessionLocal() as session:
        await seed_database(session)
    logger.info("Backend ready on http://%s:%d", settings.HOST, settings.PORT)
    yield
    logger.info("Backend shutting down")


app = FastAPI(
    title="AegisOps API",
    description="AI-powered incident response & ops automation platform",
    version="1.0.0",
    docs_url="/api/v1/docs",
    redoc_url="/api/v1/redoc",
    openapi_url="/api/v1/openapi.json",
    lifespan=lifespan,
)

# ─── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── REST Routes ──────────────────────────────────────────────────────────────
PREFIX = "/api/v1"

# Auth is public — no token required
app.include_router(auth_router, prefix=PREFIX)

# All other routes require a valid JWT
_auth = [Depends(get_current_user)]
app.include_router(incidents_router, prefix=PREFIX, dependencies=_auth)
app.include_router(analyze_router,   prefix=PREFIX, dependencies=_auth)
app.include_router(resolve_router,   prefix=PREFIX, dependencies=_auth)
app.include_router(reports_router,   prefix=PREFIX, dependencies=_auth)
app.include_router(metrics_router,   prefix=PREFIX, dependencies=_auth)


# ─── WebSocket ────────────────────────────────────────────────────────────────
@app.websocket("/ws/logs/{incident_id}")
async def websocket_logs(websocket: WebSocket, incident_id: int):
    await log_stream_handler(websocket, incident_id)


# ─── Health ───────────────────────────────────────────────────────────────────
@app.get("/health", tags=["health"])
async def health():
    return {"status": "ok", "service": "aegisops-backend", "version": "1.0.0"}


@app.get("/", tags=["health"])
async def root():
    return {"message": "AegisOps API v1", "docs": "/api/v1/docs"}
