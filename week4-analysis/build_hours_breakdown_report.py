from __future__ import annotations

from pathlib import Path

from build_hours_report import get_dataset
from pmo_reporting import format_hours, format_percent, group_total, reporting_period


_HERE = Path(__file__).parent
REPORT_PATH = _HERE / "hours-vs-htc-breakdown.md"


def week_headers() -> list[str]:
    return [label for _, label in get_dataset().week_labels]


def build_section(title: str, actual_map: dict[str, dict[str, float]], htc_map: dict[str, dict[str, float]], top_n: int = 20) -> list[str]:
    dataset = get_dataset()
    all_keys = sorted(
        set(actual_map) | set(htc_map),
        key=lambda key: group_total(actual_map.get(key, {}), dataset.week_labels) + group_total(htc_map.get(key, {}), dataset.week_labels),
        reverse=True,
    )

    lines = [f"## {title}", ""]
    lines.append("| Group | Actual Total | Estimated Total (Historical HTC) | Variance | Variance % |")
    lines.append("|---|---:|---:|---:|---:|")

    for key in all_keys[:top_n]:
        actual_total = group_total(actual_map.get(key, {}), dataset.week_labels)
        htc_total = group_total(htc_map.get(key, {}), dataset.week_labels)
        variance = actual_total - htc_total
        variance_pct = 0.0 if htc_total == 0 else (variance / htc_total) * 100
        lines.append(f"| {key} | {format_hours(actual_total)} | {format_hours(htc_total)} | {format_hours(variance)} | {format_percent(variance_pct)} |")

    lines.extend(["", "Weekly detail for the same groups:", ""])
    lines.append("| Group | Week | Actual_Hours | Estimated_Hours (Historical HTC) | Variance |")
    lines.append("|---|---|---:|---:|---:|")

    for key in all_keys[:top_n]:
        actual_totals = actual_map.get(key, {})
        htc_totals = htc_map.get(key, {})
        for week_key, label in dataset.week_labels:
            variance = actual_totals.get(week_key, 0.0) - htc_totals.get(week_key, 0.0)
            lines.append(f"| {key} | {label} | {format_hours(actual_totals.get(week_key, 0.0))} | {format_hours(htc_totals.get(week_key, 0.0))} | {format_hours(variance)} |")

    actual_only = sorted(set(actual_map) - set(htc_map))
    htc_only = sorted(set(htc_map) - set(actual_map))
    lines.extend([
        "",
        f"Groups only in actuals: {', '.join(actual_only) if actual_only else 'None'}",
        f"Groups only in HTC: {', '.join(htc_only) if htc_only else 'None'}",
        "",
    ])
    return lines


def build_report() -> str:
    dataset = get_dataset()
    actual_by_resource = dataset.actual_by_resource
    actual_by_project = dataset.actual_by_project
    htc_by_resource = dataset.estimated_by_resource
    htc_by_project = dataset.estimated_by_project

    lines = [
        "# Actual Hours vs Historical HTC Breakdown",
        "",
        "Reporting period: " + reporting_period(dataset.week_starts),
        "",
        f"Source folder: {dataset.source_dir}",
        f"Actuals workbook: {dataset.actual_file.path.name}",
        "",
        "Method notes:",
        "- Resource actuals use resource-level total rows from the selected actuals workbook.",
        "- Project actuals use project subtotal rows from the selected actuals workbook and are summed across resources.",
        "- Each week's estimated hours come from the latest HTC workbook created before that week began.",
        "- Only the top 20 groups by combined hours are shown in the detailed tables below.",
        "",
    ]

    lines.extend(build_section("By Resource", actual_by_resource, htc_by_resource))
    lines.extend(build_section("By Project", actual_by_project, htc_by_project))

    return "\n".join(lines) + "\n"


def main() -> int:
    REPORT_PATH.write_text(build_report(), encoding="utf-8")
    print(REPORT_PATH)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())