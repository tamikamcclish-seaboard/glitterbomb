"""
Logging module — Structured logging setup with JSON and text output formats.

Provides:
1. Logger factory function that creates configured loggers
2. Structured logging in JSON or text format
3. File and console output
4. Log levels from DEBUG to CRITICAL
"""

import json
import logging
import logging.handlers
import sys
from pathlib import Path
from typing import Optional

from . import config as config_module


class JSONFormatter(logging.Formatter):
    """
    JSON formatter for structured logging.

    Converts log records to JSON objects for easier parsing and analysis.
    """

    def format(self, record: logging.LogRecord) -> str:
        """Format log record as JSON string."""
        log_obj = {
            "timestamp": self.formatTime(record),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno,
        }

        # Add exception info if present
        if record.exc_info:
            log_obj["exception"] = self.formatException(record.exc_info)

        return json.dumps(log_obj)


class TextFormatter(logging.Formatter):
    """
    Text formatter for human-readable logging.

    Uses a simple, readable format with timestamps and level indicators.
    """

    def format(self, record: logging.LogRecord) -> str:
        """Format log record as human-readable text."""
        timestamp = self.formatTime(record)
        level = record.levelname
        module = record.module
        message = record.getMessage()

        if record.exc_info:
            message += f"\n{self.formatException(record.exc_info)}"

        return f"[{timestamp}] {level:8} | {module:20} | {message}"


def get_logger(
    name: str,
    config: Optional[config_module.Config] = None,
) -> logging.Logger:
    """
    Create and configure a logger.

    Args:
        name: Logger name (typically __name__ from calling module)
        config: Configuration object. If None, uses Config.from_env()

    Returns:
        Configured logger instance

    Raises:
        ValueError: If configuration is invalid or log path is not writable
    """
    if config is None:
        config = config_module.Config.from_env()
        config.validate()

    logger = logging.getLogger(name)
    logger.setLevel(getattr(logging, config.log_level.value))

    # Prevent duplicate handlers if logger is already configured
    if logger.handlers:
        return logger

    # Select formatter based on config
    if config.log_format == config_module.LogFormat.JSON:
        formatter = JSONFormatter()
    else:
        formatter = TextFormatter()

    # Console handler (always add for interactive feedback)
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(getattr(logging, config.log_level.value))
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)

    # File handler (if log path is configured)
    if config.log_path:
        try:
            file_handler = logging.handlers.RotatingFileHandler(
                filename=config.log_path,
                maxBytes=10 * 1024 * 1024,  # 10 MB
                backupCount=5,  # Keep 5 backup files
            )
            file_handler.setLevel(getattr(logging, config.log_level.value))
            file_handler.setFormatter(formatter)
            logger.addHandler(file_handler)
        except (OSError, PermissionError) as e:
            logger.warning(f"Could not create file handler: {e}")

    return logger


def configure_root_logger(config: Optional[config_module.Config] = None) -> None:
    """
    Configure the root logger for the entire application.

    Call this once at application startup.

    Args:
        config: Configuration object. If None, uses Config.from_env()
    """
    if config is None:
        config = config_module.Config.from_env()
        config.validate()

    root_logger = logging.getLogger()
    root_logger.setLevel(getattr(logging, config.log_level.value))

    # Select formatter
    if config.log_format == config_module.LogFormat.JSON:
        formatter = JSONFormatter()
    else:
        formatter = TextFormatter()

    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(getattr(logging, config.log_level.value))
    console_handler.setFormatter(formatter)
    root_logger.addHandler(console_handler)

    # File handler
    if config.log_path:
        try:
            file_handler = logging.handlers.RotatingFileHandler(
                filename=config.log_path,
                maxBytes=10 * 1024 * 1024,
                backupCount=5,
            )
            file_handler.setLevel(getattr(logging, config.log_level.value))
            file_handler.setFormatter(formatter)
            root_logger.addHandler(file_handler)
        except (OSError, PermissionError) as e:
            console_handler.emit(
                logging.LogRecord(
                    name="logging",
                    level=logging.WARNING,
                    pathname="",
                    lineno=0,
                    msg=f"Could not create file handler: {e}",
                    args=(),
                    exc_info=None,
                )
            )
