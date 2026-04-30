# Week 4 Automation Notes

## Current Automation Scope

This repo automates historical actuals-versus-estimate alignment by scanning a local copy of the Weekly PMO Reports SharePoint folder.

What it does:

- selects the correct actuals workbook dynamically from the PMO naming convention
- detects the four completed work weeks in that actuals workbook
- matches each actual week to the latest earlier HTC report that still forecast that week
- generates Markdown, CSV, and HTML outputs from that aligned dataset

What it does not do:

- authenticate to SharePoint directly
- download files from the protected SharePoint web URL on its own

## Required Setup

Set `PMO_REPORTS_DIR` to the local synced or exported Weekly PMO Reports folder before running the scripts.

Example:

```powershell
$env:PMO_REPORTS_DIR = "C:\Users\your.name\Seaboard\Weekly PMO Reports"
```

Optional:

```powershell
$env:PMO_ACTUALS_THRU_DATE = "20260427"
```

## Naming Conventions Used By Automation

- `4 Week Actuals thru YYYYMMDD.xlsx`
- `PMO 12-Week Resource HTC YYYYMMDD.xlsm`

The automation chooses the newest actuals file by default and resolves historical HTC per week instead of assuming a single actuals file maps to a single HTC file.

## Recommended Run Order

```powershell
python build_hours_report.py
python build_hours_breakdown_report.py
python export_hours_csv.py
python generate_hours_dashboard_exact.py
python generate_project_variance_dashboard.py
```

## Operational Safeguards

- Missing historical HTC coverage for any actual week is treated as an error.
- Estimates are aligned by week start date, not by whichever HTC file was run most recently.
- Resource and project rollups use the same aligned weekly source data as the headline report.