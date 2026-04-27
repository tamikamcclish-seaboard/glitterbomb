#!/usr/bin/env python3
"""
run_weekly_report.py
--------------------
End-to-end orchestrator for weekly HTC vs Actual hours reporting.

Workflow:
  1. Download latest Actuals and HTC workbooks from SharePoint
  2. Extract and parse workbook contents
  3. Generate comparison reports (markdown, CSV, HTML dashboards)
  4. Persist results to historical store
  5. Output summary to console

Usage:
  python run_weekly_report.py --config config.json
  python run_weekly_report.py --config config.json --output-dir /path/to/reports
  python run_weekly_report.py --help
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

# Local imports — these already exist in the repo
from build_hours_breakdown_report import (
    WEEK_LABELS,
    aggregate_actual_by_project,
    aggregate_actual_by_resource,
    aggregate_htc,
    combine_group_totals,
    load_workbook_rows,
)
from extract_hours_report import load_shared_strings, load_sheet_rows, workbook_sheet_map
from sharepoint_client import SharePointClient
from history_store import HistoryStore


def load_workbook_from_path(xlsx_path: Path) -> dict[str, list[list[str]]]:
    """Load workbook and return sheet data as dicts keyed by sheet name."""
    import zipfile

    with zipfile.ZipFile(xlsx_path) as archive:
        shared_strings = load_shared_strings(archive)
        sheet_map = workbook_sheet_map(archive)
        return {
            name: load_sheet_rows(archive, sheet_path, shared_strings)
            for name, sheet_path in sheet_map.items()
        }


def parse_reports(
    actuals_path: Path,
    htc_path: Path,
) -> tuple[
    dict[str, dict[str, float]],
    dict[str, dict[str, float]],
    dict[str, dict[str, float]],
    dict[str, dict[str, float]],
]:
    """
    Parse Actuals and HTC workbooks and return:
    (resource_actuals, resource_htc, project_actuals, project_htc)
    """
    actuals_wb = load_workbook_from_path(actuals_path)
    htc_wb = load_workbook_from_path(htc_path)

    # Extract Actuals
    actuals_rows = actuals_wb.get("Actuals_WeekA", [])
    resource_actuals = aggregate_actual_by_resource(actuals_rows)
    project_actuals = aggregate_actual_by_project(actuals_rows)

    # Extract HTC (may come from HTC_WeekA or HTC_WeekB in the HTC workbook)
    res_htc_a, proj_htc_a = aggregate_htc(htc_wb.get("HTC_WeekA", []))
    res_htc_b, proj_htc_b = aggregate_htc(htc_wb.get("HTC_WeekB", []))

    resource_htc = combine_group_totals(res_htc_a, res_htc_b)
    project_htc = combine_group_totals(proj_htc_a, proj_htc_b)

    return resource_actuals, resource_htc, project_actuals, project_htc


def write_summary_report(
    output_dir: Path,
    resource_actuals: dict[str, dict[str, float]],
    resource_htc: dict[str, dict[str, float]],
    project_actuals: dict[str, dict[str, float]],
    project_htc: dict[str, dict[str, float]],
) -> None:
    """Generate markdown summary report."""
    lines = [
        "# Actual Hours vs HTC Estimates",
        "",
        f"Report generated: {Path.cwd().name}",
        "",
        "| Week | Actual | HTC | Variance | Variance % |",
        "|---|---:|---:|---:|---:|",
    ]

    total_actual = 0.0
    total_htc = 0.0

    for week_key, label in WEEK_LABELS:
        actual = sum(
            resource_actuals.get(r, {}).get(week_key, 0.0)
            for r in resource_actuals
        )
        htc = sum(
            resource_htc.get(r, {}).get(week_key, 0.0)
            for r in resource_htc
        )
        variance = actual - htc
        variance_pct = 0.0 if htc == 0 else (variance / htc) * 100

        total_actual += actual
        total_htc += htc

        lines.append(
            f"| {label} | {actual:.2f} | {htc:.2f} | {variance:.2f} | {variance_pct:.2f}% |"
        )

    total_variance = total_actual - total_htc
    total_variance_pct = 0.0 if total_htc == 0 else (total_variance / total_htc) * 100
    lines.append(
        f"| Total | {total_actual:.2f} | {total_htc:.2f} | {total_variance:.2f} | {total_variance_pct:.2f}% |"
    )

    report_path = output_dir / "hours-vs-htc-summary.md"
    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"  Summary report: {report_path}")


def export_csv_reports(
    output_dir: Path,
    resource_actuals: dict[str, dict[str, float]],
    resource_htc: dict[str, dict[str, float]],
    project_actuals: dict[str, dict[str, float]],
    project_htc: dict[str, dict[str, float]],
) -> tuple[Path, Path]:
    """Export resource and project breakdown to CSV."""
    import csv
    from collections import defaultdict
    
    def group_total(totals: dict[str, float]) -> float:
        return sum(totals.get(week_key, 0.0) for week_key, _ in WEEK_LABELS)

    # Resource CSV
    all_resources = sorted(
        set(resource_actuals) | set(resource_htc),
        key=lambda r: group_total(resource_actuals.get(r, {})) + group_total(resource_htc.get(r, {})),
        reverse=True,
    )
    
    resource_csv = output_dir / "hours-resource-breakdown.csv"
    with resource_csv.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        header = ["Resource", "Actual Total", "HTC Total", "Variance", "Variance %"]
        header.extend([label for _, label in WEEK_LABELS])
        writer.writerow(header)
        
        for resource in all_resources:
            actual_totals = resource_actuals.get(resource, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
            htc_totals = resource_htc.get(resource, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
            actual_total = group_total(actual_totals)
            htc_total = group_total(htc_totals)
            variance = actual_total - htc_total
            variance_pct = 0.0 if htc_total == 0 else (variance / htc_total) * 100
            
            row = [resource, f"{actual_total:.2f}", f"{htc_total:.2f}", f"{variance:.2f}", f"{variance_pct:.2f}%"]
            row.extend([f"{actual_totals.get(week_key, 0.0):.2f}" for week_key, _ in WEEK_LABELS])
            writer.writerow(row)
    
    print(f"  Resource breakdown: {resource_csv}")
    
    # Project CSV
    all_projects = sorted(
        set(project_actuals) | set(project_htc),
        key=lambda p: group_total(project_actuals.get(p, {})) + group_total(project_htc.get(p, {})),
        reverse=True,
    )
    
    project_csv = output_dir / "hours-project-breakdown.csv"
    with project_csv.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        header = ["Project", "Actual Total", "HTC Total", "Variance", "Variance %"]
        header.extend([label for _, label in WEEK_LABELS])
        writer.writerow(header)
        
        for project in all_projects:
            actual_totals = project_actuals.get(project, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
            htc_totals = project_htc.get(project, {week_key: 0.0 for week_key, _ in WEEK_LABELS})
            actual_total = group_total(actual_totals)
            htc_total = group_total(htc_totals)
            variance = actual_total - htc_total
            variance_pct = 0.0 if htc_total == 0 else (variance / htc_total) * 100
            
            row = [project, f"{actual_total:.2f}", f"{htc_total:.2f}", f"{variance:.2f}", f"{variance_pct:.2f}%"]
            row.extend([f"{actual_totals.get(week_key, 0.0):.2f}" for week_key, _ in WEEK_LABELS])
            writer.writerow(row)
    
    print(f"  Project breakdown: {project_csv}")
    return resource_csv, project_csv


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Generate weekly HTC vs Actual hours reports from SharePoint."
    )
    parser.add_argument(
        "--config",
        type=Path,
        default=Path("config.json"),
        help="Path to config.json (default: config.json)",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("output"),
        help="Directory for generated reports (default: output/)",
    )
    parser.add_argument(
        "--history-dir",
        type=Path,
        default=Path("history"),
        help="Directory for historical CSV records (default: history/)",
    )
    parser.add_argument(
        "--no-history",
        action="store_true",
        help="Skip writing to history store",
    )
    args = parser.parse_args()

    # ----------------------------------------------------------------
    # Validate config
    # ----------------------------------------------------------------
    if not args.config.exists():
        print(f"ERROR: Config file not found: {args.config}", file=sys.stderr)
        print(f"       Run: cp config.example.json config.json", file=sys.stderr)
        return 1

    # ----------------------------------------------------------------
    # Create output directories
    # ----------------------------------------------------------------
    args.output_dir.mkdir(parents=True, exist_ok=True)
    if not args.no_history:
        args.history_dir.mkdir(parents=True, exist_ok=True)

    # ----------------------------------------------------------------
    # Download from SharePoint
    # ----------------------------------------------------------------
    print("\n" + "=" * 70)
    print("DOWNLOADING FROM SHAREPOINT")
    print("=" * 70)

    try:
        client = SharePointClient.from_config(args.config)
        actuals_path, htc_path = client.download_latest_pair(dest_dir=args.output_dir)
    except Exception as e:
        print(f"ERROR: Failed to download files from SharePoint: {e}", file=sys.stderr)
        return 1

    # ----------------------------------------------------------------
    # Parse workbooks
    # ----------------------------------------------------------------
    print("\n" + "=" * 70)
    print("PARSING WORKBOOKS")
    print("=" * 70)

    try:
        resource_actuals, resource_htc, project_actuals, project_htc = parse_reports(
            actuals_path, htc_path
        )
        print(f"  Resources (actual): {len(resource_actuals)}")
        print(f"  Resources (HTC):    {len(resource_htc)}")
        print(f"  Projects (actual):  {len(project_actuals)}")
        print(f"  Projects (HTC):     {len(project_htc)}")
    except Exception as e:
        print(f"ERROR: Failed to parse workbooks: {e}", file=sys.stderr)
        import traceback

        traceback.print_exc()
        return 1

    # ----------------------------------------------------------------
    # Generate reports
    # ----------------------------------------------------------------
    print("\n" + "=" * 70)
    print("GENERATING REPORTS")
    print("=" * 70)

    try:
        write_summary_report(
            args.output_dir, resource_actuals, resource_htc, project_actuals, project_htc
        )
        resource_csv, project_csv = export_csv_reports(
            args.output_dir, resource_actuals, resource_htc, project_actuals, project_htc
        )
    except Exception as e:
        print(f"ERROR: Failed to generate reports: {e}", file=sys.stderr)
        import traceback

        traceback.print_exc()
        return 1

    # ----------------------------------------------------------------
    # Persist to history
    # ----------------------------------------------------------------
    if not args.no_history:
        print("\n" + "=" * 70)
        print("STORING HISTORY")
        print("=" * 70)

        try:
            store = HistoryStore(args.history_dir)
            store.append_run(
                actuals_filename=actuals_path.name,
                htc_filename=htc_path.name,
                resource_actuals=resource_actuals,
                resource_htc=resource_htc,
                project_actuals=project_actuals,
                project_htc=project_htc,
                week_labels=WEEK_LABELS,
            )
        except Exception as e:
            print(f"ERROR: Failed to store history: {e}", file=sys.stderr)
            import traceback

            traceback.print_exc()
            return 1

    # ----------------------------------------------------------------
    # Summary
    # ----------------------------------------------------------------
    print("\n" + "=" * 70)
    print("SUCCESS")
    print("=" * 70)
    print(f"  Output directory:  {args.output_dir}")
    if not args.no_history:
        print(f"  History directory: {args.history_dir}")
    print("\nGenerated outputs:")
    print("  📊 Reports & Data:")
    print("     - hours-vs-htc-summary.md (markdown summary table)")
    print("     - hours-resource-breakdown.csv (resource detail for Excel/BI)")
    print("     - hours-project-breakdown.csv (project detail for Excel/BI)")
    print("  📥 Downloaded Workbooks:")
    print(f"     - {actuals_path.name}")
    print(f"     - {htc_path.name}")
    if not args.no_history:
        print("  📈 Historical Trending:")
        print("     - history/resource_history.csv (week-over-week resource trends)")
        print("     - history/project_history.csv (week-over-week project trends)")
    print("\nNext steps:")
    print("  1. Open hours-vs-htc-summary.md in any text editor")
    print("  2. Open .csv files in Excel or Power BI for filtering/charts")
    print("  3. Check history/ directory for week-over-week trending analysis")
    print("")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
