from __future__ import annotations

from collections import defaultdict
from pathlib import Path

from build_hours_report import WEEK_LABELS, load_workbook_rows, normalize_number


WORKBOOK_PATH = Path(r"C:\Users\TAMIKA.MCCLISH\source\repos\Week_4_AID\Analysis2_copy.xlsx")
REPORT_PATH = Path(r"C:\Users\TAMIKA.MCCLISH\source\repos\Week_4_AID\hours-vs-htc-breakdown.md")


def week_headers() -> list[str]:
    return [label for _, label in WEEK_LABELS]


def format_hours(value: float) -> str:
    return f"{value:.2f}"


def format_percent(value: float) -> str:
    return f"{value:.2f}%"


def aggregate_actual_by_resource(rows: list[list[str]]) -> dict[str, dict[str, float]]:
    header = rows[0]
    col_map = {header[index]: index for index in range(len(header))}
    totals: dict[str, dict[str, float]] = {}

    for row in rows[2:]:
        padded = row + [""] * max(0, len(header) - len(row))
        resource = padded[0].strip()
        project = padded[1].strip()
        task = padded[2].strip()
        if not resource or project or task:
            continue

        totals[resource] = {
            week_key: normalize_number(padded[col_map[week_key]]) for week_key, _ in WEEK_LABELS
        }

    return totals


def aggregate_actual_by_project(rows: list[list[str]]) -> dict[str, dict[str, float]]:
    header = rows[0]
    col_map = {header[index]: index for index in range(len(header))}
    totals: dict[str, dict[str, float]] = defaultdict(lambda: {week_key: 0.0 for week_key, _ in WEEK_LABELS})

    for row in rows[2:]:
        padded = row + [""] * max(0, len(header) - len(row))
        resource = padded[0].strip()
        project = padded[1].strip()
        task = padded[2].strip()
        if not resource or not project or task:
            continue

        for week_key, _ in WEEK_LABELS:
            totals[project][week_key] += normalize_number(padded[col_map[week_key]])

    return dict(totals)


def aggregate_htc(rows: list[list[str]]) -> tuple[dict[str, dict[str, float]], dict[str, dict[str, float]]]:
    header = rows[0]
    col_map = {header[index]: index for index in range(len(header))}
    resource_totals: dict[str, dict[str, float]] = defaultdict(lambda: {week_key: 0.0 for week_key, _ in WEEK_LABELS})
    project_totals: dict[str, dict[str, float]] = defaultdict(lambda: {week_key: 0.0 for week_key, _ in WEEK_LABELS})

    alias_map = {
        "3/16/2026": "3/16/26",
        "3/23/2026": "3/23/26",
        "3/30/2026": "3/30/26",
        "4/6/2026": "4/6/26",
    }

    for row in rows[1:]:
        padded = row + [""] * max(0, len(header) - len(row))
        resource = padded[0].strip()
        project = padded[2].strip()
        if not resource and not project:
            continue

        for week_key, header_key in alias_map.items():
            if header_key not in col_map:
                continue
            value = normalize_number(padded[col_map[header_key]])
            if resource:
                resource_totals[resource][week_key] += value
            if project:
                project_totals[project][week_key] += value

    return dict(resource_totals), dict(project_totals)


def combine_group_totals(*group_maps: dict[str, dict[str, float]]) -> dict[str, dict[str, float]]:
    combined: dict[str, dict[str, float]] = defaultdict(lambda: {week_key: 0.0 for week_key, _ in WEEK_LABELS})
    for group_map in group_maps:
        for key, totals in group_map.items():
            for week_key, _ in WEEK_LABELS:
                combined[key][week_key] += totals.get(week_key, 0.0)
    return dict(combined)


def group_total(totals: dict[str, float]) -> float:
    return sum(totals[week_key] for week_key, _ in WEEK_LABELS)


def build_section(title: str, actual_map: dict[str, dict[str, float]], htc_map: dict[str, dict[str, float]], top_n: int = 20) -> list[str]:
    all_keys = sorted(set(actual_map) | set(htc_map), key=lambda key: group_total(actual_map.get(key, {week_key: 0.0 for week_key, _ in WEEK_LABELS})) + group_total(htc_map.get(key, {week_key: 0.0 for week_key, _ in WEEK_LABELS})), reverse=True)

    lines = [f"## {title}", ""]
    lines.append("| Group | Actual Total | HTC Total | Variance | Variance % |")
    lines.append("|---|---:|---:|---:|---:|")

    for key in all_keys[:top_n]:
        actual_total = group_total(actual_map.get(key, {week_key: 0.0 for week_key, _ in WEEK_LABELS}))
        htc_total = group_total(htc_map.get(key, {week_key: 0.0 for week_key, _ in WEEK_LABELS}))
        variance = actual_total - htc_total
        variance_pct = 0.0 if htc_total == 0 else (variance / htc_total) * 100
        lines.append(f"| {key} | {format_hours(actual_total)} | {format_hours(htc_total)} | {format_hours(variance)} | {format_percent(variance_pct)} |")

    lines.extend(["", "Weekly detail for the same groups:", ""])
    lines.append("| Group | Week | Actual Hours | HTC Hours | Variance |")
    lines.append("|---|---|---:|---:|---:|")

    for key in all_keys[:top_n]:
        actual_totals = actual_map.get(key, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
        htc_totals = htc_map.get(key, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
        for week_key, label in WEEK_LABELS:
            variance = actual_totals[week_key] - htc_totals[week_key]
            lines.append(f"| {key} | {label} | {format_hours(actual_totals[week_key])} | {format_hours(htc_totals[week_key])} | {format_hours(variance)} |")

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
    workbook = load_workbook_rows(WORKBOOK_PATH)
    actual_rows = workbook["Actuals_WeekA"]
    htc_week_a = workbook["HTC_WeekA"]
    htc_week_b = workbook["HTC_WeekB"]

    actual_by_resource = aggregate_actual_by_resource(actual_rows)
    actual_by_project = aggregate_actual_by_project(actual_rows)
    htc_a_resource, htc_a_project = aggregate_htc(htc_week_a)
    htc_b_resource, htc_b_project = aggregate_htc(htc_week_b)
    htc_by_resource = combine_group_totals(htc_a_resource, htc_b_resource)
    htc_by_project = combine_group_totals(htc_a_project, htc_b_project)

    lines = [
        "# Actual Hours vs HTC Breakdown",
        "",
        "Reporting period: March 16, 2026 through April 12, 2026",
        "",
        "Source workbook: Analysis2.xlsx",
        "Actuals source tab: Actuals_WeekA",
        "HTC source tabs: HTC_WeekA, HTC_WeekB",
        "",
        "Method notes:",
        "- Resource actuals use resource-level total rows from Actuals_WeekA.",
        "- Project actuals use project subtotal rows from Actuals_WeekA and are summed across resources.",
        "- HTC values are summed across both HTC tabs by matching resource or project names.",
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