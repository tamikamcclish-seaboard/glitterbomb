# Runbook — Week 4 AID Capacity Analysis

Use this guide to refresh the analysis each week, verify the outputs look right, and diagnose common problems.

---

## Required inputs

| Input | Location | Notes |
|---|---|---|
| Actuals workbook | PMO SharePoint folder, synced locally | Named `4 Week Actuals thru YYYYMMDD.xlsx` |
| HTC workbook(s) | Same folder | Named `PMO 12-Week Resource HTC YYYYMMDD.xlsm` |
| Python 3.x | Local machine | No external packages required — uses stdlib only |

> **SharePoint folder (browser):**
> `https://seaboardcorp.sharepoint.com/sites/FoodsITPMO/PMO Documents/Weekly PMO Reports`
>
> The scripts read your **local synced copy**, not the URL directly.
> Your OneDrive sync path: `C:\Users\TAMIKA.MCCLISH\OneDrive - Seaboard Corporation\Documents\00 PM Projects\Week 4 - AID`

---

## Weekly refresh procedure

### Step 1 — Confirm files are synced

Open File Explorer and verify:
- A new `4 Week Actuals thru YYYYMMDD.xlsx` is present (the `thru` date is the most recent Sunday).
- At least one `PMO 12-Week Resource HTC YYYYMMDD.xlsm` exists that was generated before each of the four actual weeks.

If the SharePoint folder hasn't synced yet, wait or force-sync via OneDrive before continuing.

### Step 2 — Open a terminal in the project folder

```powershell
cd "C:\Users\TAMIKA.MCCLISH\source\repos\Glitterbomb_LCARS\week4-analysis"
```

### Step 3 — Set the environment variable

```powershell
$env:PMO_REPORTS_DIR = "C:\Users\TAMIKA.MCCLISH\OneDrive - Seaboard Corporation\Documents\00 PM Projects\Week 4 - AID"
```

To pin a specific actuals workbook instead of the newest one:

```powershell
$env:PMO_ACTUALS_THRU_DATE = "20260421"   # YYYYMMDD of the thru date in the filename
```

Leave `PMO_ACTUALS_THRU_DATE` unset to always pick the newest actuals file automatically.

### Step 4 — Run the refresh

```powershell
python build_hours_report.py
python build_hours_breakdown_report.py
python export_hours_csv.py
python generate_hours_dashboard_exact.py
```

`generate_hours_dashboard_exact.py` regenerates all three HTML dashboards in one pass.

### Step 5 — Open the dashboards

Open these files in a browser to review results:

- `hours-dashboard.html` — weekly summary, variance bridge, cumulative trajectory
- `project-variance-dashboard.html` — project-level drill-down
- `resource-variance-dashboard.html` — resource-level drill-down

---

## What "normal" results look like

A healthy run produces output similar to this:

```
Loaded actuals: 4 Week Actuals thru 20260414.xlsx
  Week of 2026-03-16 → HTC file: PMO 12-Week Resource HTC 20260310.xlsm
  Week of 2026-03-23 → HTC file: PMO 12-Week Resource HTC 20260320.xlsm
  Week of 2026-03-30 → HTC file: PMO 12-Week Resource HTC 20260327.xlsm
  Week of 2026-04-06 → HTC file: PMO 12-Week Resource HTC 20260403.xlsm
Wrote hours-vs-htc-report.md
```

**Sanity checks before sharing results:**

- Each of the four weeks shows a distinct HTC source file — not the same file for every week.
- Total actual hours for the four weeks is in the low thousands (not hundreds, not tens of thousands).
- The variance values are plausible — large swings (±50% or more) on every week warrant investigation.
- The cumulative chart trends in a consistent direction rather than spiking wildly between weeks.

> **Note on the actuals workbook visible total:** If you open the Excel file and sum all rows in the Data sheet, you will see approximately 3× the number the dashboards show. This is expected — the workbook stores hours at three hierarchy levels (resource total, project subtotal, task detail). The scripts deduplicate by reading resource-total rows only. The dashboard totals are correct.

---

## Common issues and fixes

### `DataDiscoveryError: no actuals file found`

- `PMO_REPORTS_DIR` is not set, or points to the wrong folder.
- The actuals file does not match the naming pattern (`4 Week Actuals thru YYYYMMDD.xlsx`). Check for extra spaces or changed capitalization.

### `DataDiscoveryError: no historical HTC file covers week YYYY-MM-DD`

- No HTC file in the folder was generated before that Monday.
- This happens when PMO publishes its HTC report on Monday or Tuesday of the same week rather than in the prior week.
- Fix: ask PMO for the prior week's HTC file, or confirm whether an older file in the folder already covers the week.

### `KeyError` or `IndexError` when parsing a workbook

- PMO changed the sheet name, added/removed columns, or restructured the row hierarchy.
- Open the workbook manually and compare the sheet layout to what `extract_hours_report.py` expects.
- Column detection in `pmo_reporting.py` looks for `Resource`, `Project`, `Task`, and date-formatted headers.

### Dashboard opens but shows no data / all zeros

- The scripts ran without error but the HTML data array is empty.
- Re-run with the terminal open and look for any warnings printed to stdout.
- Confirm `PMO_REPORTS_DIR` was set in the **same** terminal session you ran the scripts from.

### `PMO_ACTUALS_THRU_DATE` is set but the wrong file is used

- The date in the env var must match the `YYYYMMDD` in the filename exactly (the `thru` date, not today's date).
- Example: for `4 Week Actuals thru 20260421.xlsx`, set `PMO_ACTUALS_THRU_DATE=20260421`.

---

## Script summary

| Script | What it does |
|---|---|
| `pmo_reporting.py` | Shared data layer. Discovers files, resolves historical HTC matches, aggregates actuals. All other scripts import from this one. |
| `extract_hours_report.py` | Low-level Excel parser using stdlib only (no openpyxl/pandas). |
| `build_hours_report.py` | Writes `hours-vs-htc-report.md` |
| `build_hours_breakdown_report.py` | Writes `hours-vs-htc-breakdown.md` |
| `export_hours_csv.py` | Writes `hours-resource-breakdown.csv` and `hours-project-breakdown.csv` |
| `generate_hours_dashboard_exact.py` | Writes all three HTML dashboards |