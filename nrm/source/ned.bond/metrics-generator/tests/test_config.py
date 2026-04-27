"""Unit tests for config.py — loading, validation, and defaults."""

import os
import sys
import pytest
import yaml

# Ensure the project root is importable
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from config import load_config, validate_config


# ---------------------------------------------------------------------------
# Helper: a minimal valid config dict for mutation in failure tests
# ---------------------------------------------------------------------------

def _valid_cfg() -> dict:
    """Return a minimal valid config dict."""
    return {
        "quarter": {
            "label": "Q1 2026",
            "report_period": "January – March 2026",
            "start_date": "2026-01-01",
            "end_date": "2026-03-31",
            "first_week_boundary": "2025-12-22",
        },
        "paths": {
            "source_dir": "some/dir",
            "template": "template.pptx",
            "output": "Quarterly_Metrics.pptx",
            "output_fallback": "Quarterly_Metrics_copy.pptx",
        },
        "teams": [
            {
                "key": "T1",
                "label": "Team One",
                "ppm_members": ["Member, A"],
                "incident_teams": ["Infra"],
                "sr_teams": ["Infra"],
                "owner_filter": None,
                "extra_kpi": None,
            }
        ],
    }


# ---------------------------------------------------------------------------
# 1. Valid config loads without error
# ---------------------------------------------------------------------------

def test_valid_config_loads(tmp_path):
    """load_config() returns a dict with all expected top-level keys."""
    cfg_data = _valid_cfg()
    cfg_file = tmp_path / "config.yaml"
    cfg_file.write_text(yaml.dump(cfg_data), encoding="utf-8")

    result = load_config(str(cfg_file))

    assert isinstance(result, dict)
    assert "quarter" in result
    assert "paths" in result
    assert "teams" in result
    # Verify nested keys survived
    assert result["quarter"]["label"] == "Q1 2026"
    assert result["paths"]["source_dir"] == "some/dir"
    assert len(result["teams"]) == 1


# ---------------------------------------------------------------------------
# 2. Missing required field raises SystemExit
# ---------------------------------------------------------------------------

def test_missing_quarter_raises_exit():
    """validate_config() exits when 'quarter' key is missing."""
    cfg = _valid_cfg()
    del cfg["quarter"]

    with pytest.raises(SystemExit):
        validate_config(cfg)


# ---------------------------------------------------------------------------
# 3. Invalid date format raises SystemExit
# ---------------------------------------------------------------------------

def test_invalid_date_format_raises_exit():
    """validate_config() exits when a date string is not YYYY-MM-DD."""
    cfg = _valid_cfg()
    cfg["quarter"]["start_date"] = "not-a-date"

    with pytest.raises(SystemExit):
        validate_config(cfg)


# ---------------------------------------------------------------------------
# 4. end_date before start_date raises SystemExit
# ---------------------------------------------------------------------------

def test_end_before_start_raises_exit():
    """validate_config() exits when end_date is before start_date."""
    cfg = _valid_cfg()
    cfg["quarter"]["start_date"] = "2026-06-01"
    cfg["quarter"]["end_date"] = "2026-03-31"

    with pytest.raises(SystemExit):
        validate_config(cfg)


# ---------------------------------------------------------------------------
# 5. Default paths applied when omitted
# ---------------------------------------------------------------------------

def test_default_paths_applied(tmp_path):
    """load_config() sets template default to 'template.pptx' when omitted."""
    cfg_data = _valid_cfg()
    del cfg_data["paths"]["template"]
    del cfg_data["paths"]["output"]
    del cfg_data["paths"]["output_fallback"]

    cfg_file = tmp_path / "config.yaml"
    cfg_file.write_text(yaml.dump(cfg_data), encoding="utf-8")

    result = load_config(str(cfg_file))

    assert result["paths"]["template"] == "template.pptx"
    assert result["paths"]["output"] == "Quarterly_Metrics.pptx"
    assert result["paths"]["output_fallback"] == "Quarterly_Metrics_copy.pptx"


# ---------------------------------------------------------------------------
# 6. Invalid extra_kpi value raises SystemExit
# ---------------------------------------------------------------------------

def test_invalid_extra_kpi_raises_exit():
    """validate_config() exits when extra_kpi is not 'after_hours', 'tpi', or null."""
    cfg = _valid_cfg()
    cfg["teams"][0]["extra_kpi"] = "invalid"

    with pytest.raises(SystemExit):
        validate_config(cfg)


# ---------------------------------------------------------------------------
# 7. Empty teams list raises SystemExit
# ---------------------------------------------------------------------------

def test_empty_teams_raises_exit():
    """validate_config() exits when teams is an empty list."""
    cfg = _valid_cfg()
    cfg["teams"] = []

    with pytest.raises(SystemExit):
        validate_config(cfg)
