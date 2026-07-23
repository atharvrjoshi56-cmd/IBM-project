import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    """
    Application Settings loaded from Environment Variables or .env file.
    """
    app_name: str = "Quick-Summarize AI Utility"
    app_version: str = "1.0.0"
    
    # LLM Settings
    openai_api_key: Optional[str] = None
    model_name: str = "gpt-4o-mini"
    
    # Server Settings
    host: str = "0.0.0.0"
    port: int = 8000
    environment: str = "development"
    
    # Configuration to load from .env file securely
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
