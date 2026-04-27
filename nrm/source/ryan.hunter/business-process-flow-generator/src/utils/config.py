"""
Configuration module — Loads and validates application settings from .env.

Provides a centralized Config object that:
1. Reads .env file (or environment variables)
2. Validates required fields
3. Provides type-safe access to all configuration
4. Supports multiple LLM providers (Claude, Azure OpenAI)
"""

import os
from dataclasses import dataclass
from enum import Enum
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv


class LLMProvider(Enum):
    """Supported LLM providers."""

    CLAUDE = "claude"
    AZURE = "azure"
    OPENAI = "openai"
    NONE = "none"


class LogFormat(Enum):
    """Supported logging output formats."""

    JSON = "json"
    TEXT = "text"


class LogLevel(Enum):
    """Supported logging levels."""

    DEBUG = "DEBUG"
    INFO = "INFO"
    WARNING = "WARNING"
    ERROR = "ERROR"
    CRITICAL = "CRITICAL"


@dataclass
class Config:
    """
    Application configuration.

    Loaded from .env file or environment variables. Provides type-safe access
    to all configuration values with sensible defaults.
    """

    # LLM Configuration
    llm_provider: LLMProvider
    anthropic_api_key: Optional[str]
    azure_openai_key: Optional[str]
    azure_openai_endpoint: Optional[str]
    openai_api_key: Optional[str]

    # Database Configuration
    database_path: Path
    database_retention_days: int

    # Logging Configuration
    log_level: LogLevel
    log_format: LogFormat
    log_path: Optional[Path]

    # Application Settings
    max_document_size_mb: int
    enable_debug: bool

    @staticmethod
    def from_env() -> "Config":
        """
        Load configuration from .env file and environment variables.

        Raises:
            ValueError: If required fields are missing or invalid
        """
        # Load .env file from current directory or parent directories
        env_file = Path(".env")
        if not env_file.exists():
            env_file = Path.cwd() / ".env"

        if env_file.exists():
            load_dotenv(env_file)

        # LLM Provider (required)
        provider_str = os.getenv("LLM_PROVIDER", "claude").lower()
        try:
            llm_provider = LLMProvider(provider_str)
        except ValueError:
            raise ValueError(
                f"Invalid LLM_PROVIDER: {provider_str}. "
                f"Must be 'claude', 'azure', 'openai', or 'none'"
            ) from None

        # Validate LLM credentials based on provider
        anthropic_api_key = os.getenv("ANTHROPIC_API_KEY")
        azure_openai_key = os.getenv("AZURE_OPENAI_KEY")
        azure_openai_endpoint = os.getenv("AZURE_OPENAI_ENDPOINT")
        openai_api_key = os.getenv("OPENAI_API_KEY")

        if llm_provider == LLMProvider.CLAUDE:
            if not anthropic_api_key:
                raise ValueError(
                    "LLM_PROVIDER=claude requires ANTHROPIC_API_KEY in .env"
                )
        elif llm_provider == LLMProvider.AZURE:
            if not azure_openai_key or not azure_openai_endpoint:
                raise ValueError(
                    "LLM_PROVIDER=azure requires AZURE_OPENAI_KEY "
                    "and AZURE_OPENAI_ENDPOINT in .env"
                )
        elif llm_provider == LLMProvider.OPENAI:
            if not openai_api_key:
                raise ValueError(
                    "LLM_PROVIDER=openai requires OPENAI_API_KEY in .env"
                )
        elif llm_provider == LLMProvider.NONE:
            # Rule-based extraction only — no API key required
            pass

        # Database Configuration
        db_path = os.getenv("DATABASE_PATH", "./data/bpfg.db")
        database_path = Path(db_path).expanduser().resolve()

        # Create database directory if it doesn't exist
        database_path.parent.mkdir(parents=True, exist_ok=True)

        try:
            database_retention_days = int(
                os.getenv("DATABASE_RETENTION_DAYS", "90")
            )
        except ValueError:
            raise ValueError("DATABASE_RETENTION_DAYS must be an integer") from None

        # Logging Configuration
        log_level_str = os.getenv("LOG_LEVEL", "INFO").upper()
        try:
            log_level = LogLevel[log_level_str]
        except KeyError:
            raise ValueError(
                f"Invalid LOG_LEVEL: {log_level_str}. "
                f"Must be DEBUG, INFO, WARNING, ERROR, or CRITICAL"
            ) from None

        log_format_str = os.getenv("LOG_FORMAT", "json").lower()
        try:
            log_format = LogFormat(log_format_str)
        except ValueError:
            raise ValueError(
                f"Invalid LOG_FORMAT: {log_format_str}. Must be 'json' or 'text'"
            ) from None

        log_path_str = os.getenv("LOG_PATH")
        log_path = None
        if log_path_str:
            log_path = Path(log_path_str).expanduser().resolve()
            log_path.parent.mkdir(parents=True, exist_ok=True)
        else:
            # Default: logs/ directory
            default_log_dir = Path("./logs").resolve()
            default_log_dir.mkdir(parents=True, exist_ok=True)
            log_path = default_log_dir / "bpfg.log"

        # Application Settings
        try:
            max_document_size_mb = int(os.getenv("MAX_DOCUMENT_SIZE_MB", "50"))
        except ValueError:
            raise ValueError("MAX_DOCUMENT_SIZE_MB must be an integer") from None

        enable_debug = os.getenv("ENABLE_DEBUG", "false").lower() in (
            "true",
            "1",
            "yes",
        )

        return Config(
            llm_provider=llm_provider,
            anthropic_api_key=anthropic_api_key,
            azure_openai_key=azure_openai_key,
            azure_openai_endpoint=azure_openai_endpoint,
            openai_api_key=openai_api_key,
            database_path=database_path,
            database_retention_days=database_retention_days,
            log_level=log_level,
            log_format=log_format,
            log_path=log_path,
            max_document_size_mb=max_document_size_mb,
            enable_debug=enable_debug,
        )

    def validate(self) -> None:
        """
        Validate configuration for completeness and correctness.

        Raises:
            ValueError: If any required value is missing or invalid
        """
        # Ensure database directory is writable
        try:
            self.database_path.parent.touch()
            self.database_path.parent.chmod(0o755)
        except (OSError, PermissionError) as e:
            raise ValueError(
                f"Database directory is not writable: {self.database_path.parent}"
            ) from e

        # Ensure log directory is writable
        if self.log_path:
            try:
                self.log_path.parent.mkdir(parents=True, exist_ok=True)
                self.log_path.parent.chmod(0o755)
            except (OSError, PermissionError) as e:
                raise ValueError(
                    f"Log directory is not writable: {self.log_path.parent}"
                ) from e

    def __repr__(self) -> str:
        """Return string representation (omitting sensitive keys)."""
        return (
            f"Config(llm_provider={self.llm_provider.value}, "
            f"database_path={self.database_path}, "
            f"log_level={self.log_level.value}, "
            f"log_format={self.log_format.value}, "
            f"debug={self.enable_debug})"
        )
