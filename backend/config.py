from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    ollama_model: str = "llama3.2:latest"
    ollama_host: str = "http://localhost:11435"
    ai_enabled: bool = True
    ai_summary_interval: int = 8
    ai_fallback_mode: str = "heuristic"
    db_path: str = "hmi.db"
    ws_host: str = "0.0.0.0"
    ws_port: int = 8000
    simulator_interval_seconds: float = 2.0
    alarm_snooze_seconds: int = 120

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
