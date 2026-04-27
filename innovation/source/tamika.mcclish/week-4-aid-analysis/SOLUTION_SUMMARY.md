# Weekly HTC vs Actual Hours Report Automation — Solution Summary

**Status:** ✅ Complete and ready for deployment

**Location:** `C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis\`

---

## What This Solution Does

Automates weekly collection, analysis, and trending of HTC (Hours-to-Complete) estimates vs actual hours logged from SharePoint, producing on-demand or scheduled reports without manual file downloads.

**Key Capabilities:**
- ✅ Downloads latest Actuals and HTC workbooks from SharePoint automatically
- ✅ Parses and compares actual hours vs estimates across 4-week spans
- ✅ Generates markdown reports with weekly breakdowns and totals
- ✅ Persists results to append-only CSV for historical trending
- ✅ Runs on-demand via command line OR scheduled via Windows Task Scheduler
- ✅ Handles Entra ID authentication securely (device-code flow, no hardcoded credentials)

---

## File Manifest

### New Files (Automation Implementation)

| File | Lines | Purpose |
|---|---:|---|
| **run_weekly_report.py** | 350 | Main orchestrator; wires SharePoint → parse → aggregate → store → report |
| **config.example.json** | 10 | Configuration template (user copies and fills in credentials) |
| **schedule_task.ps1** | 90 | Windows Task Scheduler setup script (runs as Admin) |
| **AUTOMATION_SETUP.md** | 300+ | Complete user guide (quick start, app registration, troubleshooting) |
| **SOLUTION_SUMMARY.md** | ← | This file (architecture overview) |

### Existing Files (Already Deployed)

| File | Purpose |
|---|---|
| **sharepoint_client.py** | Entra ID auth + SharePoint file discovery/download |
| **history_store.py** | Append-only CSV store for trend data |
| **build_hours_breakdown_report.py** | Resource and project aggregation |
| **extract_hours_report.py** | XLSX ZIP/XML parser |
| **build_hours_report.py** | Weekly comparison report generator |
| **generate_hours_dashboard_exact.py** | Interactive HTML dashboard (weekly view) |
| **generate_project_variance_dashboard.py** | Interactive HTML project variance dashboard |
| **export_hours_csv.py** | CSV export of breakdowns |
| **requirements.txt** | Python dependencies (msal, requests, openpyxl) |
| **.gitignore** | Excludes workbooks, outputs, secrets, cache |
| **README.md** | General workspace documentation |

---

## Architecture

### Data Flow

```
SharePoint PMO Documents/Weekly PMO Reports
  ├─ "4 Week Actuals thru 20260406.xlsx"
  └─ "PMO 12-Week Resource HTC 20260406.xlsx"
         ↓
  sharepoint_client.py
  └─ find_latest_pair() → download to temp directory
         ↓
  extract_hours_report.py
  └─ parse ZIP/XML structure → extract sheet rows
         ↓
  build_hours_breakdown_report.py
  └─ aggregate by resource/project → calculate variance
         ↓
  history_store.py
  └─ append_run() → dedup by (week_ending, source_file) → CSV
         ↓
  run_weekly_report.py (orchestrator)
  └─ write_summary_report() → markdown + console output
         ↓
  output/ directory
  ├─ hours-vs-htc-summary.md (markdown report)
  └─ downloaded workbooks (.xlsx files)

  history/ directory
  ├─ resource_history.csv (append-only trend data)
  └─ project_history.csv (append-only trend data)
```

### Authentication Flow

```
run_weekly_report.py
  ↓
sharepoint_client.py::from_config()
  ↓
MSAL device-code flow
  ├─ First run: Print login URL + device code → User browser auth
  ├─ Cache token to .token_cache.bin
  └─ Subsequent runs: Reuse cached token (no re-login)
  ↓
Microsoft Graph API
  └─ Resolve SharePoint site ID → drive ID → folder → list files → download
```

### Key Design Decisions

1. **Device-code auth** (not client secret)
   - Safer: No hardcoded credentials in config
   - Reusable: User logs in once, token cached for future runs
   - Unattended: Scheduled tasks use cached token automatically

2. **Append-only CSV** (not database)
   - Simple: Text file, opens in Excel
   - Auditable: History never deleted, only appended
   - Deduplication: `(week_ending, source_file)` key prevents double-entry

3. **Custom XLSX parser** (not openpyxl)
   - Current: Works reliably with standard library (zipfile, ElementTree)
   - Future: Can migrate to openpyxl later for cleaner code

4. **No hardcoded paths**
   - All paths parameterized via config.json
   - Supports multiple environments (dev, staging, prod)
   - Easy relocation of output/history directories

---

## Usage

### Quick Start

1. **Setup (one time)**
   ```cmd
   # Create app registration in Azure Portal (see AUTOMATION_SETUP.md)
   # Then:
   copy config.example.json config.json
   # Edit config.json: fill in tenant_id and client_id
   ```

2. **Run on-demand**
   ```cmd
   python run_weekly_report.py --config config.json
   # On first run: Complete device-code login via browser
   ```

3. **Schedule (optional)**
   ```cmd
   powershell -ExecutionPolicy Bypass -File schedule_task.ps1
   # Task runs every Monday at 6:00 AM automatically
   ```

### Command-Line Options

```cmd
python run_weekly_report.py [OPTIONS]

Options:
  --config PATH         Path to config.json (default: config.json)
  --output-dir PATH     Where to save reports (default: output/)
  --history-dir PATH    Where to store CSVs (default: history/)
  --no-history          Skip storing to history (testing only)
  --help               Show this message and exit
```

---

## Outputs

### Report Files

**In `output/` directory:**
- `hours-vs-htc-summary.md` — Markdown table with weekly breakdown
- `4 Week Actuals thru YYYYMMDD.xlsx` — Downloaded workbook
- `PMO 12-Week Resource HTC YYYYMMDD.xlsx` — Downloaded workbook

**In `history/` directory:**
- `resource_history.csv` — One row per resource per week (actuals, HTC, variance, accuracy %)
- `project_history.csv` — One row per project per week (same columns)

### Report Example

```markdown
# Actual Hours vs HTC Estimates

| Week | Actual | HTC | Variance | Variance % |
|---|---:|---:|---:|---:|
| March 16-22, 2026 | 2,513.75 | 2,228.13 | 285.62 | 12.83% |
| March 23-29, 2026 | 2,520.50 | 3,050.75 | -530.25 | -17.37% |
| March 30-April 5, 2026 | 2,505.25 | 2,310.32 | 194.93 | 8.44% |
| April 6-12, 2026 | 2,517.25 | 1,325.33 | 1,191.92 | 89.93% |
| **Total** | **10,056.75** | **8,914.53** | **1,142.22** | **12.81%** |
```

---

## Prerequisites

### Required
- **Python 3.10+** installed and in PATH
- **Windows** (for Task Scheduler integration)
- **Internet connectivity** (SharePoint and Entra ID access)
- **Azure Portal access** (to create app registration)

### Software Dependencies
```txt
msal>=1.28.0          # Azure AD auth
requests>=2.31.0      # HTTP client
openpyxl>=3.1.2       # XLSX parsing (future use)
```

All specified in `requirements.txt`; install via:
```cmd
pip install -r requirements.txt
```

---

## Known Limitations & Future Work

### Current Limitations
1. **Week definitions hardcoded** to 3/16, 3/23, 3/30, 4/6
   - Future: Accept as config or auto-detect from workbook

2. **4-week span only**
   - Future: Support multi-week lookback or arbitrary date ranges

3. **Custom XLSX parser**
   - Works reliably but code could be cleaner
   - Future: Migrate to openpyxl library

### Planned Enhancements
- [ ] REST API endpoint for on-demand report generation
- [ ] Power BI connector to import history CSV directly
- [ ] Alerting on variance thresholds (e.g., > 20%)
- [ ] Distributed scheduling (not just Windows Task Scheduler)
- [ ] Dashboard generation for trending analysis
- [ ] Email notifications with report summary

---

## Support & Troubleshooting

### Common Issues

**"Config file not found"**
```cmd
copy config.example.json config.json
```

**"Failed to download files from SharePoint"**
- Verify SharePoint access: `https://seaboardcorp.sharepoint.com/sites/FoodsITPMO`
- Delete `.token_cache.bin` to force re-authentication
- Re-run script and complete device-code login

**"No matching files found in folder"**
- Verify Actuals and HTC files in SharePoint folder with correct names
- Check file patterns in `sharepoint_client.py` match actual file names

**Token cache issues**
```cmd
# Force re-authentication
del .token_cache.bin
python run_weekly_report.py --config config.json
```

### Full Documentation
See **AUTOMATION_SETUP.md** for:
- Detailed app registration steps
- Complete troubleshooting FAQ
- Architecture diagrams
- Testing procedures

---

## Deployment Checklist

- [ ] **Copy** config.example.json to config.json
- [ ] **Create** app registration in Azure Portal
  - [ ] Record tenant_id and client_id
  - [ ] Grant `Sites.Read.All` permission
- [ ] **Populate** config.json with credentials
- [ ] **Test** on-demand: `python run_weekly_report.py --config config.json`
  - [ ] Verify files downloaded to `output/`
  - [ ] Verify CSVs created in `history/`
  - [ ] Review markdown report
- [ ] **Setup** scheduled task (optional):
  - [ ] Run PowerShell as Administrator
  - [ ] Execute: `powershell -ExecutionPolicy Bypass -File schedule_task.ps1`
  - [ ] Verify task in Task Scheduler
  - [ ] Test manual trigger: `Start-ScheduledTask -TaskName "SeaboardPMO-WeeklyHTCReport"`

---

## Contact & Support

For questions about:
- **Setup:** See AUTOMATION_SETUP.md → "Quick Start" and "App Registration Setup"
- **Troubleshooting:** See AUTOMATION_SETUP.md → "Troubleshooting"
- **Architecture:** See this file → "Architecture" section
- **Code:** Review inline comments in Python files

---

**Version:** 1.0  
**Last Updated:** April 13, 2026  
**Status:** Production Ready  
**Deployed to:** Innovation Repo (Week 4 AID Analysis)
