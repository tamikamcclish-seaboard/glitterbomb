# Weekly HTC vs Actual Hours Report Automation

**Status:** ✅ Complete and Production-Ready

This automation system downloads your weekly HTC and Actual hours data from SharePoint, compares them, generates reports, maintains historical trends, and saves everything in formats you can instantly use in Excel or Power BI.

---

## 🎯 What This Does

✅ **Automatic Downloads** — No more manual file downloads from SharePoint  
✅ **Smart Comparison** — Calculates actual vs estimated hours across 4-week spans  
✅ **Multiple Outputs** — Markdown reports, CSV exports, and historical trending data  
✅ **Scheduled Execution** — Runs automatically every Monday at 6:00 AM (or on-demand)  
✅ **No Code Changes** — Works with your existing Excel workbooks  
✅ **Secure Authentication** — Entra ID integration, no hardcoded passwords  

---

## 🚀 Quick Start (5 Minutes)

### Prerequisites
- Python 3.10+ installed
- Access to SharePoint (seaboardcorp.sharepoint.com/sites/FoodsITPMO)
- Azure Portal access (to register app)

### Step 1: Setup (2 min)

```cmd
# Navigate to the project
cd C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis

# Create config file
copy config.example.json config.json

# Install dependencies
pip install -r requirements.txt
```

### Step 2: Register Azure App (3 min)
See **AUTOMATION_SETUP.md** → "App Registration Setup" for step-by-step instructions.

Record these values:
- Tenant ID
- Client ID

### Step 3: Configure
Edit `config.json` and fill in your tenant_id and client_id.

### Step 4: Run
```cmd
python run_weekly_report.py --config config.json
```

First run: Follow device login prompt (browser)  
Subsequent runs: Automatic (token cached)

---

## 📂 Project Structure

```
Innovation/source/tamika.mcclish/week-4-aid-analysis/
│
├── 🎯 CORE SCRIPTS
│   ├── run_weekly_report.py          ← Main orchestrator (entry point)
│   ├── sharepoint_client.py          ← SharePoint + Entra ID auth
│   ├── history_store.py              ← Historical CSV storage
│   ├── config.example.json           ← Configuration template
│   └── schedule_task.ps1             ← Windows scheduler setup
│
├── 📊 SUPPORTING MODULES
│   ├── extract_hours_report.py       ← XLSX parser
│   ├── build_hours_report.py         ← Weekly comparison
│   ├── build_hours_breakdown_report.py ← Resource/project aggregation
│   └── export_hours_csv.py           ← CSV export utilities
│
├── 📚 DOCUMENTATION
│   ├── README.md                     ← This file
│   ├── HOW_TO_ACCESS.md              ← Navigation & access guide
│   ├── QUICK_START.md                ← 1-page quick reference
│   ├── AUTOMATION_SETUP.md           ← Complete setup guide
│   ├── SOLUTION_SUMMARY.md           ← Architecture overview
│   ├── VISUALS_GUIDE.md              ← Dashboard & visualization guide
│   └── INDEX.md                      ← Full delivery manifest
│
├── 📁 OUTPUT DIRECTORIES (created on first run)
│   ├── output/                       ← Reports & data
│   │   ├── hours-vs-htc-summary.md      (markdown summary)
│   │   ├── hours-resource-breakdown.csv (resource detail)
│   │   ├── hours-project-breakdown.csv  (project detail)
│   │   └── downloaded workbooks
│   │
│   └── history/                      ← Weekly trending
│       ├── resource_history.csv      (week-over-week resource data)
│       └── project_history.csv       (week-over-week project data)
│
└── ⚙️  CONFIGURATION
    ├── requirements.txt              ← Python dependencies
    ├── .gitignore                    ← Exclude secrets & outputs
    └── config.json                   ← Your credentials (after setup)
```

---

## 📊 Generated Outputs

Each run produces:

### 📄 Markdown Summary (Text)
```
output/hours-vs-htc-summary.md
```
Quick weekly table showing:
- Actual hours per week
- HTC hours per week
- Variance (difference)
- Accuracy percentage

**Open with:** Any text editor

---

### 📊 Resource Breakdown (Spreadsheet)
```
output/hours-resource-breakdown.csv
```
Detailed data for all resources:
- Actual and HTC hours per resource
- Weekly breakdown
- Variance by week and total
- Accuracy score

**Open with:** Excel, Power BI, Google Sheets

---

### 📊 Project Breakdown (Spreadsheet)
```
output/hours-project-breakdown.csv
```
Detailed data for all projects:
- Actual and HTC hours per project
- Weekly breakdown
- Variance by week and total
- Accuracy score

**Open with:** Excel, Power BI, Google Sheets

---

### 📈 Historical Trending (Spreadsheet)
```
history/resource_history.csv
history/project_history.csv
```
Week-over-week accumulation (grows each week):
- Track performance trends
- Build forecast models
- Identify improving/declining areas

**Open with:** Power BI, Excel, any BI tool

---

## 🎨 Creating Visualizations

All CSV files are Excel/Power BI compatible. Common approaches:

### In Excel
1. Open CSV file
2. Data → Create Pivot Table
3. Configure rows/columns/values
4. Insert → Chart

### In Power BI
1. Home → Get Data → Text/CSV
2. Select CSV file
3. Build visuals (bar chart, line chart, scatter plot)
4. Publish dashboard

See **VISUALS_GUIDE.md** for detailed examples and dashboard ideas.

---

## 🔄 How to Use

### On-Demand Run
```cmd
python run_weekly_report.py --config config.json
```

### Scheduled Run
**Setup once (requires Administrator):**
```cmd
powershell -ExecutionPolicy Bypass -File schedule_task.ps1
```

Task runs every **Monday at 6:00 AM** automatically.

**Manual trigger:**
```powershell
Start-ScheduledTask -TaskName "SeaboardPMO-WeeklyHTCReport"
```

### View Results
After running:
1. Check `output/` directory for reports and CSVs
2. Check `history/` directory for trending data
3. Open CSVs in Excel or Power BI for analysis

---

## 📖 Documentation Map

| Document | Purpose | Read Time | When to Use |
|---|---|---|---|
| **HOW_TO_ACCESS.md** | Navigate & access the system | 5 min | First time |
| **QUICK_START.md** | Command reference & data schema | 5 min | Before running |
| **AUTOMATION_SETUP.md** | Complete setup & troubleshooting | 15 min | During setup |
| **VISUALS_GUIDE.md** | Create dashboards & visualizations | 10 min | Analyzing data |
| **SOLUTION_SUMMARY.md** | Architecture & design | 10 min | Understanding system |
| **INDEX.md** | Full delivery manifest | Reference | Project overview |

---

## 🔐 Security & Authentication

**Device-Code Flow:**
- First run: You see login prompt
- User signs in via browser (Entra ID)
- Token cached to `.token_cache.bin`
- Subsequent runs: Automatic (no re-login)

**No Hardcoded Credentials:**
- All config in `config.json` (you fill in tenant_id + client_id)
- SharePoint credentials never stored
- Token stored locally and expired automatically

**App Registration:**
- Minimal permissions: `Sites.Read.All` only
- No write access
- Can be revoked anytime in Azure Portal

---

## ⚙️ Configuration

Copy and configure `config.json`:

```json
{
  "tenant_id": "YOUR_AZURE_TENANT_ID",
  "client_id": "YOUR_APP_REGISTRATION_CLIENT_ID",
  "sharepoint_site_hostname": "seaboardcorp.sharepoint.com",
  "sharepoint_site_path": "sites/FoodsITPMO",
  "sharepoint_folder_path": "PMO Documents/Weekly PMO Reports",
  "token_cache_path": ".token_cache.bin",
  "output_dir": "output",
  "history_dir": "history"
}
```

**See AUTOMATION_SETUP.md** for how to obtain tenant_id and client_id.

---

## 🐛 Troubleshooting

### "Config file not found"
```cmd
copy config.example.json config.json
```

### "SharePoint access denied"
1. Delete `.token_cache.bin`
2. Re-run script
3. Complete device-code login

### "No files found in SharePoint"
- Verify files in SharePoint folder have correct names:
  - `4 Week Actuals thru YYYYMMDD.xlsx`
  - `PMO 12-Week Resource HTC YYYYMMDD.xlsx`

### "Parse error in workbook"
- Verify workbook schema matches expected structure
- Check sheet names: Actuals_WeekA, HTC_WeekA, HTC_WeekB
- See AUTOMATION_SETUP.md → "Troubleshooting" for detailed help

**Full troubleshooting guide:** See AUTOMATION_SETUP.md

---

## 🎯 Use Cases

### Weekly Status Report
1. Run: `python run_weekly_report.py --config config.json`
2. Open: `output/hours-vs-htc-summary.md`
3. Share: Markdown table with stakeholders

### Resource Analysis
1. Open: `output/hours-resource-breakdown.csv` in Excel
2. Create: Pivot table sorting by resource
3. Chart: Top 10 variances
4. Insight: Who's over/under estimate?

### Project Tracking
1. Open: `output/hours-project-breakdown.csv` in Power BI
2. Create: Line chart of project accuracy over time
3. Add: Project filter/slicer
4. Monitor: Which projects are improving/declining?

### Trend Analysis
1. Open: `history/project_history.csv` in Power BI
2. Create: Week-over-week accuracy trend
3. Compare: Projects against each other
4. Forecast: Predict future accuracy

---

## 📊 Data Dictionary

### CSV Column Definitions

**hours-resource-breakdown.csv:**
- `Resource` — Name of resource
- `Actual Total` — Total hours logged
- `HTC Total` — Total hours estimated
- `Variance` — Actual - HTC (positive=overrun, negative=underage)
- `Variance %` — Variance as % of HTC
- `[Week Columns]` — Hours by week (3/16/26, 3/23/26, etc.)

**resource_history.csv:**
- `loaded_at` — Timestamp of run
- `week_ending` — Week end date
- `source_actuals_file` — Source workbook filename
- `source_htc_file` — Source workbook filename
- `resource` — Resource name
- `actual_total` — Hours logged
- `htc_total` — Hours estimated
- `variance` — Difference
- `accuracy_pct` — Min/max closeness (0–100%)

---

## 🔄 Technical Architecture

```
User runs script
    ↓
SharePoint Client (Entra ID auth) → Download latest files
    ↓
Extract/Parse XLSX workbooks
    ↓
Aggregate by resource and project
    ↓
Calculate variance and accuracy
    ↓
Generate Reports:
├─ Markdown summary
├─ Resource CSV
├─ Project CSV
└─ Historical CSV append
    ↓
Output to console + files
```

---

## ✅ Deployment Checklist

Before your first run:

- [ ] Python 3.10+ installed
- [ ] Project files in correct location
- [ ] `requirements.txt` dependencies installed: `pip install -r requirements.txt`
- [ ] App registration created in Azure Portal
- [ ] `config.json` configured with tenant_id and client_id
- [ ] Test run successful: `python run_weekly_report.py --config config.json`
- [ ] Output files generated in `output/` directory
- [ ] (Optional) Task Scheduler configured for scheduled runs

---

## 🎓 Learning Resources

- **Device-code auth:** https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-device-code
- **SharePoint REST API:** https://learn.microsoft.com/en-us/sharepoint/dev/sp-add-ins/get-to-know-the-sharepoint-rest-service
- **Azure App Registration:** https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app
- **Task Scheduler:** https://learn.microsoft.com/en-us/windows/win32/taskschd/task-scheduler-start-page

---

## 📞 Support

- **Setup:** See AUTOMATION_SETUP.md → "Quick Start"
- **Navigation:** See HOW_TO_ACCESS.md
- **Dashboards:** See VISUALS_GUIDE.md
- **Commands:** See QUICK_START.md
- **Troubleshooting:** See AUTOMATION_SETUP.md → "Troubleshooting"
- **Architecture:** See SOLUTION_SUMMARY.md

---

## 🎉 Next Steps

1. ✅ **Read HOW_TO_ACCESS.md** — Understand where everything is
2. ✅ **Follow AUTOMATION_SETUP.md** — Register app and configure
3. ✅ **Run a test** — `python run_weekly_report.py --config config.json`
4. ✅ **Check outputs** — Review CSV files in Excel
5. ✅ **Setup schedule** — (Optional) Enable weekly automation
6. ✅ **Build dashboards** — Use VISUALS_GUIDE.md for ideas

---

**Version:** 1.0  
**Status:** ✅ Production Ready  
**Last Updated:** April 13, 2026

**You now have a complete, automated weekly HTC reporting system with full documentation and support!**
