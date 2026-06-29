class ApiException(Exception):
    def __init__(
        self,
        status_code: int,
        error_code: str,
        message: str,
        subcode: str | None = None,
        retry_after_sec: int | None = None,
    ) -> None:
        self.status_code = status_code
        self.error_code = error_code
        self.message = message
        self.subcode = subcode
        self.retry_after_sec = retry_after_sec
        super().__init__(message)
