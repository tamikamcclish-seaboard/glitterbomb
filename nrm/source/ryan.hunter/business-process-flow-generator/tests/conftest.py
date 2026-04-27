"""Tests configuration and shared fixtures."""

import pytest
from pathlib import Path
from unittest.mock import Mock

from src.utils.config import Config


@pytest.fixture(scope="session")
def sample_txt_content() -> str:
    """Simple multi-line process description used across tests."""
    return (
        "Step 1: Vendor submits purchase request.\n"
        "Step 2: HR reviews and approves.\n"
        "Step 3: Finance processes payment.\n"
    )


@pytest.fixture
def mock_config() -> Config:
    """Minimal mock Config suitable for unit tests that need a Config instance."""
    cfg = Mock(spec=Config)
    return cfg


@pytest.fixture
def txt_file(tmp_path, sample_txt_content) -> Path:
    """Write sample TXT content to a temp file and return its path."""
    f = tmp_path / "process.txt"
    f.write_text(sample_txt_content, encoding="utf-8")
    return f
