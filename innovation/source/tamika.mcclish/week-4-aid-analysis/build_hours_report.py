from __future__ import annotations

from pathlib import Path

from extract_hours_report import load_shared_strings, load_sheet_rows, workbook_sheet_map
import zipfile


WORKBOOK_PATH = Path(r"C:\Users\TAMIKA.MCCLISH\source\repos\Week_4_AID\Analysis2_copy.xlsx")
REPORT_PATH = Path(r"C:\Users\TAMIKA.MCCLISH\source\repos\Week_4_AID\hours-vs-htc-report.md")

WEEK_LABELS = [
    ("3/16/2026", "March 16-22, 2026"),
    ("3/23/2026", "March 23-29, 2026"),
    ("3/30/2026", "March 30-April 5, 2026"),
    ("4/6/2026", "April 6-12, 2026"),
]


def load_workbook_rows(path: Path) -> dict[str, list[list[str]]]:
    with zipfile.ZipFile(path) as archive:
        shared_strings = load_shared_strings(archive)
        sheet_map = workbook_sheet_map(archive)
        return {
            name: load_sheet_rows(archive, sheet_path, shared_strings)
            for name, sheet_path in sheet_map.items()
            if name in {"Actuals_WeekA", "HTC_WeekA", "HTC_WeekB"}
        }


def normalize_number(value: str) -> float:
    if value == "":
        return 0.0
    return float(value)


def actual_totals(actual_rows: list[list[str]]) -> dict[str, float]:
    header = actual_rows[0]
    col_map = {header[index]: index for index in range(len(header))}
    totals = {key: 0.0 for key, _ in WEEK_LABELS}

    for row in actual_rows[2:]:
        padded = row + [""] * max(0, len(header) - len(row))
        resource = padded[0]
        project = padded[1]
        task = padded[2]
        if not resource or project or task:
            continue

        for week_key, _ in WEEK_LABELS:
            totals[week_key] += normalize_number(padded[col_map[week_key]])

    return totals


def htc_totals(htc_rows: list[list[str]], week_aliases: dict[str, str]) -> dict[str, float]:
    header = htc_rows[0]
    col_map = {header[index]: index for index in range(len(header))}
    totals = {key: 0.0 for key, _ in WEEK_LABELS}

    for row in htc_rows[1:]:
        padded = row + [""] * max(0, len(header) - len(row))
        for week_key, header_key in week_aliases.items():
            if header_key in col_map:
                totals[week_key] += normalize_number(padded[col_map[header_key]])

    return totals


def format_hours(value: float) -> str:
    return f"{value:.2f}"


def format_percent(value: float) -> str:
    return f"{value:.2f}%"


def build_report() -> str:
    workbook = load_workbook_rows(WORKBOOK_PATH)
    actual = actual_totals(workbook["Actuals_WeekA"])
    htc_week_a = htc_totals(
        workbook["HTC_WeekA"],
        {
            "3/16/2026": "3/16/26",
            "3/23/2026": "3/23/26",
            "3/30/2026": "3/30/26",
            "4/6/2026": "4/6/26",
        },
    )
    htc_week_b = htc_totals(
        workbook["HTC_WeekB"],
        {
            "3/23/2026": "3/23/26",
            "3/30/2026": "3/30/26",
            "4/6/2026": "4/6/26",
        },
    )

    combined_htc = {key: htc_week_a[key] + htc_week_b[key] for key, _ in WEEK_LABELS}

    lines = [
        "# Actual Hours vs HTC Estimates",
        "",
        "Reporting period: March 16, 2026 through April 12, 2026",
        "",
        "Source workbook: Analysis2.xlsx",
        "Actuals source tab: Actuals_WeekA",
        "HTC source tabs: HTC_WeekA, HTC_WeekB",
        "",
        "| Week | Actual Hours Logged | HTC Estimate Hours | Variance (Actual - HTC) | Variance % |",
        "|---|---:|---:|---:|---:|",
    ]

    total_actual = 0.0
    total_htc = 0.0

    for week_key, label in WEEK_LABELS:
        actual_hours = actual[week_key]
        htc_hours = combined_htc[week_key]
        variance = actual_hours - htc_hours
        variance_pct = 0.0 if htc_hours == 0 else (variance / htc_hours) * 100

        total_actual += actual_hours
        total_htc += htc_hours

        lines.append(
            f"| {label} | {format_hours(actual_hours)} | {format_hours(htc_hours)} | {format_hours(variance)} | {format_percent(variance_pct)} |"
        )

    total_variance = total_actual - total_htc
    total_variance_pct = 0.0 if total_htc == 0 else (total_variance / total_htc) * 100
    lines.append(
        f"| Total | {format_hours(total_actual)} | {format_hours(total_htc)} | {format_hours(total_variance)} | {format_percent(total_variance_pct)} |"
    )
    lines.extend(
        [
            "",
            "Method notes:",
            "- Actual hours are summed from resource-level total rows in Actuals_WeekA to avoid double-counting project and task rollups.",
            "- HTC estimate hours are summed across both HTC tabs for matching weekly columns.",
            "- The fourth week is treated as the week starting April 6, 2026.",
        ]
    )

    return "\n".join(lines) + "\n"


def main() -> int:
    REPORT_PATH.write_text(build_report(), encoding="utf-8")
    print(REPORT_PATH)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())