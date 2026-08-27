import os
from pathlib import Path
from dotenv import load_dotenv

# Base project directory
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=True)


class BaseConfig:
    """Base application configuration."""
    SECRET_KEY = os.getenv("SECRET_KEY", "flowai-super-secret-key-2026")
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "gemini-3.7-flash")
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", 16 * 1024 * 1024))  # 16 MB
    ALLOWED_EXTENSIONS = {"txt", "pdf", "doc", "docx", "png", "jpg", "jpeg", "webp", "json", "md", "csv", "py", "js", "html", "css"}
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*")
    STORAGE_DIR = BASE_DIR / "storage"
    DEBUG = False
    TESTING = False


class DevelopmentConfig(BaseConfig):
    """Development environment configuration."""
    DEBUG = True


class ProductionConfig(BaseConfig):
    """Production environment configuration."""
    DEBUG = False


class TestingConfig(BaseConfig):
    """Testing environment configuration."""
    TESTING = True
    DEBUG = True
    GEMINI_API_KEY = "test-mock-key"


config_by_name = {
    "development": DevelopmentConfig,
    "production": ProductionConfig,
    "testing": TestingConfig,
    "default": DevelopmentConfig,
}
