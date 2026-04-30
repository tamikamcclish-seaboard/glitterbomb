from __future__ import annotations

import os
import re
import zipfile
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from functools import lru_cache
from pathlib import Path

from extract_hours_report import load_shared_strings, load_sheet_rows, workbook_sheet_map


ACTUALS_PATTERN = re.compile(r"^4 Week Actuals thru (\d{8})\.xlsx$", re.IGNORECASE)
HTC_PATTERN = re.compile(r"^PMO 12-Week Resource HTC (\d{8})\.(?:xlsm|xlsx)$", re.IGNORECASE)
ACTUALS_OVERRIDE_ENV = "PMO_ACTUALS_THRU_DATE"
SOURCE_DIR_ENV = "PMO_REPORTS_DIR"


class DataDiscoveryError(RuntimeError):
    pass


@dataclass(frozen=True)
class ReportFile:
    path: Path
    report_date: date


@dataclass(frozen=True)
class WeekMatch:
    week_start: date
    actual_hours: float
    estimated_hours: float
    htc_file: ReportFile


@dataclass(frozen=True)
class ComparisonDataset:
    source_dir: Path
    actual_file: ReportFile
    week_starts: tuple[date, ...]
    week_labels: tuple[tuple[str, str], ...]
    week_matches: tuple[WeekMatch, ...]
    actual_by_week: dict[str, float]
    estimated_by_week: dict[str, float]
    actual_by_resource: dict[str, dict[str, float]]
    estimated_by_resource: dict[str, dict[str, float]]
    actual_by_project: dict[str, dict[str, float]]
    estimated_by_project: dict[str, dict[str, float]]


def _parse_report_date(raw_value: str) -> date:
    return datetime.strptime(raw_value, "%Y%m%d").date()


def _parse_header_date(raw_value: str) -> date | None:
    value = raw_value.strip()
    for fmt in ("%m/%d/%Y", "%m/%d/%y"):
        try:
            return datetime.strptime(value, fmt).date()
        except ValueError:
            continue
    return None


def _week_key(week_start: date) -> str:
    return week_start.strftime("%m/%d/%Y")


def week_label(week_start: date) -> str:
    week_end = week_start + timedelta(days=6)
    if week_start.month == week_end.month:
        return f"{week_start.strftime('%B')} {week_start.day}-{week_end.day}, {week_start.year}"
    return f"{week_start.strftime('%B')} {week_start.day}-{week_end.strftime('%B')} {week_end.day}, {week_start.year}"


def format_hours(value: float) -> str:
    return f"{value:.2f}"


def format_percent(value: float) -> str:
    return f"{value:.2f}%"


def normalize_number(value: str) -> float:
    if value == "":
        return 0.0
    return float(value)


def estimate_accuracy(actual: float, estimated: float) -> float:
    if actual == 0 and estimated == 0:
        return 100.0
    if actual <= 0 or estimated <= 0:
        return 0.0
    return min(actual, estimated) / max(actual, estimated) * 100.0


def default_source_dir() -> Path:
    configured = os.environ.get(SOURCE_DIR_ENV)
    if configured:
        return Path(configured).expanduser().resolve()
    return Path(__file__).parent


def _discover_files(source_dir: Path) -> tuple[list[ReportFile], list[ReportFile]]:
    if not source_dir.exists():
        raise DataDiscoveryError(
            f"Source folder does not exist: {source_dir}. Set {SOURCE_DIR_ENV} to your SharePoint-synced Weekly PMO Reports folder."
        )

    actuals_files: list[ReportFile] = []
    htc_files: list[ReportFile] = []
    for item in source_dir.iterdir():
        if not item.is_file():
            continue
        actuals_match = ACTUALS_PATTERN.match(item.name)
        if actuals_match:
            actuals_files.append(ReportFile(item, _parse_report_date(actuals_match.group(1))))
            continue
        htc_match = HTC_PATTERN.match(item.name)
        if htc_match:
            htc_files.append(ReportFile(item, _parse_report_date(htc_match.group(1))))

    actuals_files.sort(key=lambda item: item.report_date)
    htc_files.sort(key=lambda item: item.report_date)
    return actuals_files, htc_files


def _choose_actual_file(actuals_files: list[ReportFile]) -> ReportFile:
    if not actuals_files:
        raise DataDiscoveryError(
            "No actuals workbooks were found. Expected files named like '4 Week Actuals thru YYYYMMDD.xlsx'."
        )

    override = os.environ.get(ACTUALS_OVERRIDE_ENV)
    if not override:
        return actuals_files[-1]

    target_date = _parse_report_date(override)
    for report_file in actuals_files:
        if report_file.report_date == target_date:
            return report_file

    raise DataDiscoveryError(
        f"No actuals workbook matched {ACTUALS_OVERRIDE_ENV}={override}."
    )


def _load_sheet_rows_from_path(path: Path) -> dict[str, list[list[str]]]:
    with zipfile.ZipFile(path) as archive:
        shared_strings = load_shared_strings(archive)
        sheet_map = workbook_sheet_map(archive)
        return {
            name: load_sheet_rows(archive, sheet_path, shared_strings)
            for name, sheet_path in sheet_map.items()
        }


@lru_cache(maxsize=None)
def workbook_rows(path: Path) -> dict[str, list[list[str]]]:
    return _load_sheet_rows_from_path(path)


def _actual_sheet_names(path: Path) -> list[str]:
    names: list[str] = []
    for name, rows in workbook_rows(path).items():
        if len(rows) < 2:
            continue
        header = [cell.strip() for cell in rows[0]]
        second_row = [cell.strip() for cell in rows[1]]
        if "Resource" not in header or "Project" not in header or "Task" not in header:
            continue
        if "Total" not in header:
            continue
        if "Role" in header:
            continue
        if not any(cell == "Actual Hours" for cell in second_row):
            continue
        if sum(1 for cell in header if _parse_header_date(cell)) >= 4:
            names.append(name)
    return names


def _htc_sheet_names(path: Path) -> list[str]:
    names: list[str] = []
    for name, rows in workbook_rows(path).items():
        if not rows:
            continue
        header = [cell.strip() for cell in rows[0]]
        if "Resource" not in header or "Project" not in header:
            continue
        if "Task" not in header and "Role" not in header:
            continue
        if sum(1 for cell in header if _parse_header_date(cell)) >= 1:
            names.append(name)
    return names


def _actual_week_starts(actual_file: ReportFile) -> tuple[date, ...]:
    candidate_dates: list[date] = []
    for sheet_name in _actual_sheet_names(actual_file.path):
        rows = workbook_rows(actual_file.path)[sheet_name]
        for cell in rows[0]:
            parsed = _parse_header_date(cell)
            if parsed is not None:
                candidate_dates.append(parsed)

    week_starts = sorted(set(candidate_dates))
    if not week_starts:
        raise DataDiscoveryError(
            f"Could not find weekly date columns in actuals workbook {actual_file.path.name}."
        )
    return tuple(week_starts)


def _empty_week_map(week_starts: tuple[date, ...]) -> dict[str, float]:
    return {_week_key(week_start): 0.0 for week_start in week_starts}


def _aggregate_actuals(actual_file: ReportFile, week_starts: tuple[date, ...]) -> tuple[
    dict[str, float],
    dict[str, dict[str, float]],
    dict[str, dict[str, float]],
]:
    actual_by_week = _empty_week_map(week_starts)
    actual_by_resource: dict[str, dict[str, float]] = {}
    actual_by_project: dict[str, dict[str, float]] = defaultdict(lambda: _empty_week_map(week_starts))

    requested_weeks = set(week_starts)

    for sheet_name in _actual_sheet_names(actual_file.path):
        rows = workbook_rows(actual_file.path)[sheet_name]
        header = rows[0]
        col_map = {header[index].strip(): index for index in range(len(header))}
        date_columns = {
            _week_key(parsed): index
            for index, raw_value in enumerate(header)
            for parsed in [_parse_header_date(raw_value)]
            if parsed is not None and parsed in requested_weeks
        }

        for row in rows[2:]:
            padded = row + [""] * max(0, len(header) - len(row))
            resource = padded[col_map["Resource"]].strip()
            project = padded[col_map["Project"]].strip()
            task = padded[col_map["Task"]].strip()
            if not resource:
                continue

            if not project and not task:
                actual_by_resource[resource] = {
                    week_key: normalize_number(padded[column_index])
                    for week_key, column_index in date_columns.items()
                }
                for week_key, value in actual_by_resource[resource].items():
                    actual_by_week[week_key] += value
                continue

            if project and not task:
                for week_key, column_index in date_columns.items():
                    actual_by_project[project][week_key] += normalize_number(padded[column_index])

    for resource, totals in list(actual_by_resource.items()):
        actual_by_resource[resource] = {
            week_key: totals.get(week_key, 0.0) for week_key in _empty_week_map(week_starts)
        }

    return actual_by_week, actual_by_resource, dict(actual_by_project)


@lru_cache(maxsize=None)
def _htc_headers_by_path(path: Path) -> dict[date, list[str]]:
    weeks_to_sheets: dict[date, list[str]] = defaultdict(list)
    for sheet_name in _htc_sheet_names(path):
        rows = workbook_rows(path)[sheet_name]
        for cell in rows[0]:
            parsed = _parse_header_date(cell)
            if parsed is not None:
                weeks_to_sheets[parsed].append(sheet_name)
    return dict(weeks_to_sheets)


def _resolve_historical_matches(week_starts: tuple[date, ...], htc_files: list[ReportFile]) -> dict[date, ReportFile]:
    if not htc_files:
        raise DataDiscoveryError(
            "No HTC workbooks were found. Expected files named like 'PMO 12-Week Resource HTC YYYYMMDD.xlsm'."
        )

    matches: dict[date, ReportFile] = {}
    for week_start in week_starts:
        candidates = [
            report_file
            for report_file in htc_files
            if report_file.report_date < week_start and week_start in _htc_headers_by_path(report_file.path)
        ]
        if not candidates:
            raise DataDiscoveryError(
                f"No historical HTC workbook dated before {week_start.isoformat()} forecasts that week."
            )
        matches[week_start] = candidates[-1]
    return matches


@lru_cache(maxsize=None)
def _aggregate_htc_file(path: Path, week_starts: tuple[date, ...]) -> tuple[
    dict[str, float],
    dict[str, dict[str, float]],
    dict[str, dict[str, float]],
]:
    estimated_by_week = _empty_week_map(week_starts)
    estimated_by_resource: dict[str, dict[str, float]] = defaultdict(lambda: _empty_week_map(week_starts))
    estimated_by_project: dict[str, dict[str, float]] = defaultdict(lambda: _empty_week_map(week_starts))

    requested = set(week_starts)
    for sheet_name in _htc_sheet_names(path):
        rows = workbook_rows(path)[sheet_name]
        header = rows[0]
        date_columns = {
            parsed: index
            for index, raw_value in enumerate(header)
            for parsed in [_parse_header_date(raw_value)]
            if parsed is not None and parsed in requested
        }
        if not date_columns:
            continue

        col_map = {header[index].strip(): index for index in range(len(header))}
        resource_index = col_map.get("Resource")
        project_index = col_map.get("Project")
        if resource_index is None or project_index is None:
            continue

        for row in rows[1:]:
            padded = row + [""] * max(0, len(header) - len(row))
            resource = padded[resource_index].strip()
            project = padded[project_index].strip()
            # Only count rows that have both a resource and a project — these are
            # actual allocation rows.  Rows with only one or neither are summary/
            # total rows that would cause double-counting.
            if not resource or not project:
                continue

            for week_start, column_index in date_columns.items():
                week_key = _week_key(week_start)
                value = normalize_number(padded[column_index])
                estimated_by_resource[resource][week_key] += value
                estimated_by_project[project][week_key] += value

    # Derive the weekly total from per-resource sums so the roll-up is consistent
    # with the drilldown views and never double-counts.
    for resource_totals in estimated_by_resource.values():
        for week_key, value in resource_totals.items():
            estimated_by_week[week_key] += value

    return estimated_by_week, dict(estimated_by_resource), dict(estimated_by_project)


def group_total(totals: dict[str, float], week_labels: tuple[tuple[str, str], ...]) -> float:
    return sum(totals.get(week_key, 0.0) for week_key, _ in week_labels)


def reporting_period(week_starts: tuple[date, ...]) -> str:
    if not week_starts:
        return "Unknown period"
    first_week = week_starts[0]
    last_week_end = week_starts[-1] + timedelta(days=6)
    return (
        f"{first_week.strftime('%B')} {first_week.day}, {first_week.year}"
        f" through {last_week_end.strftime('%B')} {last_week_end.day}, {last_week_end.year}"
    )


@lru_cache(maxsize=1)
def load_comparison_dataset(source_dir: Path | None = None) -> ComparisonDataset:
    resolved_source = (source_dir or default_source_dir()).resolve()
    actuals_files, htc_files = _discover_files(resolved_source)
    actual_file = _choose_actual_file(actuals_files)
    week_starts = _actual_week_starts(actual_file)
    week_labels = tuple((_week_key(week_start), week_label(week_start)) for week_start in week_starts)

    actual_by_week, actual_by_resource, actual_by_project = _aggregate_actuals(actual_file, week_starts)
    historical_matches = _resolve_historical_matches(week_starts, htc_files)

    estimated_by_week = _empty_week_map(week_starts)
    estimated_by_resource: dict[str, dict[str, float]] = defaultdict(lambda: _empty_week_map(week_starts))
    estimated_by_project: dict[str, dict[str, float]] = defaultdict(lambda: _empty_week_map(week_starts))
    week_match_rows: list[WeekMatch] = []

    for week_start in week_starts:
        week_key = _week_key(week_start)
        htc_file = historical_matches[week_start]
        htc_week, htc_resource, htc_project = _aggregate_htc_file(htc_file.path, week_starts)
        estimated_by_week[week_key] = htc_week.get(week_key, 0.0)
        for resource, totals in htc_resource.items():
            estimated_by_resource[resource][week_key] += totals.get(week_key, 0.0)
        for project, totals in htc_project.items():
            estimated_by_project[project][week_key] += totals.get(week_key, 0.0)
        week_match_rows.append(
            WeekMatch(
                week_start=week_start,
                actual_hours=actual_by_week.get(week_key, 0.0),
                estimated_hours=estimated_by_week.get(week_key, 0.0),
                htc_file=htc_file,
            )
        )

    return ComparisonDataset(
        source_dir=resolved_source,
        actual_file=actual_file,
        week_starts=week_starts,
        week_labels=week_labels,
        week_matches=tuple(week_match_rows),
        actual_by_week=actual_by_week,
        estimated_by_week=estimated_by_week,
        actual_by_resource=dict(actual_by_resource),
        estimated_by_resource=dict(estimated_by_resource),
        actual_by_project=actual_by_project,
        estimated_by_project=dict(estimated_by_project),
    )