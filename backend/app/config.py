from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    database_url: str = "postgresql://evalforge:evalforge@localhost:5432/evalforge"
    environment: str = "development"
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    groq_api_key: str = ""

    model_config = {"env_file": ".env"}


@lru_cache
def get_settings() -> Settings:
    return Settings()
