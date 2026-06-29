
from fastapi import Request
from fastapi.responses import JSONResponse


def error_response(
    request: Request,
    *,
    status_code: int,
    error_code: str,
    message: str,
    subcode: str | None = None,
    recovery_hint: str | None = None,
    details: dict | None = None,
) -> JSONResponse:
    request_id = getattr(request.state, "request_id", None)
    body: dict = {
        "request_id": request_id or "00000000-0000-0000-0000-000000000000",
        "error_code": error_code,
        "message": message,
    }
    if subcode:
        body["subcode"] = subcode
    if recovery_hint:
        body["recovery_hint"] = recovery_hint
    if details:
        body["details"] = details
    return JSONResponse(status_code=status_code, content=body)
