from __future__ import annotations

import csv
from pathlib import Path

from build_hours_report import get_dataset
from pmo_reporting import group_total


_HERE = Path(__file__).parent
RESOURCE_CSV = _HERE / "hours-resource-breakdown.csv"
PROJECT_CSV = _HERE / "hours-project-breakdown.csv"


def export_resource_csv() -> None:
    dataset = get_dataset()
    actual_by_resource = dataset.actual_by_resource
    htc_by_resource = dataset.estimated_by_resource

    all_resources = sorted(set(actual_by_resource) | set(htc_by_resource))

    with open(RESOURCE_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        header = ["Resource", "Actual Total", "Estimated Total (Historical HTC)", "Variance", "Variance %"]
        for _, label in dataset.week_labels:
            header.extend([f"{label} Actual_Hours", f"{label} Estimated_Hours", f"{label} Variance"])
        writer.writerow(header)

        for resource in all_resources:
            actual_totals = actual_by_resource.get(resource, {})
            htc_totals = htc_by_resource.get(resource, {})
            actual_total = group_total(actual_totals, dataset.week_labels)
            htc_total = group_total(htc_totals, dataset.week_labels)
            variance = actual_total - htc_total
            variance_pct = 0.0 if htc_total == 0 else (variance / htc_total) * 100

            row = [resource, f"{actual_total:.2f}", f"{htc_total:.2f}", f"{variance:.2f}", f"{variance_pct:.2f}%"]
            for week_key, _ in dataset.week_labels:
                week_actual = actual_totals.get(week_key, 0.0)
                week_estimated = htc_totals.get(week_key, 0.0)
                row.extend([f"{week_actual:.2f}", f"{week_estimated:.2f}", f"{week_actual - week_estimated:.2f}"])
            writer.writerow(row)


def export_project_csv() -> None:
    dataset = get_dataset()
    actual_by_project = dataset.actual_by_project
    htc_by_project = dataset.estimated_by_project

    all_projects = sorted(set(actual_by_project) | set(htc_by_project))

    with open(PROJECT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        header = ["Project", "Actual Total", "Estimated Total (Historical HTC)", "Variance", "Variance %"]
        for _, label in dataset.week_labels:
            header.extend([f"{label} Actual_Hours", f"{label} Estimated_Hours", f"{label} Variance"])
        writer.writerow(header)

        for project in all_projects:
            actual_totals = actual_by_project.get(project, {})
            htc_totals = htc_by_project.get(project, {})
            actual_total = group_total(actual_totals, dataset.week_labels)
            htc_total = group_total(htc_totals, dataset.week_labels)
            variance = actual_total - htc_total
            variance_pct = 0.0 if htc_total == 0 else (variance / htc_total) * 100

            row = [project, f"{actual_total:.2f}", f"{htc_total:.2f}", f"{variance:.2f}", f"{variance_pct:.2f}%"]
            for week_key, _ in dataset.week_labels:
                week_actual = actual_totals.get(week_key, 0.0)
                week_estimated = htc_totals.get(week_key, 0.0)
                row.extend([f"{week_actual:.2f}", f"{week_estimated:.2f}", f"{week_actual - week_estimated:.2f}"])
            writer.writerow(row)


def main() -> int:
    export_resource_csv()
    print(RESOURCE_CSV)
    export_project_csv()
    print(PROJECT_CSV)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
