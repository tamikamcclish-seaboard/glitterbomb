from __future__ import annotations

from pathlib import Path

from pmo_reporting import (
    ComparisonDataset,
    DataDiscoveryError,
    format_hours,
    format_percent,
    load_comparison_dataset,
    reporting_period,
)


_HERE = Path(__file__).parent
REPORT_PATH = _HERE / "hours-vs-htc-report.md"


def get_dataset() -> ComparisonDataset:
    return load_comparison_dataset()


try:
    WEEK_LABELS = list(get_dataset().week_labels)
except DataDiscoveryError:
    WEEK_LABELS = []


def build_report() -> str:
    dataset = get_dataset()

    lines = [
        "# Actual Hours vs Historical HTC Estimates",
        "",
        f"Reporting period: {reporting_period(dataset.week_starts)}",
        "",
        f"Source folder: {dataset.source_dir}",
        f"Actuals workbook: {dataset.actual_file.path.name}",
        f"Actuals thru date: {dataset.actual_file.report_date.isoformat()}",
        "",
        "| Week | Actual_Hours | Estimated_Hours (Historical HTC) | Variance | Variance % | Historical HTC Source |",
        "|---|---:|---:|---:|---:|",
    ]

    total_actual = 0.0
    total_estimated = 0.0

    for week_match in dataset.week_matches:
        week_key = week_match.week_start.strftime("%m/%d/%Y")
        label = dict(dataset.week_labels)[week_key]
        actual_hours = week_match.actual_hours
        estimated_hours = week_match.estimated_hours
        variance = actual_hours - estimated_hours
        variance_pct = 0.0 if estimated_hours == 0 else (variance / estimated_hours) * 100

        total_actual += actual_hours
        total_estimated += estimated_hours

        lines.append(
            f"| {label} | {format_hours(actual_hours)} | {format_hours(estimated_hours)} | {format_hours(variance)} | {format_percent(variance_pct)} | {week_match.htc_file.path.name} |"
        )

    total_variance = total_actual - total_estimated
    total_variance_pct = 0.0 if total_estimated == 0 else (total_variance / total_estimated) * 100
    lines.append(
        f"| Total | {format_hours(total_actual)} | {format_hours(total_estimated)} | {format_hours(total_variance)} | {format_percent(total_variance_pct)} |  |"
    )
    lines.extend(
        [
            "",
            "Method notes:",
            "- Actual hours are summed from resource-level total rows in the selected actuals workbook to avoid double-counting project and task rollups.",
            "- Each actual week is matched to the latest HTC report dated before that Monday and still forecasting the same week.",
            "- Estimated hours are pulled week-by-week from those historical HTC workbooks, not from the current HTC report.",
            "- Work weeks are normalized to Monday through Sunday.",
        ]
    )

    return "\n".join(lines) + "\n"


def main() -> int:
    REPORT_PATH.write_text(build_report(), encoding="utf-8")
    print(REPORT_PATH)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())