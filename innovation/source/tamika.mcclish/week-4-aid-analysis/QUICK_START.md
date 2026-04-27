# Quick Reference: Weekly HTC Report Automation

**TL;DR:** Automated SharePoint-based weekly HTC vs Actual hours reporting with historical trending.

---

## 5-Minute Setup

### 1. App Registration (Azure Portal)
```
portal.azure.com
  → Azure AD → App registrations → New registration
  → Name: SeaboardPMO-WeeklyReports
  → Copy: Application (client) ID and Directory (tenant) ID
  → API permissions → +Add → Microsoft Graph → Sites.Read.All
  → Grant admin consent
```

### 2. Configure
```cmd
copy config.example.json config.json
# Edit config.json, fill in tenant_id and client_id
```

### 3. Run
```cmd
python run_weekly_report.py --config config.json
# First run: Complete device-code login via browser
# Output: Check output/ and history/ directories
```

---

## Common Commands

| Task | Command |
|---|---|
| **Test on-demand** | `python run_weekly_report.py --config config.json` |
| **Setup scheduled task** | `powershell -ExecutionPolicy Bypass -File schedule_task.ps1` |
| **Trigger scheduled task now** | `powershell "Start-ScheduledTask -TaskName 'SeaboardPMO-WeeklyHTCReport'"` |
| **Force re-auth** | `del .token_cache.bin` |
| **View help** | `python run_weekly_report.py --help` |

---

## Output Files

```
output/
  ├─ hours-vs-htc-summary.md          ← Markdown report (open in any text editor)
  ├─ 4 Week Actuals thru 20260406.xlsx
  └─ PMO 12-Week Resource HTC 20260406.xlsx

history/
  ├─ resource_history.csv             ← Open in Excel for trending
  └─ project_history.csv              ← Open in Excel for trending
```

---

## Key Files

| File | What It Does |
|---|---|
| `run_weekly_report.py` | Main orchestrator — orchestrates entire workflow |
| `config.example.json` | Configuration template (copy to config.json) |
| `schedule_task.ps1` | Registers Windows Task Scheduler job |
| `sharepoint_client.py` | Downloads files from SharePoint via Entra ID |
| `history_store.py` | Appends results to CSV for trending |
| `AUTOMATION_SETUP.md` | Full setup guide with troubleshooting |
| `SOLUTION_SUMMARY.md` | Architecture and design overview |

---

## Schedule Information

**Default Schedule:** Every Monday at 6:00 AM

**To Change:** Edit `schedule_task.ps1` before running it, or use Task Scheduler GUI:
1. Open Task Scheduler
2. Find: `SeaboardPMO-WeeklyHTCReport`
3. Right-click → Properties → Triggers → Edit

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Config file not found | `copy config.example.json config.json` |
| SharePoint access denied | Delete `.token_cache.bin` and re-run |
| Device code expired | Re-run script and complete device-code login |
| No files downloaded | Verify files exist in SharePoint with correct names |

See **AUTOMATION_SETUP.md** for detailed troubleshooting.

---

## Data Schema (History CSV)

```csv
loaded_at,week_ending,source_actuals_file,source_htc_file,resource,actual_total,htc_total,variance,accuracy_pct
2026-04-13T10:45:32,4/6/2026,4 Week Actuals thru 20260406.xlsx,PMO 12-Week Resource HTC 20260406.xlsx,Alice Smith,160.0,150.0,10.0,93.75
2026-04-13T10:45:32,4/6/2026,4 Week Actuals thru 20260406.xlsx,PMO 12-Week Resource HTC 20260406.xlsx,Bob Jones,152.0,160.0,-8.0,95.00
```

**Columns:**
- `loaded_at` — Timestamp when run executed
- `week_ending` — Week end date
- `source_actuals_file` — Actuals workbook filename
- `source_htc_file` — HTC workbook filename
- `resource` / `project` — Resource or project name
- `actual_total` — Hours logged
- `htc_total` — Hours estimated
- `variance` — Actual - HTC
- `accuracy_pct` — Min/max closeness (0–100%)

---

## What Gets Persisted

✅ **Persisted (History):**
- Week ending date
- Source file names (for audit trail)
- Resource and project data
- Actual vs HTC comparison
- Accuracy percentage

✅ **Downloaded (Not Persisted):**
- Full .xlsx workbooks (overwritten each run with latest)
- Downloaded to `output/` directory

✅ **Cached (Token Only):**
- Entra ID bearer token stored in `.token_cache.bin`
- Reused for future runs (user logs in once)

---

## Monitoring

**Check last run:**
```cmd
dir output\hours-vs-htc-summary.md
# Should be recent timestamp
```

**View history trends:**
```cmd
# Open in Excel:
start history\resource_history.csv
# Pivot table by resource over time, or chart variance trend
```

**Task Scheduler status:**
```powershell
Get-ScheduledTaskInfo -TaskName "SeaboardPMO-WeeklyHTCReport"
```

---

## Next Steps

1. ✅ **Setup:** Complete app registration and configure config.json
2. ✅ **Test:** Run on-demand and verify output
3. ✅ **Schedule:** (Optional) Register Windows Task Scheduler job
4. 📊 **Analyze:** Open history CSVs in Excel/Power BI for trending
5. 🔔 **Monitor:** Check Task Scheduler run history weekly

---

## Support

- **Setup Help:** See AUTOMATION_SETUP.md → "App Registration Setup"
- **Troubleshooting:** See AUTOMATION_SETUP.md → "Troubleshooting"
- **Architecture:** See SOLUTION_SUMMARY.md
- **Code:** See inline comments in Python files

---

**Last Updated:** April 13, 2026
