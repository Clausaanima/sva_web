import logging

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.errors import error_response
from app.api.exceptions import ApiException

logger = logging.getLogger("sva.api")


def register_exception_handlers(app) -> None:
    @app.exception_handler(ApiException)
    async def api_exception_handler(request: Request, exc: ApiException):
        response = error_response(
            request,
            status_code=exc.status_code,
            error_code=exc.error_code,
            message=exc.message,
            subcode=exc.subcode,
        )
        if exc.retry_after_sec is not None:
            response.headers["Retry-After"] = str(exc.retry_after_sec)
        return response

    @app.exception_handler(RequestValidationError)
    async def validation_handler(request: Request, exc: RequestValidationError):
        details = {"errors": exc.errors()}
        return error_response(
            request,
            status_code=422,
            error_code="VALIDATION_ERROR",
            message="Request validation failed",
            subcode="PAYLOAD_SCHEMA_MISMATCH",
            details=details,
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        code = "NOT_FOUND" if exc.status_code == 404 else "HTTP_ERROR"
        return error_response(
            request,
            status_code=exc.status_code,
            error_code=code,
            message=str(exc.detail),
        )

    @app.exception_handler(Exception)
    async def unhandled_handler(request: Request, exc: Exception):
        request_id = getattr(request.state, "request_id", "unknown")
        logger.exception("Unhandled error request_id=%s", request_id)
        return error_response(
            request,
            status_code=500,
            error_code="INTERNAL_ERROR",
            message="An unexpected error occurred",
            subcode="UNEXPECTED_FAILURE",
        )
