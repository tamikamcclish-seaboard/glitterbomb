# 📊 Visual Outputs & Dashboards Guide

Your automation system generates CSV reports that you can use to create dynamic visualizations. Here's exactly what you get and how to use them.

---

## 📈 What You Get Each Run

After running `python run_weekly_report.py --config config.json`, you'll find:

### 1. **Markdown Summary** (Text Format)
```
output/hours-vs-htc-summary.md
```
**What it contains:**
- Weekly actual vs HTC hours
- Variance calculations
- 4-week totals
- Overall accuracy percentage

**Open with:** Any text editor (Notepad, VS Code, Word)

**Example:**
```markdown
| Week | Actual | HTC | Variance | Variance % |
|---|---:|---:|---:|---:|
| March 16-22, 2026 | 2,513.75 | 2,228.13 | 285.62 | 12.83% |
| March 23-29, 2026 | 2,520.50 | 3,050.75 | -530.25 | -17.37% |
| Total | 10,056.75 | 8,914.53 | 1,142.22 | 12.81% |
```

---

### 2. **Resource Breakdown CSV** (Spreadsheet Format)
```
output/hours-resource-breakdown.csv
```
**What it contains:**
- All resources involved
- Actual hours per resource (total + by week)
- HTC hours per resource (total + by week)
- Variance calculations
- Accuracy percentages

**Open with:** Excel, Power BI, Google Sheets, Tableau

**Create visualizations:**
- Bar chart: Resource names vs variance
- Pivot table: Resources by week
- Scatter plot: Actual vs HTC hours
- Heatmap: Accuracy % by resource/week

---

### 3. **Project Breakdown CSV** (Spreadsheet Format)
```
output/hours-project-breakdown.csv
```
**What it contains:**
- All projects involved
- Actual hours per project (total + by week)
- HTC hours per project (total + by week)
- Variance calculations
- Accuracy percentages

**Open with:** Excel, Power BI, Google Sheets, Tableau

**Create visualizations:**
- Bar chart: Project names vs variance
- Pivot table: Projects by week
- Pie chart: Project distribution of hours
- Waterfall chart: Actual vs estimate by project

---

### 4. **Historical Trending CSVs** (Weekly Accumulation)
```
history/resource_history.csv
history/project_history.csv
```
**What they contain:**
- **resource_history.csv:** Week-over-week resource performance trends
- **project_history.csv:** Week-over-week project performance trends

**Columns in each:**
- `loaded_at` — When the run occurred
- `week_ending` — The week's end date
- `source_*_file` — Which workbook was used (audit trail)
- `resource` / `project` — Entity name
- `actual_total` — Hours logged
- `htc_total` — Hours estimated
- `variance` — Difference (Actual - HTC)
- `accuracy_pct` — Closeness score (0–100%)

**Create visualizations:**
- Line chart: Accuracy trend over weeks (X=week, Y=accuracy %)
- Line chart: Resource actual vs HTC over time (X=week, Y=hours)
- Bar chart: Top 10 variances by project (across all weeks)
- Table: Resource performance ranking

---

## 🎨 How to Create Visualizations

### In Excel

**Pivot Table (Recommended):**
1. Open `hours-resource-breakdown.csv` (or project)
2. Select all data (Ctrl+A)
3. Insert → Pivot Table
4. Drag "Resource" to Rows
5. Drag "Variance" to Values
6. Filter/sort as needed

**Chart:**
1. Select data columns (e.g., Resource name + Variance)
2. Insert → Chart
3. Choose chart type (Bar, Column, Line, Pie)
4. Adjust titles and formatting

**Conditional Formatting:**
1. Select a column (e.g., "Variance %")
2. Home → Conditional Formatting → Color Scales
3. Set colors (green=good, red=bad)

---

### In Power BI (Professional BI)

**Setup:**
1. Open Power BI Desktop (free download)
2. Home → Get Data → Text/CSV
3. Select `history/project_history.csv`
4. Load and transform if needed

**Create Dashboard:**
1. New → Blank page
2. Visualizations pane → Select chart type
3. Drag fields from data to chart
4. Example: Line chart with week_ending (X), accuracy_pct (Y), project (legend)
5. File → Publish (optional: share dashboard)

**Trending Example:**
- X-axis: `week_ending`
- Y-axis: `accuracy_pct`
- Legend: `project` (different line per project)
- Shows: Which projects are improving/declining week-to-week

---

### In Google Sheets

1. Create new Google Sheet
2. File → Import → Upload → Select CSV
3. Insert → Chart
4. Configure chart:
   - Chart type: Line, Bar, Scatter, etc.
   - Series: Map columns to axes
5. Share link with team

---

## 📊 Recommended Dashboards

### Dashboard 1: Weekly Overview
**Purpose:** See how the week performed at a glance

**Visualizations:**
- Summary card: Total actual hours
- Summary card: Total HTC hours
- Summary card: Overall variance
- Summary card: Overall accuracy %
- Bar chart: Actual vs HTC by week (stacked or grouped bars)
- Line chart: Accuracy trend (4 weeks)

**Data source:** `hours-vs-htc-summary.md` + `hours-project-breakdown.csv`

---

### Dashboard 2: Resource Performance
**Purpose:** Track which resources are over/under estimate

**Visualizations:**
- Top 10 resources by variance (bar chart, sorted)
- Table: All resources with actual/HTC/variance
- Scatter plot: X=HTC, Y=Actual (points above line = overages)
- Heatmap: Resource × Week accuracy %

**Data source:** `hours-resource-breakdown.csv` + `history/resource_history.csv`

---

### Dashboard 3: Project Variance Trends
**Purpose:** See which projects are trending better/worse

**Visualizations:**
- Line chart: Accuracy % by week for top 5 projects
- Bar chart: Top 10 projects by absolute variance
- Table: Project performance ranking (accuracy %)
- Pie chart: Project distribution of total hours

**Data source:** `hours-project-breakdown.csv` + `history/project_history.csv`

---

## 🔍 Sample Analysis Using the Data

### Question 1: Which resources are consistently over-estimate?

**Steps:**
1. Open `hours-resource-breakdown.csv` in Excel
2. Sort by "Variance" descending (most negative = best estimators)
3. Look for negative variance (actual < HTC) across all weeks
4. Insight: These resources are precise planners

### Question 2: What's the trend in project accuracy?

**Steps:**
1. Open `history/project_history.csv` in Power BI
2. Create line chart: week_ending (X) vs accuracy_pct (Y)
3. Add project as legend (different line per project)
4. Insight: See if estimates improving or declining

### Question 3: Which week was most accurate?

**Steps:**
1. Open `hours-vs-htc-summary.md` or pivot table from CSV
2. Look at "Variance %" column
3. Closest to 0% is best estimate
4. Insight: Identify which week's methodology worked best

### Question 4: Are any projects consistently underestimated?

**Steps:**
1. Open `history/project_history.csv`
2. Filter for positive variance (actual > HTC)
3. Identify projects with consistent overage
4. Insight: These projects need larger estimates in future

---

## 🎯 Excel Formula Examples

Add these formulas to analyze your CSV data:

**Accuracy Score:**
```excel
=MIN(B2,C2)/MAX(B2,C2)*100
```
(Where B2=actual, C2=HTC)

**Variance Trend:**
```excel
=IF(D2>D1, "Improving", "Declining")
```
(Where D2=current week accuracy, D1=prior week)

**Top Variance Alert:**
```excel
=IF(ABS(E2)>1000, "FLAG - High Variance", "OK")
```
(Where E2=variance amount)

---

## 📱 Mobile & Sharing

**View reports on mobile:**
- Power BI mobile app (iOS/Android) — Read-only access
- Google Sheets — Full edit access
- OneDrive/SharePoint — Read-only

**Share with team:**
1. Place CSV files in shared SharePoint folder
2. Or email Power BI dashboard link
3. Or publish Excel workbook to web

---

## ⚠️ Data Interpretation Tips

| Variance | Meaning | Interpretation |
|---|---|---|
| Actual=HTC | Perfect estimate | Rare! Celebrate |
| Actual < HTC | Under-estimate | Good planning, budget saved |
| Actual > HTC | Over-estimate | Work took longer, budget at risk |
| Accuracy % ≈ 100 | Very close | Excellent forecasting |
| Accuracy % ≈ 50 | Off by factor of 2 | Significant drift, needs investigation |

---

## 🔄 Updated System Status

**What's Now Included:**
✅ CSV exports automatically generated each run  
✅ Markdown summary for quick review  
✅ Historical trending CSVs for week-over-week analysis  
✅ All data in standard formats (CSV = Excel/Power BI compatible)  

**How to Visualize:**
1. Open CSV in Excel/Power BI
2. Create charts/pivot tables
3. Set on schedule to auto-refresh weekly
4. Share dashboard with team

---

## 📞 Next Steps

1. **Run the system:** `python run_weekly_report.py --config config.json`
2. **Open outputs:** Check `output/` directory
3. **Try Excel pivot table:** Quick win for first visualization
4. **Consider Power BI:** If you need advanced interactivity
5. **Schedule recurring:** Automatic runs every Monday

---

**Your weekly automation is complete with full CSV export support!**  
**All outputs are ready for Excel, Power BI, Tableau, or any BI tool.**

Last Updated: April 13, 2026
