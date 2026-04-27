# 🎯 How to Access Your Weekly HTC Report Automation

This guide shows you exactly where the system is, how to run it, and where to find all the outputs including dashboards.

---

## 📍 Where Is It?

**Main Location:**
```
C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis\
```

**In VS Code:**
1. Open folder: `Innovation/source/tamika.mcclish/week-4-aid-analysis/`
2. View files in Explorer (left panel)

**In Windows Explorer:**
```
Windows Start → Explorer → Navigate to:
C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis
```

---

## 🚀 How to Run It (Three Ways)

### Option 1: Command Line (Fastest)

**Step 1:** Open Terminal
- Open PowerShell or Command Prompt
- Navigate to the folder:
  ```cmd
  cd C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis
  ```

**Step 2:** Run the script
  ```cmd
  python run_weekly_report.py --config config.json
  ```

**Step 3:** Wait for completion
  - First time: You'll see device login prompt (follow browser instructions)
  - Subsequent runs: Automatic (token cached)
  - Look for green ✅ **SUCCESS** message

---

### Option 2: VS Code Terminal

1. Open VS Code
2. Open folder: `Innovation/source/tamika.mcclish/week-4-aid-analysis/`
3. Press **Ctrl + `** (backtick) to open integrated terminal
4. Run:
   ```cmd
   python run_weekly_report.py --config config.json
   ```

---

### Option 3: Scheduled (Set It and Forget It)

Run once (as Administrator):
```cmd
powershell -ExecutionPolicy Bypass -File schedule_task.ps1
```

After that, the system runs automatically every **Monday at 6:00 AM**.

---

## 📊 Where Are the Outputs?

After running, all results appear in the **`output/`** directory:

```
output/
├── 📄 hours-vs-htc-summary.md          ← START HERE: Weekly comparison table
├── 📊 hours-resource-breakdown.csv     ← Open in Excel for resource analysis
├── 📊 hours-project-breakdown.csv      ← Open in Excel for project analysis
├── 📥 4 Week Actuals thru 20260406.xlsx
└── 📥 PMO 12-Week Resource HTC 20260406.xlsx
```

### What Each File Contains

| File | Purpose | How to Open |
|---|---|---|
| **hours-vs-htc-summary.md** | 4-week weekly breakdown table with totals | Any text editor (Notepad, VS Code) |
| **hours-resource-breakdown.csv** | All resources with actual vs HTC by week | Excel, Power BI, or any spreadsheet |
| **hours-project-breakdown.csv** | All projects with actual vs HTC by week | Excel, Power BI, or any spreadsheet |
| **4 Week Actuals thru *.xlsx** | Original downloaded workbook | Excel |
| **PMO 12-Week Resource HTC *.xlsx** | Original downloaded workbook | Excel |

---

## 📈 Historical Trending (Optional)

If you're running weekly, the **`history/`** directory accumulates week-over-week data:

```
history/
├── resource_history.csv     ← Track resource performance over time
└── project_history.csv      ← Track project performance over time
```

**Use these to:**
- Build trend charts in Excel or Power BI
- Identify improving/declining resources
- Forecast future accuracy

---

## 🎨 Where Are the Dashboards?

The system exports CSV files that you can use to create visualizations in:

- **Excel:** Pivot tables, charts, slicers
- **Power BI:** Connect to CSV files, build interactive dashboards
- **Tableau:** Import CSV data
- **Any BI tool:** All outputs are standard CSV format

### Quick Dashboard Ideas

**Resource Performance:**
1. Open `hours-resource-breakdown.csv` in Excel
2. Select all data
3. Insert → Pivot Table
4. Filter by resource, chart actual vs HTC

**Project Variance Trend:**
1. Open `history/project_history.csv` in Power BI
2. Create line chart: week_ending (X-axis) vs variance (Y-axis), grouped by project

---

## 🔧 Setup Checklist

Before you can run:

- [ ] **App Registration created** in Azure Portal (see AUTOMATION_SETUP.md)
- [ ] **config.json populated** with tenant_id and client_id
- [ ] **requirements.txt installed:** `pip install -r requirements.txt`
- [ ] **Device login completed** (first run only)

After setup:
- [ ] **Test run successful:** `python run_weekly_report.py --config config.json`
- [ ] **Output files generated** in `output/` directory
- [ ] **History CSVs created** in `history/` directory (if running weekly)

---

## 📖 Documentation Files in This Directory

| File | Purpose | Read Time |
|---|---|---|
| **QUICK_START.md** | Quick reference (commands, schema) | 5 min |
| **AUTOMATION_SETUP.md** | Complete setup guide (app registration, troubleshooting) | 15 min |
| **SOLUTION_SUMMARY.md** | Architecture and design overview | 10 min |
| **HOW_TO_ACCESS.md** | This file (navigation and outputs) | 5 min |
| **INDEX.md** | Full delivery manifest | Reference |

---

## 🎯 Typical Workflow

### Weekly Routine

1. **Manual trigger** (if not scheduled):
   ```cmd
   python run_weekly_report.py --config config.json
   ```

2. **Check results:**
   - Open `output/hours-vs-htc-summary.md` in text editor
   - Scan for variance alerts

3. **Deep dive** (if needed):
   - Open `hours-resource-breakdown.csv` in Excel
   - Sort by "Variance %" descending
   - Investigate top deviations

4. **Trending** (monthly review):
   - Open `history/project_history.csv` in Power BI
   - Create charts showing accuracy trend
   - Identify improving vs declining projects

---

## 🐛 Common Issues & Quick Fixes

| Issue | Solution |
|---|---|
| Config file not found | Run: `copy config.example.json config.json` (fill in credentials) |
| "No files found in SharePoint" | Verify files exist in SharePoint with correct names |
| Device login expired | Delete `.token_cache.bin` in the folder, then re-run |
| Permission denied on schedule_task.ps1 | Run PowerShell as Administrator |
| CSV files won't open in Excel | Right-click → Open with → Excel |

**Full troubleshooting:** See AUTOMATION_SETUP.md → "Troubleshooting"

---

## 💡 Tips & Tricks

### Excel Tips
- **Quick sorting:** Click column header → Sort ascending/descending
- **Add chart:** Select data → Insert → Chart
- **Pivot table:** Select data → Insert → Pivot Table
- **Conditional formatting:** Highlight high variance rows (Format → Conditional Formatting)

### Power BI Tips
- **CSV import:** Home → Get Data → Text/CSV
- **Line chart:** Visualizations → Line chart
- **Slicers:** Visualizations → Slicer (filter by resource/project)
- **Publish:** Home → Publish (to Power BI online)

### Scheduled Execution Tips
- **Check if running:** Task Scheduler → SeaboardPMO-WeeklyHTCReport → Last Run Result
- **Manual trigger:** PowerShell: `Start-ScheduledTask -TaskName "SeaboardPMO-WeeklyHTCReport"`
- **Change time:** Task Scheduler → Right-click task → Properties → Triggers → Edit

---

## 🔄 Data Flow Summary

```
You run the script
    ↓
Script downloads latest files from SharePoint
    ↓
Files are parsed and compared (Actual vs HTC)
    ↓
Reports generated:
├─ hours-vs-htc-summary.md (markdown table)
├─ hours-resource-breakdown.csv (spreadsheet-ready)
├─ hours-project-breakdown.csv (spreadsheet-ready)
└─ Downloaded workbooks
    ↓
History persisted to CSV for trending
    ↓
You open outputs in Excel/Power BI/text editor
```

---

## 📞 Need Help?

- **Setup questions:** See AUTOMATION_SETUP.md → "Quick Start"
- **App registration issues:** See AUTOMATION_SETUP.md → "App Registration Setup"
- **Data questions:** See QUICK_START.md → "Data Schema (History CSV)"
- **Architecture questions:** See SOLUTION_SUMMARY.md
- **Troubleshooting:** See AUTOMATION_SETUP.md → "Troubleshooting"

---

## ✨ What's Included vs What's Not (Yet)

✅ **Included:**
- On-demand report generation
- Scheduled weekly execution
- CSV exports for Excel/Power BI
- Historical trending data (append-only CSV)
- Complete documentation

🔮 **Future Enhancements:**
- Interactive web dashboards (Python + React)
- Email notifications on variance alerts
- REST API for programmatic access
- Advanced BI connectors

---

**Last Updated:** April 13, 2026  
**Version:** 1.0  
**Status:** Production Ready
