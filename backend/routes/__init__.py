from .incidents import router as incidents_router
from .analyze import router as analyze_router
from .resolve import router as resolve_router
from .reports import router as reports_router
from .metrics import router as metrics_router
from .auth import router as auth_router

__all__ = [
    "incidents_router",
    "analyze_router",
    "resolve_router",
    "reports_router",
    "metrics_router",
    "auth_router",
]
