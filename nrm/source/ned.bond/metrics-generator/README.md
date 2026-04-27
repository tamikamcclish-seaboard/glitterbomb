# AID Quarterly Metrics Generator

Python CLI tool that reads Excel-based operational data and generates a branded PowerPoint presentation summarizing quarterly team performance for the AID (Applications, Integration & Data) department at Seaboard Foods.

## Quick Start

```bash
pip install -r requirements.txt
python generate_metrics_ppt.py
```

## Configuration

Edit `config.yaml` to set the quarter, team rosters, and file paths — no code changes needed between quarters.

```yaml
quarter:
  label: "Q2 2026"
  report_period: "April – June 2026"
  start_date: "2026-04-01"
  end_date: "2026-06-30"
  first_week_boundary: "2026-03-23"
```

## Project Structure

| File | Purpose |
|------|---------|
| `generate_metrics_ppt.py` | Main orchestrator — config → data → slides → output |
| `config.py` | Loads and validates `config.yaml` |
| `config.yaml` | Quarter, team rosters, file paths |
| `constants.py` | Brand color tokens and font constants |
| `data_loader.py` | Excel reading and data aggregation |
| `slides.py` | PowerPoint slide building |
| `template.pptx` | Seaboard Foods brand template |
| `requirements.txt` | Python dependencies |

## Data Sources

All source Excel files are expected in the directory specified by `paths.source_dir` in `config.yaml`:

- `Team_PPM.xlsx` — Weekly resource hours by person/project/task
- `Incident_Team.xlsx` — Incidents with resolution dates and team assignments
- `SR_Team.xlsx` — Service requests with markers ([ME], [TPI])
- `After Hours Support Escalation Tracker.xlsx` — After-hours escalations
- `Services.xlsx` — Vendor/service health scorecard (G/Y/R)

## Output

Generates `Quarterly_Metrics.pptx` containing:
- Title slide
- AID-wide summary (KPI cards + charts)
- Per-team slides (ETL, EDI, Power Platform, SharePoint)
- Services/vendor health scorecard

## Tests

```bash
pytest tests/ -v
```

26 unit tests covering config validation and data loading functions.

## Adding a New Quarter

1. Update source Excel files with new quarter data
2. Edit `config.yaml`: change `quarter.*` dates and label
3. Run `python generate_metrics_ppt.py`

## Adding a New Team

Add a team entry to `config.yaml`:

```yaml
teams:
  - key: "NEW"
    label: "New Team"
    ppm_members: ["Last, First"]
    incident_teams: ["Team Name"]
    sr_teams: ["Team Name"]
    owner_filter: null
    extra_kpi: null  # "after_hours", "tpi", or null
```
