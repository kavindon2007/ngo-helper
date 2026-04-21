from pydantic_settings import BaseSettings
from functools import lru_cache

import secrets
from pydantic import Field

class Settings(BaseSettings):
    gemini_api_key: str = ""
    google_maps_api_key: str = ""
    firebase_service_account_path: str = "./firebase-service-account.json"
    environment: str = "development"
    allowed_origins: str = "http://localhost:3000,http://localhost:5173"
    secret_key: str = Field(default_factory=lambda: secrets.token_hex(32))

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
