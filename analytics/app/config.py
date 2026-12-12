from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Detector settings, overridable with ANALYTICS_* environment variables."""

    model_config = SettingsConfigDict(env_prefix="ANALYTICS_")

    min_points: int = 30
    max_points: int = 5000
    contamination: float = 0.03
    rolling_window: int = 12
    z_threshold: float = 3.5
    random_state: int = 42


@lru_cache
def get_settings() -> Settings:
    return Settings()
