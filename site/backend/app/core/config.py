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
    api_prefix: str = "/api/v1"

    database_url: str = (
        "postgresql+psycopg://postgres:YOUR_PASSWORD@127.0.0.1:5433/sva"
    )
    database_api_url: str | None = None
    sva_api_password: str = "SvaApi_Dev_2026!"

    jwt_secret_key: str = "change-me-dev-only-min-32-chars-long!!"
    jwt_algorithm: str = "HS256"
    jwt_access_expire_minutes: int = 15
    jwt_refresh_expire_days: int = 7

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    site_public_url: str = "http://127.0.0.1:3000"

    # GigaChat — текстовый совет (Freemium, developers.sber.ru).
    gigachat_credentials: str | None = None
    gigachat_model: str = "GigaChat"
    # Модель для text2image; если пусто — как gigachat_model (для эскиза часто GigaChat-2-Max).
    gigachat_image_model: str | None = None
    gigachat_scope: str = "GIGACHAT_API_PERS"
    gigachat_verify_ssl: bool = False

    # Локальный Ollama (запасной вариант, по умолчанию выключен).
    ollama_enabled: bool = False
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "llama3.2:1b"

    # Redis read-through cache (staging/prod; пусто = BYPASS)
    redis_url: str | None = None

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


def get_settings() -> Settings:
    """Каждый вызов читает .env заново (удобно при правке без рестарта uvicorn)."""
    return Settings()
