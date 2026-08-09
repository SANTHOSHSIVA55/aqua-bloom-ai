"""
Structured logging configuration and request-id middleware.
"""
import logging
import sys
import uuid

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

LOGGING_CONFIG = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "structured": {
            "format": "%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "stream": sys.stdout,
            "formatter": "structured",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": logging.INFO,
    },
}


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)


class RequestIDMiddleware(BaseHTTPMiddleware):
    """Attach a request id to every request and log basic request info."""

    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        logger = get_logger("api.request")
        logger.info("request start method=%s path=%s request_id=%s", request.method, request.url.path, request_id)
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        logger.info(
            "request end method=%s path=%s status=%s request_id=%s",
            request.method,
            request.url.path,
            response.status_code,
            request_id,
        )
        return response
