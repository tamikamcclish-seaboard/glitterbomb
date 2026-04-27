"""
history_store.py
----------------
Append-only CSV store for weekly HTC vs Actual comparison results.

Each run appends one summary row per (week, resource) and one per (week, project).
Existing rows for the same week+source file are replaced to allow re-runs.

Schema — resource history:
    loaded_at, week_ending, source_actuals_file, source_htc_file,
    resource, actual_total, htc_total, variance, accuracy_pct

Schema — project history:
    loaded_at, week_ending, source_actuals_file, source_htc_file,
    project, actual_total, htc_total, variance, accuracy_pct
"""

from __future__ import annotations

import csv
import re
from datetime import datetime, timezone
from pathlib import Path


RESOURCE_COLS = [
    "loaded_at",
    "week_ending",
    "source_actuals_file",
    "source_htc_file",
    "resource",
    "actual_total",
    "htc_total",
    "variance",
    "accuracy_pct",
]

PROJECT_COLS = [
    "loaded_at",
    "week_ending",
    "source_actuals_file",
    "source_htc_file",
    "project",
    "actual_total",
    "htc_total",
    "variance",
    "accuracy_pct",
]

ACTUALS_DATE_PATTERN = re.compile(r"(\d{8})")


def _parse_week_ending(filename: str) -> str:
    """Extract YYYYMMDD from filename and return as YYYY-MM-DD."""
    match = ACTUALS_DATE_PATTERN.search(filename)
    if match:
        raw = match.group(1)
        return f"{raw[:4]}-{raw[4:6]}-{raw[6:]}"
    return "unknown"


def _read_csv(path: Path, columns: list[str]) -> list[dict[str, str]]:
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        return [row for row in reader if set(columns).issubset(row.keys())]


def _write_csv(path: Path, columns: list[str], rows: list[dict[str, str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=columns)
        writer.writeheader()
        writer.writerows(rows)


def _accuracy(actual: float, htc: float) -> float:
    if actual == 0 and htc == 0:
        return 100.0
    if actual <= 0 or htc <= 0:
        return 0.0
    return round(min(actual, htc) / max(actual, htc) * 100.0, 2)


class HistoryStore:
    def __init__(self, history_dir: Path) -> None:
        self.history_dir = Path(history_dir)
        self.resource_csv = self.history_dir / "resource_history.csv"
        self.project_csv = self.history_dir / "project_history.csv"

    # ------------------------------------------------------------------
    # Append
    # ------------------------------------------------------------------

    def append_run(
        self,
        actuals_filename: str,
        htc_filename: str,
        resource_actuals: dict[str, dict[str, float]],
        resource_htc: dict[str, dict[str, float]],
        project_actuals: dict[str, dict[str, float]],
        project_htc: dict[str, dict[str, float]],
        week_labels: list[tuple[str, str]],
    ) -> None:
        """
        Persist one week's results. Replaces any existing rows for the
        same (week_ending, source_actuals_file) combination.

        resource_actuals: {resource_name: {week_key: actual_hours, ...}}
        resource_htc:     {resource_name: {week_key: htc_hours, ...}}
        project_actuals:  {project_name:  {week_key: actual_hours, ...}}
        project_htc:      {project_name:  {week_key: htc_hours, ...}}
        week_labels:      [(week_key, display_label), ...]
        """
        loaded_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        week_ending = _parse_week_ending(actuals_filename)

        all_resources = sorted(set(resource_actuals) | set(resource_htc))
        new_resource_rows = []
        for resource in all_resources:
            actual = sum(resource_actuals.get(resource, {}).get(k, 0.0) for k, _ in week_labels)
            htc = sum(resource_htc.get(resource, {}).get(k, 0.0) for k, _ in week_labels)
            new_resource_rows.append({
                "loaded_at": loaded_at,
                "week_ending": week_ending,
                "source_actuals_file": actuals_filename,
                "source_htc_file": htc_filename,
                "resource": resource,
                "actual_total": f"{actual:.2f}",
                "htc_total": f"{htc:.2f}",
                "variance": f"{actual - htc:.2f}",
                "accuracy_pct": f"{_accuracy(actual, htc):.2f}",
            })

        all_projects = sorted(set(project_actuals) | set(project_htc))
        new_project_rows = []
        for project in all_projects:
            actual = sum(project_actuals.get(project, {}).get(k, 0.0) for k, _ in week_labels)
            htc = sum(project_htc.get(project, {}).get(k, 0.0) for k, _ in week_labels)
            new_project_rows.append({
                "loaded_at": loaded_at,
                "week_ending": week_ending,
                "source_actuals_file": actuals_filename,
                "source_htc_file": htc_filename,
                "project": project,
                "actual_total": f"{actual:.2f}",
                "htc_total": f"{htc:.2f}",
                "variance": f"{actual - htc:.2f}",
                "accuracy_pct": f"{_accuracy(actual, htc):.2f}",
            })

        self._upsert(self.resource_csv, RESOURCE_COLS, new_resource_rows, "resource", week_ending, actuals_filename)
        self._upsert(self.project_csv, PROJECT_COLS, new_project_rows, "project", week_ending, actuals_filename)

        print(f"  History: {len(new_resource_rows)} resource rows, {len(new_project_rows)} project rows → {self.history_dir}")

    def _upsert(
        self,
        csv_path: Path,
        columns: list[str],
        new_rows: list[dict[str, str]],
        entity_col: str,
        week_ending: str,
        actuals_filename: str,
    ) -> None:
        """Replace existing rows for this week+file, then append new rows."""
        existing = _read_csv(csv_path, columns)
        kept = [
            row for row in existing
            if not (row["week_ending"] == week_ending and row["source_actuals_file"] == actuals_filename)
        ]
        _write_csv(csv_path, columns, kept + new_rows)

    # ------------------------------------------------------------------
    # Read helpers
    # ------------------------------------------------------------------

    def read_resource_history(self) -> list[dict[str, str]]:
        return _read_csv(self.resource_csv, RESOURCE_COLS)

    def read_project_history(self) -> list[dict[str, str]]:
        return _read_csv(self.project_csv, PROJECT_COLS)

    def available_weeks(self) -> list[str]:
        rows = _read_csv(self.resource_csv, RESOURCE_COLS)
        return sorted({row["week_ending"] for row in rows})
