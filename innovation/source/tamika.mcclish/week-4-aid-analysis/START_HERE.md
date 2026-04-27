# 🎯 START HERE — Your Weekly HTC Report Automation is Ready!

**Welcome!** Your complete automation system is deployed and ready to use. This page guides you through everything in order.

---

## ✨ What You Have

A production-ready system that:
✅ **Downloads** your weekly HTC and Actual hours from SharePoint automatically  
✅ **Compares** them and calculates variance and accuracy  
✅ **Exports** data in Excel/Power BI formats  
✅ **Tracks** trends week-over-week  
✅ **Runs** on-demand OR scheduled (Monday mornings)  
✅ **Needs** no manual file downloads ever again  

---

## 📍 Where Is Everything?

**Main Location:**
```
C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis\
```

**Quick Access:**
- Open Explorer: `C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis\`
- Or in VS Code: Open this folder
- Or terminal: `cd C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis`

---

## 🚀 Getting Started (Follow These Steps In Order)

### Step 1: Read the Access Guide (5 min)
📄 **File:** `HOW_TO_ACCESS.md` (in the project folder)

**What you'll learn:**
- Where outputs go
- How to run the system
- Common issues and quick fixes

---

### Step 2: Setup App Registration (10 min)
📖 **File:** `AUTOMATION_SETUP.md` → "App Registration Setup" section

**What to do:**
1. Go to Azure Portal (`portal.azure.com`)
2. Create app registration named "SeaboardPMO-WeeklyReports"
3. Grant "Sites.Read.All" permission
4. Copy your **Tenant ID** and **Client ID**

**Result:** You'll have two values to copy into `config.json`

---

### Step 3: Configure the System (2 min)
**In terminal:**
```cmd
cd C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis
copy config.example.json config.json
```

**Edit `config.json` with your values:**
```json
{
  "tenant_id": "PASTE_YOUR_TENANT_ID_HERE",
  "client_id": "PASTE_YOUR_CLIENT_ID_HERE",
  "sharepoint_site_hostname": "seaboardcorp.sharepoint.com",
  "sharepoint_site_path": "sites/FoodsITPMO",
  "sharepoint_folder_path": "PMO Documents/Weekly PMO Reports",
  "token_cache_path": ".token_cache.bin",
  "output_dir": "output",
  "history_dir": "history"
}
```

(Everything else is pre-configured for the Seaboard PMO SharePoint)

---

### Step 4: Install Dependencies (1 min)
**In terminal:**
```cmd
pip install -r requirements.txt
```

This installs: `msal`, `requests`, `openpyxl`

---

### Step 5: Test It! (5 min)
**In terminal:**
```cmd
python run_weekly_report.py --config config.json
```

**First run only:**
- You'll see: `To sign in, use a web browser to open the page https://microsoft.com/devicelogin`
- Copy the device code shown
- Open that URL in your browser
- Paste the code
- Sign in with your Entra ID credentials
- Grant permission

**Result:**
- ✅ Green SUCCESS message
- 📁 Check `output/` folder for files
- 📁 Check `history/` folder for trending CSVs

---

### Step 6: View Your Reports (3 min)

**In the `output/` folder you'll find:**

1. **`hours-vs-htc-summary.md`** ← Open in text editor or VS Code
   - Quick 4-week table summary
   - All actuals, all HTC, totals, variance, accuracy

2. **`hours-resource-breakdown.csv`** ← Open in Excel or Power BI
   - All resources with actual vs HTC per week
   - Variance calculations
   - Sortable and filterable

3. **`hours-project-breakdown.csv`** ← Open in Excel or Power BI
   - All projects with actual vs HTC per week
   - Variance calculations
   - Great for pivots and charts

**In the `history/` folder (second week onward):**
- `resource_history.csv` — Week-over-week resource trends
- `project_history.csv` — Week-over-week project trends

---

## 🎨 Next: Create Visualizations

See **`VISUALS_GUIDE.md`** for how to:
- Create Excel pivot tables and charts
- Build Power BI dashboards
- Track trends over weeks

**Quick Excel example:**
1. Open `hours-resource-breakdown.csv` in Excel
2. Select all data
3. Insert → Pivot Table
4. Drag "Resource" to Rows, "Variance" to Values
5. Sort by variance descending
6. See top performers!

---

## ⏰ Setup Weekly Automation (Optional)

**Step 1:** Run as Administrator
```cmd
powershell -ExecutionPolicy Bypass -File schedule_task.ps1
```

**Step 2:** Verify in Task Scheduler
- Open Task Scheduler
- Find: `SeaboardPMO-WeeklyHTCReport`
- Default: Runs Monday 6:00 AM

**Result:** System runs automatically every week. Check `output/` and `history/` folders Friday afternoon for latest reports.

---

## 🗂️ Documentation Reference

| File | Purpose | When to Read |
|---|---|---|
| **HOW_TO_ACCESS.md** | Navigate system, find outputs | First time |
| **QUICK_START.md** | Commands and data schema | Before using |
| **AUTOMATION_SETUP.md** | Full setup + troubleshooting | During setup |
| **VISUALS_GUIDE.md** | Create dashboards in Excel/Power BI | When analyzing data |
| **SOLUTION_SUMMARY.md** | Technical architecture | If curious about internals |
| **INDEX.md** | Complete delivery manifest | Reference |

**All files are in:** `C:\Users\TAMIKA.MCCLISH\source\repos\Innovation\source\tamika.mcclish\week-4-aid-analysis\`

---

## 🎯 Typical Weekly Workflow

**Every Monday:**
1. System runs automatically at 6:00 AM (if scheduled)
2. Files downloaded and processed
3. Reports generated in `output/` and `history/`

**Friday (review):**
1. Open `output/hours-vs-htc-summary.md`
2. Scan the weekly numbers
3. If needed, drill into CSVs in Excel
4. Build trends using `history/` data

**Once monthly:**
1. Open `history/project_history.csv` in Power BI
2. Create trend chart: weeks (X) vs accuracy % (Y)
3. Share with stakeholders
4. Identify areas for improvement

---

## ❓ Common Questions

**Q: How do I run it on-demand?**
```cmd
python run_weekly_report.py --config config.json
```

**Q: Where do I find the outputs?**
```
output/              ← Reports and CSVs (this week)
history/             ← Trending data (all weeks to date)
```

**Q: Can I change the schedule?**
Yes, edit in Task Scheduler or modify `schedule_task.ps1` before running it.

**Q: What if I get an error?**
See **AUTOMATION_SETUP.md** → "Troubleshooting" section.

**Q: How do I create a dashboard?**
See **VISUALS_GUIDE.md** for Excel and Power BI examples.

**Q: Is my data secure?**
Yes. Credentials never stored. Token cached locally. Entra ID auth only. No passwords in code.

---

## ✅ Your Checklist

Once you've completed these, you're done!

- [ ] Read `HOW_TO_ACCESS.md`
- [ ] Completed app registration in Azure Portal
- [ ] Copied tenant_id and client_id to `config.json`
- [ ] Installed dependencies: `pip install -r requirements.txt`
- [ ] Ran test: `python run_weekly_report.py --config config.json`
- [ ] Verified output files in `output/` folder
- [ ] (Optional) Setup scheduled task: `schedule_task.ps1`
- [ ] (Optional) Created first visualization in Excel

---

## 📞 Support

Stuck? Check here first:

1. **Setup issue?** → Read `AUTOMATION_SETUP.md`
2. **Can't find files?** → Read `HOW_TO_ACCESS.md`
3. **Want to visualize?** → Read `VISUALS_GUIDE.md`
4. **Need quick commands?** → Read `QUICK_START.md`
5. **Understand how it works?** → Read `SOLUTION_SUMMARY.md`

---

## 🎉 You're All Set!

Your automation system is:
✅ **Complete** — All code, config, and docs ready  
✅ **Documented** — 7 guide documents + inline code comments  
✅ **Secure** — Entra ID auth, no hardcoded credentials  
✅ **Flexible** — On-demand or scheduled, Excel or Power BI compatible  
✅ **Production-ready** — Deployed to Innovation repo  

**Start with Step 1 above and follow the flow. You'll have your first report in 30 minutes!**

---

**Last Updated:** April 13, 2026  
**Version:** 1.0  
**Status:** ✅ Production Ready

**Let's go! 🚀**
