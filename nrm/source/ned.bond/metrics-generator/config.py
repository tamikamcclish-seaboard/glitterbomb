"""
Configuration loading and validation for the Metrics Generator.
"""

import os
import sys
import yaml
from datetime import datetime


_VALID_EXTRA_KPI = {"after_hours", "tpi", None}

_PATH_DEFAULTS = {
    "template": "template.pptx",
    "output": "Quarterly_Metrics.pptx",
    "output_fallback": "Quarterly_Metrics_copy.pptx",
}


def load_config(path: str) -> dict:
    """Read a YAML config file and apply defaults for optional fields."""
    try:
        with open(path, "r", encoding="utf-8") as f:
            cfg = yaml.safe_load(f)
    except FileNotFoundError:
        print(f"Error: Config file not found — {path}", file=sys.stderr)
        sys.exit(1)
    except yaml.YAMLError as e:
        print(f"Error: Invalid YAML syntax in config file — {path}\n{e}", file=sys.stderr)
        sys.exit(1)

    if not isinstance(cfg, dict):
        print(f"Error: config file is not a YAML mapping — {path}", file=sys.stderr)
        sys.exit(1)

    # Apply path defaults
    paths = cfg.setdefault("paths", {})
    for key, default in _PATH_DEFAULTS.items():
        paths.setdefault(key, default)

    # Default owner_filter and extra_kpi per team
    for team in cfg.get("teams", []):
        team.setdefault("owner_filter", None)
        team.setdefault("extra_kpi", None)

    validate_config(cfg)
    return cfg


def _fail(msg: str) -> None:
    """Print an error message and exit."""
    print(f"Error: {msg}", file=sys.stderr)
    sys.exit(1)


def _parse_date(value: str, field_name: str) -> datetime:
    """Parse a YYYY-MM-DD string, exit on failure."""
    try:
        return datetime.strptime(str(value), "%Y-%m-%d")
    except (ValueError, TypeError):
        _fail(f"'{field_name}' must be a valid date in YYYY-MM-DD format, got: {value!r}")


def validate_config(cfg: dict) -> None:
    """Validate required fields, date formats, and enum values. Exits on failure."""

    # --- Top-level keys ---
    for key in ("quarter", "paths", "teams"):
        if key not in cfg:
            _fail(f"Missing required top-level key: '{key}'")

    # --- Quarter fields ---
    quarter = cfg["quarter"]
    if not isinstance(quarter, dict):
        _fail("'quarter' must be a mapping")

    required_quarter = ["label", "report_period", "start_date", "end_date", "first_week_boundary"]
    for field in required_quarter:
        if field not in quarter or not quarter[field]:
            _fail(f"Missing required quarter field: 'quarter.{field}'")

    # Validate date formats and ordering
    start = _parse_date(quarter["start_date"], "quarter.start_date")
    end = _parse_date(quarter["end_date"], "quarter.end_date")
    first_week = _parse_date(quarter["first_week_boundary"], "quarter.first_week_boundary")

    if end <= start:
        _fail(f"'quarter.end_date' ({quarter['end_date']}) must be after 'quarter.start_date' ({quarter['start_date']})")

    if first_week >= start:
        _fail(f"'quarter.first_week_boundary' ({quarter['first_week_boundary']}) must be before 'quarter.start_date' ({quarter['start_date']})")

    # --- Paths fields ---
    paths = cfg["paths"]
    if not isinstance(paths, dict):
        _fail("'paths' must be a mapping")

    if "source_dir" not in paths or not paths["source_dir"]:
        _fail("Missing required paths field: 'paths.source_dir'")

    # --- Teams ---
    teams = cfg["teams"]
    if not isinstance(teams, list) or len(teams) == 0:
        _fail("'teams' must be a non-empty list")

    required_team_fields = ["key", "label", "ppm_members", "incident_teams", "sr_teams"]
    for i, team in enumerate(teams):
        if not isinstance(team, dict):
            _fail(f"teams[{i}] must be a mapping")

        for field in required_team_fields:
            if field not in team:
                _fail(f"teams[{i}] ('{team.get('key', '?')}') missing required field: '{field}'")

        # ppm_members, incident_teams, sr_teams must be non-empty lists
        for list_field in ("ppm_members", "incident_teams", "sr_teams"):
            val = team[list_field]
            if not isinstance(val, list) or len(val) == 0:
                _fail(f"teams[{i}] ('{team['key']}') '{list_field}' must be a non-empty list")

        # extra_kpi enum check
        extra = team.get("extra_kpi")
        if extra not in _VALID_EXTRA_KPI:
            _fail(f"teams[{i}] ('{team['key']}') 'extra_kpi' must be 'after_hours', 'tpi', or null — got: {extra!r}")
