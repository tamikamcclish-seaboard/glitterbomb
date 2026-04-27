from __future__ import annotations

import csv
from collections import defaultdict
from pathlib import Path

from build_hours_breakdown_report import (
    aggregate_actual_by_resource,
    aggregate_actual_by_project,
    aggregate_htc,
    combine_group_totals,
    group_total,
    load_workbook_rows,
    WEEK_LABELS,
)


WORKBOOK_PATH = Path(r"C:\Users\TAMIKA.MCCLISH\source\repos\Week_4_AID\Analysis2_copy.xlsx")
RESOURCE_CSV = Path(r"C:\Users\TAMIKA.MCCLISH\source\repos\Week_4_AID\hours-resource-breakdown.csv")
PROJECT_CSV = Path(r"C:\Users\TAMIKA.MCCLISH\source\repos\Week_4_AID\hours-project-breakdown.csv")


def export_resource_csv() -> None:
    workbook = load_workbook_rows(WORKBOOK_PATH)
    actual_by_resource = aggregate_actual_by_resource(workbook["Actuals_WeekA"])
    htc_a_resource, _ = aggregate_htc(workbook["HTC_WeekA"])
    htc_b_resource, _ = aggregate_htc(workbook["HTC_WeekB"])
    htc_by_resource = combine_group_totals(htc_a_resource, htc_b_resource)

    all_resources = sorted(set(actual_by_resource) | set(htc_by_resource))

    with open(RESOURCE_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        header = ["Resource", "Actual Total", "HTC Total", "Variance", "Variance %"]
        header.extend([label for _, label in WEEK_LABELS])
        writer.writerow(header)

        for resource in all_resources:
            actual_totals = actual_by_resource.get(resource, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
            htc_totals = htc_by_resource.get(resource, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
            actual_total = group_total(actual_totals)
            htc_total = group_total(htc_totals)
            variance = actual_total - htc_total
            variance_pct = 0.0 if htc_total == 0 else (variance / htc_total) * 100

            row = [resource, f"{actual_total:.2f}", f"{htc_total:.2f}", f"{variance:.2f}", f"{variance_pct:.2f}%"]
            row.extend([f"{actual_totals.get(week_key, 0.0):.2f}" for week_key, _ in WEEK_LABELS])
            writer.writerow(row)


def export_project_csv() -> None:
    workbook = load_workbook_rows(WORKBOOK_PATH)
    actual_by_project = aggregate_actual_by_project(workbook["Actuals_WeekA"])
    htc_a_res, htc_a_project = aggregate_htc(workbook["HTC_WeekA"])
    htc_b_res, htc_b_project = aggregate_htc(workbook["HTC_WeekB"])
    htc_by_project = combine_group_totals(htc_a_project, htc_b_project)

    all_projects = sorted(set(actual_by_project) | set(htc_by_project))

    with open(PROJECT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        header = ["Project", "Actual Total", "HTC Total", "Variance", "Variance %"]
        header.extend([label for _, label in WEEK_LABELS])
        writer.writerow(header)

        for project in all_projects:
            actual_totals = actual_by_project.get(project, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
            htc_totals = htc_by_project.get(project, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
            actual_total = group_total(actual_totals)
            htc_total = group_total(htc_totals)
            variance = actual_total - htc_total
            variance_pct = 0.0 if htc_total == 0 else (variance / htc_total) * 100

            row = [project, f"{actual_total:.2f}", f"{htc_total:.2f}", f"{variance:.2f}", f"{variance_pct:.2f}%"]
            row.extend([f"{actual_totals.get(week_key, 0.0):.2f}" for week_key, _ in WEEK_LABELS])
            writer.writerow(row)


def main() -> int:
    export_resource_csv()
    print(RESOURCE_CSV)
    export_project_csv()
    print(PROJECT_CSV)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
