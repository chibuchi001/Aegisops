from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "AegisOps"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # Database — defaults to SQLite (zero-config dev)
    DATABASE_URL: str = "sqlite:///./aegisops.db"

    # AI configuration
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    AI_FALLBACK_ENABLED: bool = True  # Use pattern engine if no OpenAI key

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:3001", "http://localhost:3002"]

    # Log streaming
    LOG_STREAM_INTERVAL_MS: int = 1200

    # Security
    SECRET_KEY: str = "aegisops-dev-secret-key-change-in-production-min32chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 hours


settings = Settings()
