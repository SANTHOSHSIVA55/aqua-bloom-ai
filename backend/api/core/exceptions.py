from fastapi import HTTPException, status


class AppError(Exception):
    """Application-level error carrying an HTTP status and a public message."""

    def __init__(self, status_code: int, message: str, detail: str | None = None):
        self.status_code = status_code
        self.message = message
        self.detail = detail
        super().__init__(message)


def not_found(resource: str) -> AppError:
    return AppError(status.HTTP_404_NOT_FOUND, f"{resource} not found")
