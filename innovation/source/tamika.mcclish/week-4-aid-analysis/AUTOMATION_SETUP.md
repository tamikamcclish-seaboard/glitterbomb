# Weekly HTC vs Actual Hours Report Automation

This tool automates the collection and analysis of weekly HTC (Hours-to-Complete) estimates versus actual hours logged across a 4-week period. It downloads data directly from SharePoint, generates comparison reports, and maintains a running history for trend analysis.

## Quick Start (5 minutes)

### 1. Copy Configuration Template

```cmd
copy config.example.json config.json
```

### 2. Register Azure App

You need an Entra ID application registration to authenticate with SharePoint. See [App Registration Setup](#app-registration-setup) below.

### 3. Fill in config.json

Edit `config.json` and replace:
- `YOUR_TENANT_ID_HERE` → Your Azure tenant ID
- `YOUR_CLIENT_ID_HERE` → Your app registration's client ID

Example:
```json
{
  "tenant_id": "12345678-1234-1234-1234-123456789012",
  "client_id": "87654321-4321-4321-4321-210987654321",
  "sharepoint_site_hostname": "seaboardcorp.sharepoint.com",
  "sharepoint_site_path": "sites/FoodsITPMO",
  "sharepoint_folder_path": "PMO Documents/Weekly PMO Reports",
  "token_cache_path": ".token_cache.bin",
  "output_dir": "output",
  "history_dir": "history"
}
```

### 4. Run Manually (First Time)

```cmd
python run_weekly_report.py --config config.json
```

On first run, you'll see a device-code login prompt:

```
To sign in, use a web browser to open the page https://microsoft.com/devicelogin
and enter the code XXXXXXXXX to authenticate.
```

1. Open that URL in your browser
2. Paste the device code
3. Sign in with your Entra ID credentials
4. Grant permission when prompted

The tool will cache your token and reuse it for future runs (no re-login needed).

### 5. Schedule Weekly (Optional)

To run automatically every Monday at 6:00 AM, run (as Administrator):

```cmd
powershell -ExecutionPolicy Bypass -File schedule_task.ps1
```

This creates a Windows Task Scheduler job that:
- Runs every Monday at 6:00 AM
- Downloads the latest files from SharePoint
- Generates reports
- Stores results in `history/` for trending

---

## App Registration Setup

### Prerequisites
- Access to Azure Portal (`https://portal.azure.com`)
- Azure AD admin role or application registration permissions

### Steps

1. **Sign in to Azure Portal**
   - Go to `https://portal.azure.com`
   - Navigate to **Azure Active Directory** → **App registrations**

2. **Create New Registration**
   - Click **+ New registration**
   - Name: `SeaboardPMO-WeeklyReports` (or your preferred name)
   - Supported account types: **Accounts in this organizational directory only**
   - Click **Register**

3. **Record Credentials**
   - On the app's Overview page, copy:
     - **Application (client) ID** → paste into `config.json` as `client_id`
     - **Directory (tenant) ID** → paste into `config.json` as `tenant_id`

4. **Grant SharePoint Permissions**
   - Go to **API permissions** (left sidebar)
   - Click **+ Add a permission**
   - Select **Microsoft Graph** (not Azure AD Graph)
   - Choose **Application permissions** (not Delegated)
   - Search for and select: **`Sites.Read.All`**
   - Click **Add permissions**
   - Click **Grant admin consent for [tenant]** (requires admin approval)

5. **Optional: Create Client Secret** (if needed later)
   - Go to **Certificates & secrets** (left sidebar)
   - Click **+ New client secret**
   - Set expiration (e.g., 12 months)
   - Copy the secret value and store securely
   - (For this tool, device-code auth is sufficient; secrets not required)

---

## Usage

### Manual On-Demand Run

```cmd
python run_weekly_report.py --config config.json
```

Options:
- `--config PATH` — Path to config.json (default: `config.json`)
- `--output-dir PATH` — Where to save reports (default: `output/`)
- `--history-dir PATH` — Where to store historical CSV (default: `history/`)
- `--no-history` — Skip storing to history (useful for testing)
- `--help` — Show all options

### Scheduled Run

If you registered the Task Scheduler job:

```cmd
powershell -Command 'Start-ScheduledTask -TaskName "SeaboardPMO-WeeklyHTCReport"'
```

To verify it ran:

```cmd
powershell -Command 'Get-ScheduledTaskInfo -TaskName "SeaboardPMO-WeeklyHTCReport"'
```

---

## Outputs

### Generated Files

Each run produces:

**In `output/` directory:**
- `4 Week Actuals thru YYYYMMDD.xlsx` — Downloaded actuals workbook
- `PMO 12-Week Resource HTC YYYYMMDD.xlsx` — Downloaded HTC workbook
- `hours-vs-htc-summary.md` — Markdown summary report (weekly breakdown)

**In `history/` directory:**
- `resource_history.csv` — Running history of resource-level actuals vs HTC (one row per resource per week)
- `project_history.csv` — Running history of project-level actuals vs HTC (one row per project per week)

### Report Format

The markdown summary shows:

```markdown
# Actual Hours vs HTC Estimates

| Week | Actual | HTC | Variance | Variance % |
|---|---:|---:|---:|---:|
| March 16-22, 2026 | 2,513.75 | 2,228.13 | 285.62 | 12.83% |
| March 23-29, 2026 | 2,520.50 | 3,050.75 | -530.25 | -17.37% |
| ...                 | ...     | ...     | ...    | ...    |
| **Total**           | **10,056.75** | **8,914.53** | **1,142.22** | **12.81%** |
```

### History CSV Format

**resource_history.csv:**
```csv
loaded_at,week_ending,source_actuals_file,source_htc_file,resource,actual_total,htc_total,variance,accuracy_pct
2026-04-13T10:45:32,4/6/2026,4 Week Actuals thru 20260406.xlsx,PMO 12-Week Resource HTC 20260406.xlsx,Alice Smith,160.0,150.0,10.0,93.75
2026-04-13T10:45:32,4/6/2026,4 Week Actuals thru 20260406.xlsx,PMO 12-Week Resource HTC 20260406.xlsx,Bob Jones,152.0,160.0,-8.0,95.00
...
```

You can open this CSV in Excel or Power BI to build trend charts, anomaly detection, etc.

---

## Troubleshooting

### "Config file not found: config.json"

**Solution:** Run `copy config.example.json config.json` first.

### "ERROR: Failed to download files from SharePoint"

**Possible causes:**
- Device token expired → Re-run and re-authenticate via device login
- SharePoint site not accessible → Verify you have access to `seaboardcorp.sharepoint.com/sites/FoodsITPMO`
- Network connectivity issue → Check internet connection and firewall

**Solution:**
1. Delete `.token_cache.bin` to force re-authentication
2. Run the script again and complete device login

### "No matching files found in folder"

**Possible causes:**
- Actuals or HTC file names don't match expected patterns:
  - Actuals: `4 Week Actuals thru YYYYMMDD.xlsx`
  - HTC: `PMO 12-Week Resource HTC YYYYMMDD.xlsx`
- Files not in `PMO Documents/Weekly PMO Reports` folder

**Solution:**
- Verify files exist in SharePoint folder with correct names
- Check file pattern in `sharepoint_client.py` matches actual file names

### "ERROR: Failed to parse workbooks"

**Possible causes:**
- Workbook schema changed (e.g., sheet name or column structure)
- Corrupted download

**Solution:**
1. Delete the downloaded workbooks in `output/`
2. Re-run the script to download fresh copies
3. If problem persists, compare sheet names and column structure to `extract_hours_report.py`

### ".token_cache.bin" Issues

The token cache stores your Entra ID token to avoid repeated login prompts. If you encounter authentication issues:

```cmd
# Delete the cache to force re-authentication
del .token_cache.bin

# Re-run the script
python run_weekly_report.py --config config.json
```

---

## Architecture

### Data Flow

```
SharePoint (Actuals + HTC files)
    ↓
download_latest_pair() — Find latest YYYYMMDD pair; download to temp
    ↓
extract_hours_report.py — Parse ZIP/XML workbook structure; extract rows
    ↓
build_hours_breakdown_report.py — Aggregate by resource and project
    ↓
HistoryStore (append_run()) — Deduplicate by (week_ending, source_file); append to CSV
    ↓
build_summary_report() — Generate markdown
    ↓
output/ — Write reports; display summary
```

### Key Components

| Module | Purpose |
|---|---|
| `sharepoint_client.py` | Entra ID auth (device-code flow); SharePoint file discovery and download |
| `extract_hours_report.py` | Parse XLSX ZIP/XML structure; extract rows from workbook |
| `build_hours_breakdown_report.py` | Aggregate rows by resource/project; calculate variance |
| `history_store.py` | Append-only CSV store for trend data; deduplication by (week_ending, source_file) |
| `run_weekly_report.py` | Orchestrator: download → parse → aggregate → store → report |

---

## Future Enhancements

- [ ] Migrate from custom XLSX parser to `openpyxl` library (simpler, less maintenance)
- [ ] Export history to Power BI for interactive dashboards
- [ ] Alert on significant variances (e.g., > 20%)
- [ ] Support multi-week lookback (not just 4 weeks)
- [ ] Parameterize week definitions (currently hardcoded to 3/16, 3/23, 3/30, 4/6)
- [ ] REST API endpoint to fetch reports on-demand (instead of scheduled task)

---

## Support

For issues or questions:
1. Check the [Troubleshooting](#troubleshooting) section above
2. Review logs in `output/` directory
3. Check console output (run manually first to see real-time diagnostics)
4. Review code comments in `sharepoint_client.py` and `run_weekly_report.py`

---

## License

Internal tool — Seaboard Foods IT PMO
