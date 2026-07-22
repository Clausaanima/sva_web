from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_ROOT = Path(__file__).resolve().parents[2]
_REPO_ROOT = _BACKEND_ROOT.parents[1]
_OPENAPI_PATH = _REPO_ROOT / "documentation" / "05_appendix" / "openapi_sva_v1.yaml"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "SVA Web API"
    app_version: str = "1.0.0"
    debug: bool = False
    environment: str = "development"
    api_prefix: str = "/api/v1"

    database_url: str = (
        "postgresql+psycopg://postgres:YOUR_PASSWORD@127.0.0.1:5433/sva"
    )
    database_api_url: str | None = None
    sva_api_password: str = "SvaApi_Dev_2026!"
    access_code_pepper: str = "dev-access-code-pepper-min-16-ch"

    jwt_secret_key: str = "change-me-dev-only-min-32-chars-long!!"
    jwt_algorithm: str = "HS256"
    jwt_access_expire_minutes: int = 15
    jwt_refresh_expire_days: int = 7

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    site_public_url: str = "http://127.0.0.1:3000"

    # Пул БД на воркер. Итог коннектов: workers × 2 движка × (pool_size + max_overflow).
    # Свериться с max_connections Managed PostgreSQL перед ростом WEB_CONCURRENCY.
    db_pool_size: int = 5
    db_max_overflow: int = 5
    db_pool_recycle_sec: int = 1800
    # statement_timeout — только для API-движка (пользовательские запросы должны быть быстрыми).
    # Админский движок обслуживает массовые импорты 1С и login — таймаут не вешаем (0 = выкл).
    db_statement_timeout_ms: int = 15000
    db_admin_statement_timeout_ms: int = 0

    # Redis read-through cache (staging/prod; пусто = BYPASS)
    redis_url: str | None = None

    # Метрики (P3-15): Bearer-токен для GET /metrics. Пусто = 404 в проде.
    # Пример: METRICS_TOKEN=<случайный 32 символа>; задать в Prometheus scrape_config.
    metrics_token: str | None = None

    # Логирование медленных HTTP-запросов и SQL-запросов (P3-15).
    slow_request_threshold_ms: int = 500
    slow_sql_threshold_ms: int = 500

    # Yandex Object Storage (S3-compatible) — каталог фото; локальный диск если выкл.
    s3_catalog_enabled: bool = False
    s3_endpoint: str = "https://storage.yandexcloud.net"
    s3_bucket: str | None = None
    s3_access_key: str | None = None
    s3_secret_key: str | None = None
    s3_region: str = "ru-central1"
    cdn_public_url: str | None = None
    onec_exchange_root: str = str(_REPO_ROOT / "integration" / "1c" / "exchange")
    # http — outbox + API only; file — outgoing files; both — dev fallback.
    onec_sync_transport: str = "http"
    # Audit actor for automated 1C file imports (default: seed staff user).
    sync_1c_actor_user_id: str = "e1000002-0002-4002-8002-000000000002"
    sync_1c_poll_interval_sec: float = 3.0

    @property
    def s3_catalog_configured(self) -> bool:
        return bool(
            self.s3_catalog_enabled
            and self.s3_bucket
            and self.s3_access_key
            and self.s3_secret_key
            and self.cdn_public_url
        )

    @property
    def api_database_url(self) -> str:
        if self.database_api_url:
            return self.database_api_url
        from sqlalchemy.engine import make_url

        url = make_url(self.database_url)
        return url.set(
            username="sva_api", password=self.sva_api_password
        ).render_as_string(hide_password=False)

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def openapi_path(self) -> Path:
        return _OPENAPI_PATH

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() == "production"


_DEV_JWT_SECRETS = frozenset(
    {
        "change-me-dev-only-min-32-chars-long!!",
        "change-me-prod-min-32-chars-random!!",
    }
)
_DEV_API_PASSWORDS = frozenset({"SvaApi_Dev_2026!"})
_DEV_ACCESS_CODE_PEPPERS = frozenset(
    {
        "dev-access-code-pepper-min-16-ch",
        "change-me-access-code-pepper",
    }
)


def _validate_production_settings(settings: Settings) -> None:
    errors: list[str] = []
    if (
        settings.jwt_secret_key in _DEV_JWT_SECRETS
        or settings.jwt_secret_key.strip().lower().startswith("change-me")
    ):
        errors.append("JWT_SECRET_KEY must not use a dev placeholder in production")
    if settings.sva_api_password in _DEV_API_PASSWORDS:
        errors.append("SVA_API_PASSWORD must not use the dev default in production")
    if (
        settings.access_code_pepper in _DEV_ACCESS_CODE_PEPPERS
        or len(settings.access_code_pepper.strip()) < 16
    ):
        errors.append("ACCESS_CODE_PEPPER must be a unique secret (>=16 chars) in production")
    if errors:
        raise RuntimeError("; ".join(errors))


def get_settings() -> Settings:
    """Каждый вызов читает .env заново (удобно при правке без рестарта uvicorn)."""
    settings = Settings()
    if settings.is_production:
        _validate_production_settings(settings)
    return settings
