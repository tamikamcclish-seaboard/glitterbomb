# PLAN.md — AID Quarterly Metrics Generator

| Field        | Value                                     |
|--------------|-------------------------------------------|
| **Author**   | ⚡ Developer                              |
| **Status**   | Draft — Awaiting Approval                 |
| **Created**  | 2026-04-15                                |
| **Spec**     | [SPEC.md](SPEC.md)                        |
| **Platform** | [PLATFORM.md](PLATFORM.md)               |

---

## 1. Module Architecture

> ⚡ Developer

The monolithic `generate_metrics_ppt.py` (≈900 lines) is split into five Python modules, one config file, and one requirements file. All modules live in the project root alongside `template.pptx`.

```
metrics-generator/
├── generate_metrics_ppt.py   # Slimmed-down main() orchestrator (~120 lines)
├── config.py                 # Config loading & validation (~80 lines)
├── config.yaml               # External quarter/team/path configuration
├── constants.py              # Color tokens, font names (~30 lines)
├── data_loader.py            # All Excel reading & aggregation functions (~300 lines)
├── slides.py                 # All slide-building & presentation helpers (~400 lines)
├── requirements.txt          # Pinned dependencies
├── template.pptx             # Existing brand template (unchanged)
└── tests/
    ├── __init__.py
    ├── test_config.py
    ├── test_data_loader.py
    └── fixtures/             # Small Excel test files
        ├── Team_PPM.xlsx
        ├── Incident_Team.xlsx
        ├── SR_Team.xlsx
        ├── After_Hours.xlsx
        └── Services.xlsx
```

### Module Responsibilities

| Module | What it owns | What it does NOT own |
|--------|-------------|---------------------|
| `constants.py` | `RGBColor` tokens (`ACCENT_BLUE`, `ACCENT_RED`, etc.), `FONT_TITLE`, `FONT_BODY` | No business logic, no I/O |
| `config.py` | `load_config(path)`, `validate_config(cfg)`, config schema defaults | No Excel reading, no slide building |
| `data_loader.py` | All Excel-reading functions, helper utilities (`has_ticket_marker`, `normalize_person_name`, `owner_matches`, `combine_weekly_counts`), aggregation | No presentation logic, no config file I/O |
| `slides.py` | All slide-building functions, presentation shape helpers (`blank_slide`, `add_rect`, `add_text`, `add_kpi_card`, etc.) | No data loading, no config file I/O |
| `generate_metrics_ppt.py` | `main()` orchestrator: load config → load data → build slides → save output | No direct Excel reads, no shape manipulation |

---

## 2. Configuration Schema

> ⚡ Developer

**Format decision (resolves OQ1):** YAML via `PyYAML`. YAML is human-readable, supports comments (useful for documenting team rosters), and is approved per PLATFORM.md.

### `config.yaml` Structure

```yaml
# ─── Quarter Settings ───────────────────────
quarter:
  label: "Q2 2026"                      # Slide title text (F1)
  report_period: "April – June 2026"    # Subtitle on title slide (F1)
  start_date: "2026-04-01"              # Quarter start boundary (F1)
  end_date: "2026-06-30"               # Quarter end boundary — final week extends to this date (F1)
  first_week_boundary: "2025-03-25"     # Date of the Monday before Q start; used as the lower bound for week-1 bucketing (C7)

# ─── Paths ──────────────────────────────────
paths:
  source_dir: "L:\\EDW\\ETL_Metrics\\Spreadsheet_Sources\\AID Metrics Testing"  # (F3)
  template: "template.pptx"            # Relative to script dir (F4)
  output: "Quarterly_Metrics.pptx"      # Relative to script dir (F4)
  output_fallback: "Quarterly_Metrics_copy.pptx"  # Used when output is locked (F18)

# ─── Teams ──────────────────────────────────
teams:
  - key: "ETL"
    label: "ETL (Data Warehouse & Integrations)"
    ppm_members:
      - "Dow, Nate"
      - "Classen, Chris"
      - "Stout, Micha"
      - "Pulagam, Lavanya"
      - "Bista, bahadur"
      - "Dhole, Supriya"
    incident_teams:
      - "Data Warehouse"
      - "Integrations"
    sr_teams:
      - "Data Warehouse"
      - "Integrations"
    owner_filter: null
    extra_kpi: "after_hours"            # "after_hours" | "tpi" | null

  - key: "EDI"
    label: "EDI Team"
    ppm_members:
      - "Aluru, Rokesh"
      - "Roh, Patrick"
    incident_teams:
      - "EDI"
    sr_teams:
      - "EDI"
    owner_filter: null
    extra_kpi: "tpi"

  - key: "PP"
    label: "Power Platform"
    ppm_members:
      - "Hood, Alex"
    incident_teams:
      - "Power Platform"
    sr_teams:
      - "Power Platform"
    owner_filter: "Alex Hood"
    extra_kpi: null

  - key: "SP"
    label: "SharePoint"
    ppm_members:
      - "Hood, Alex"
    incident_teams:
      - "SharePoint"
    sr_teams:
      - "SharePoint"
    owner_filter: "Alex Hood"
    extra_kpi: null
```

### Config Defaults & Validation Rules

| Field | Default | Validation |
|-------|---------|------------|
| `quarter.label` | — (required) | Non-empty string |
| `quarter.report_period` | — (required) | Non-empty string |
| `quarter.start_date` | — (required) | Valid ISO date string (`YYYY-MM-DD`) |
| `quarter.end_date` | — (required) | Valid ISO date string, must be after `start_date` |
| `quarter.first_week_boundary` | — (required) | Valid ISO date string, must be before `start_date` |
| `paths.source_dir` | — (required) | Non-empty string; existence checked at runtime |
| `paths.template` | `"template.pptx"` | Resolved relative to script directory |
| `paths.output` | `"Quarterly_Metrics.pptx"` | Resolved relative to script directory |
| `paths.output_fallback` | `"Quarterly_Metrics_copy.pptx"` | Resolved relative to script directory |
| `teams` | — (required) | Non-empty list; each team must have `key`, `label`, `ppm_members`, `incident_teams`, `sr_teams` |
| `teams[].owner_filter` | `null` | Optional string |
| `teams[].extra_kpi` | `null` | One of `"after_hours"`, `"tpi"`, or `null` |

`config.py` exports:
- `load_config(path: str) -> dict` — reads YAML, applies defaults, returns dict.
- `validate_config(cfg: dict) -> None` — raises `SystemExit` with a clear message on validation failure.

---

## 3. Refactoring Strategy

> ⚡ Developer

### 3.1 Function-to-Module Mapping

Every function in the current monolith maps to exactly one target module:

| Current Function | Target Module | Signature Changes |
|-----------------|---------------|-------------------|
| Color tokens (`ACCENT_BLUE`, etc.) | `constants.py` | None — module-level constants |
| `FONT_TITLE`, `FONT_BODY` | `constants.py` | None |
| `load_weekly_hours(source_dir)` | `data_loader.py` | None — already accepts `source_dir` |
| `load_incident_counts(source_dir, week_labels)` | `data_loader.py` | **Add `first_week_boundary: datetime` and `quarter_end: datetime` parameters** to replace hardcoded `datetime(2025, 12, 22)` and `datetime(2026, 3, 31)` |
| `load_after_hours(source_dir, week_labels)` | `data_loader.py` | **Add `quarter_year: int` and `first_week_boundary: datetime` parameters** to replace hardcoded `2026` and `datetime(2025, 12, 22)` |
| `has_ticket_marker(text, markers)` | `data_loader.py` | None |
| `normalize_person_name(name)` | `data_loader.py` | None |
| `owner_matches(owner_value, expected_owner)` | `data_loader.py` | None |
| `load_service_request_counts(...)` | `data_loader.py` | **Add `first_week_boundary: datetime` and `quarter_end: datetime` parameters** to replace hardcoded dates |
| `combine_weekly_counts(*series_list)` | `data_loader.py` | None |
| `load_team_incident_counts(...)` | `data_loader.py` | **Add `first_week_boundary: datetime` and `quarter_end: datetime` parameters** |
| `load_team_resources(resource_totals, team_members)` | `data_loader.py` | None |
| `aggregate_team_hours(resource_totals, focus_tasks, team_members)` | `data_loader.py` | **Add `source_dir: str` parameter** — currently re-reads `Team_PPM.xlsx` with a hardcoded path (F3, SC5) |
| `load_services(source_dir)` | `data_loader.py` | None |
| `blank_slide(prs)` | `slides.py` | None |
| `remove_shape(shape)` | `slides.py` | None |
| `reset_template_slide(prs)` | `slides.py` | None |
| `add_rect(...)` | `slides.py` | None |
| `add_text(...)` | `slides.py` | None |
| `add_kpi_card(...)` | `slides.py` | None |
| `set_title_placeholder(slide, text)` | `slides.py` | None |
| `style_axis(axis, font_size)` | `slides.py` | None |
| `style_clustered_columns(chart, series_colors)` | `slides.py` | None |
| `build_title_slide(prs)` | `slides.py` | **Add `quarter_label: str`, `report_period: str` parameters** — currently hardcoded (F1, F6) |
| `build_summary_slide(...)` | `slides.py` | **Add `quarter_label: str` parameter** — currently hardcoded "Q1 2026" in subtitle text |
| `build_team_slide(...)` | `slides.py` | **Add `quarter_label: str` parameter** — currently hardcoded "Q1 2026" in subtitle text |
| `build_services_slide(prs, services, rate_headers)` | `slides.py` | **Add `quarter_label: str` parameter** — currently hardcoded "Q1 2026" in subtitle text |
| `_rating_color(val)` | `slides.py` | None (private helper) |
| `main()` | `generate_metrics_ppt.py` | Complete rewrite — config-driven orchestrator |

### 3.2 Eliminating Hardcoded Globals

| Hardcoded Value | Current Location | Resolution |
|----------------|------------------|------------|
| `SOURCE_DIR` (module-level) | `generate_metrics_ppt.py:56` | Read from `config.yaml` → `paths.source_dir` |
| `SOURCE_DIR` (inside `aggregate_team_hours()`) | `generate_metrics_ppt.py:313` | Accept `source_dir` as a function parameter; remove internal hardcoded path |
| `TEMPLATE_PATH`, `OUTPUT_PATH`, `LOCKED_OUTPUT_PATH` | `generate_metrics_ppt.py:59–61` | Read from `config.yaml` → `paths.*`, resolved relative to script dir |
| `ETL_PPM_MEMBERS`, `EDI_PPM_MEMBERS`, `SP_PP_PPM_MEMBERS` | `generate_metrics_ppt.py:44–47` | Read from `config.yaml` → `teams[].ppm_members` |
| `ETL_INC_TEAMS`, `EDI_INC_TEAMS`, `PP_INC_TEAMS`, `SP_INC_TEAMS` | `generate_metrics_ppt.py:50–53` | Read from `config.yaml` → `teams[].incident_teams` |
| `datetime(2025, 12, 22)` (first week boundary) | `load_incident_counts`, `load_after_hours`, `load_service_request_counts`, `load_team_incident_counts` | Read from `config.yaml` → `quarter.first_week_boundary`; passed as parameter |
| `datetime(2026, 3, 31)` (quarter end) | `load_incident_counts`, `load_service_request_counts`, `load_team_incident_counts` | Read from `config.yaml` → `quarter.end_date`; passed as parameter |
| `2026` (year filter in `load_after_hours`) | `load_after_hours` | Derive from `quarter.start_date` year; passed as parameter |
| `"Q1 2026"` (slide text strings) | `build_title_slide`, `build_summary_slide`, `build_team_slide`, `build_services_slide` | Read from `config.yaml` → `quarter.label`/`quarter.report_period`; passed as parameter |
| Team tuple list in `main()` | `generate_metrics_ppt.py:850–855` | Iterate `config.yaml` → `teams[]` dynamically |
| Per-team SR loading if/elif chain in `main()` | `generate_metrics_ppt.py:863–890` | Generalize: iterate `team.sr_teams`, combine counts; use `team.extra_kpi` to decide AH vs TPI |

### 3.3 Wiring `build_summary_slide()` into `main()`

The current `build_summary_slide()` function exists (line 500) but is **never called** in `main()`. The refactored `main()` will:

1. Build the title slide.
2. **Call `build_summary_slide()`** with the AID-wide aggregated data (fulfills F10, SC4).
3. Build per-team slides.
4. Build the services slide.

The summary slide uses the **overall** `focus_tasks`, `incident_counts`, `ah_counts`, `sr_counts`, and `me_counts` — all of which are already loaded in `main()` before the per-team loop. No additional data loading is required.

### 3.4 Generalizing Per-Team SR Loading

The current `main()` has a hardcoded if/elif chain per `team_key` to determine which SR filters to apply. This is replaced by config-driven logic:

```
for team in config["teams"]:
    # Load team hours
    team_hours = aggregate_team_hours(source_dir, resource_totals, focus_tasks, set(team["ppm_members"]))

    # Load team incidents
    team_incidents = load_team_incident_counts(
        source_dir, week_labels, set(team["incident_teams"]),
        owner_filter=team.get("owner_filter"),
        first_week_boundary=first_week_boundary,
        quarter_end=quarter_end
    )

    # Load team SRs — iterate sr_teams and combine
    sr_series = [
        load_service_request_counts(source_dir, week_labels,
            team_filter=st, owner_filter=team.get("owner_filter"),
            first_week_boundary=first_week_boundary, quarter_end=quarter_end)
        for st in team["sr_teams"]
    ]
    team_srs = combine_weekly_counts(*sr_series) if sr_series else [0] * len(week_labels)

    # Load team MEs — same iteration
    me_series = [
        load_service_request_counts(source_dir, week_labels,
            team_filter=st, owner_filter=team.get("owner_filter"),
            include_markers={"[ME]"},
            first_week_boundary=first_week_boundary, quarter_end=quarter_end)
        for st in team["sr_teams"]
    ]
    team_mes = combine_weekly_counts(*me_series) if me_series else [0] * len(week_labels)

    # Extra KPI (after_hours or tpi) — driven by config
    team_ah = ah_counts if team["extra_kpi"] == "after_hours" else None
    team_tpi = None
    if team["extra_kpi"] == "tpi":
        tpi_series = [
            load_service_request_counts(source_dir, week_labels,
                team_filter=st, owner_filter=team.get("owner_filter"),
                include_markers={"[TPI]"},
                first_week_boundary=first_week_boundary, quarter_end=quarter_end)
            for st in team["sr_teams"]
        ]
        team_tpi = combine_weekly_counts(*tpi_series) if tpi_series else [0] * len(week_labels)

    build_team_slide(prs, team["key"], team["label"], quarter_label,
                     week_labels, team_hours, team_incidents, team_srs, team_mes,
                     ah_counts=team_ah, tpi_counts=team_tpi)
```

This eliminates all per-team branching in `main()` and makes adding a new team a config-only change (SC1, SC2).

---

## 4. Dependency Flow

> ⚡ Developer

```
constants.py          (no imports from project modules)
    ↑
config.py             (no project imports; uses PyYAML + datetime)
    ↑
data_loader.py        (imports: constants — none needed currently;
                       pure functions, no project imports except utilities within itself)
    ↑
slides.py             (imports: constants)
    ↑
generate_metrics_ppt.py  (imports: config, data_loader, slides, constants)
```

### Import Rules

| Module | May Import | Must NOT Import |
|--------|-----------|----------------|
| `constants.py` | stdlib only | anything in this project |
| `config.py` | `yaml`, `datetime`, `os`, `sys` | `data_loader`, `slides`, `constants` |
| `data_loader.py` | `openpyxl`, `datetime`, `os` | `slides`, `config`, `constants` |
| `slides.py` | `pptx.*`, `constants` | `data_loader`, `config` |
| `generate_metrics_ppt.py` | `config`, `data_loader`, `slides`, `constants`, `pptx.Presentation`, `os`, `sys`, `datetime` | — (top-level wiring) |

### Key Principle

Each module depends only on modules "below" it in the stack. No circular dependencies. `data_loader.py` and `slides.py` are siblings that never import each other — `main()` is the only place that connects data to slides.

---

## 5. Error Handling Strategy

> ⚡ Developer

### F17 — Missing or Unreadable Source File

**Approach:** Wrap each `openpyxl.load_workbook()` call in `data_loader.py` with a try/except that catches `FileNotFoundError` and `PermissionError` (locked/unreadable file).

**Implementation pattern:**

```python
def _load_workbook(path: str, label: str):
    """Load an Excel workbook with user-friendly error handling."""
    try:
        return openpyxl.load_workbook(path)
    except FileNotFoundError:
        print(f"Error: Required file not found — {path}", file=sys.stderr)
        sys.exit(1)
    except PermissionError:
        print(f"Error: Cannot read file (locked or no permission) — {path}", file=sys.stderr)
        sys.exit(1)
```

Each public `load_*` function calls `_load_workbook()` instead of `openpyxl.load_workbook()` directly. This ensures:
- **One error message per failure** — not a Python traceback (SC8).
- **Non-zero exit code** — `sys.exit(1)` for scripting/automation detection.
- **File identification** — the error message names the file that failed.

### F18 — Locked Output File

**Approach:** Preserve the existing `PermissionError` fallback pattern in `main()`:

```python
try:
    prs.save(output_path)
    saved_path = output_path
except PermissionError:
    prs.save(fallback_path)
    saved_path = fallback_path
    print(f"\nPrimary output file is locked; saved copy to: {fallback_path}")
```

Both `output_path` and `fallback_path` come from `config.yaml` → `paths.output` and `paths.output_fallback`, resolved relative to the script directory.

### Config Validation Errors

`config.py:validate_config()` prints a specific message and calls `sys.exit(1)` if:
- Required fields are missing (`quarter.label`, `quarter.start_date`, etc.)
- Date strings are not parseable as `YYYY-MM-DD`
- `end_date` is not after `start_date`
- `teams` list is empty
- A team is missing required keys (`key`, `label`, `ppm_members`, `incident_teams`, `sr_teams`)
- `extra_kpi` value is not one of `"after_hours"`, `"tpi"`, or `null`

---

## 6. Testing Strategy

> 🧪 Tester

### What Gets Tested

| Category | Functions | Priority |
|----------|----------|----------|
| **Config validation** | `load_config()`, `validate_config()` | High — prevents silent misconfig |
| **Data loading** | `load_weekly_hours()`, `load_incident_counts()`, `load_after_hours()`, `load_service_request_counts()`, `load_team_incident_counts()`, `load_services()` | High — core correctness |
| **Aggregation** | `aggregate_team_hours()`, `combine_weekly_counts()` | High — drives KPI values |
| **Utilities** | `has_ticket_marker()`, `normalize_person_name()`, `owner_matches()` | Medium — logic correctness |
| **Error handling** | Missing file → clean exit, locked output → fallback save | Medium — user experience |

### What Does NOT Get Unit Tested

| Category | Rationale |
|----------|-----------|
| Slide building functions (`build_title_slide`, etc.) | These produce `python-pptx` objects with precise pixel positioning. Asserting on shape coordinates is brittle and does not validate visual correctness. Visual parity (SC3) is verified manually. |
| `constants.py` | Static values — no logic to test. |

### Test File Structure

```
tests/
├── __init__.py
├── test_config.py           # Config loading, validation, defaults, error cases
├── test_data_loader.py      # Data loading, aggregation, utility functions
└── fixtures/
    ├── Team_PPM.xlsx         # 3 resources, 3 weeks, known values
    ├── Incident_Team.xlsx    # 5 incidents across 3 weeks
    ├── SR_Team.xlsx          # 4 SRs with [ME] and [TPI] markers
    ├── After_Hours.xlsx      # 3 escalations in quarter
    └── Services.xlsx         # 2 vendors with known G/Y/R ratings
```

### Test Data Approach

**Small fixture Excel files** created with `openpyxl` in a one-time setup script (`tests/create_fixtures.py`), containing minimal but representative data with known expected values. This avoids mocking `openpyxl` internals and tests the actual Excel parsing paths.

Fixture files are committed to the repository so tests run without external data dependencies.

### Test Cases — `test_config.py`

| Test | Assertion |
|------|-----------|
| Valid config loads without error | `load_config()` returns dict with all expected keys |
| Missing required field raises SystemExit | `validate_config()` calls `sys.exit(1)` |
| Invalid date format raises SystemExit | `validate_config()` calls `sys.exit(1)` |
| `end_date` before `start_date` raises SystemExit | `validate_config()` calls `sys.exit(1)` |
| Default paths applied when omitted | `template` defaults to `"template.pptx"` |
| Invalid `extra_kpi` value raises SystemExit | `validate_config()` calls `sys.exit(1)` |
| Empty teams list raises SystemExit | `validate_config()` calls `sys.exit(1)` |

### Test Cases — `test_data_loader.py`

| Test | Assertion |
|------|-----------|
| `load_weekly_hours()` returns correct week count | `len(week_labels) == 3` (fixture has 3 weeks) |
| `load_weekly_hours()` sums hours correctly | `focus_tasks["Incidents"]` matches expected per-week values |
| `load_weekly_hours()` identifies resource totals | `resource_totals` contains expected resource names |
| `load_incident_counts()` buckets into correct weeks | Incident on week-2 date appears in index 1 |
| `load_incident_counts()` respects final week boundary | Incident after last week label but before `quarter_end` lands in final bucket |
| `load_service_request_counts()` excludes `[ME]`/`[TPI]` by default | SR with `[ME]` marker not counted in base SR count |
| `load_service_request_counts()` includes `[ME]` when requested | `include_markers={"[ME]"}` counts only marked SRs |
| `load_service_request_counts()` filters by team | Only SRs matching `team_filter` counted |
| `load_service_request_counts()` filters by owner | Only SRs matching `owner_filter` counted |
| `load_after_hours()` filters by quarter year | Escalation outside quarter year not counted |
| `load_team_incident_counts()` filters by team names | Only incidents matching `team_names` set counted |
| `load_team_incident_counts()` filters by owner | Owner filter correctly applied |
| `aggregate_team_hours()` sums per-task hours for team members only | Non-team-member rows excluded |
| `combine_weekly_counts()` sums element-wise | `[1,2,3]` + `[4,5,6]` = `[5,7,9]` |
| `has_ticket_marker()` finds marker in text | `"[ME] Fix widget"` → `True` |
| `has_ticket_marker()` returns False when absent | `"Fix widget"` → `False` |
| `normalize_person_name()` normalizes `"Last, First"` | `"Dow, Nate"` → `"nate dow"` |
| `owner_matches()` cross-format match | `"Hood, Alex"` matches `"Alex Hood"` |
| `load_services()` returns correct vendor count | Fixture has 2 vendors → `len(services) == 2` |
| `load_services()` parses G/Y/R ratings | Known vendor's `overall` == `"G"` |
| Missing file raises SystemExit | `load_weekly_hours("nonexistent/")` → `sys.exit(1)` |

### Visual Parity Verification (SC3)

Visual parity is verified **manually**, not through automated pixel tests:

1. Run the refactored tool against Q1 2026 source data.
2. Open the output alongside the baseline output from the pre-refactor tool.
3. Compare each slide side-by-side for layout, colors, font sizes, chart formatting, and KPI values.
4. Document any differences. Zero visual differences = pass.

This is a one-time verification step during the refactoring acceptance, not a repeatable automated test.

---

## 7. Migration Plan

> ⚡ Developer

Step-by-step migration from the current single-file structure to the modular structure. Each step produces a working tool — no broken intermediate states.

### Step 1: Create `constants.py`

**What:** Extract all `RGBColor` tokens and `FONT_*` constants into `constants.py`.

**Files created:** `constants.py`
**Files modified:** `generate_metrics_ppt.py` — replace inline color/font definitions with `from constants import *`

**Verification:** Run the tool. Output is identical.

### Step 2: Create `config.py` and `config.yaml`

**What:** Create `config.py` with `load_config()` and `validate_config()`. Create `config.yaml` with Q1 2026 values matching the current hardcoded state.

**Files created:** `config.py`, `config.yaml`
**Files modified:** None yet — `main()` still uses hardcoded values at this step.

**Verification:** Unit tests for `config.py` pass.

### Step 3: Create `data_loader.py`

**What:** Move all data-loading functions to `data_loader.py`. Add `first_week_boundary`, `quarter_end`, and `source_dir` parameters where needed. Fix `aggregate_team_hours()` to accept `source_dir` instead of hardcoding it.

**Files created:** `data_loader.py`
**Files modified:** `generate_metrics_ppt.py` — replace inline data functions with `from data_loader import *`

**Verification:** Run the tool. Output is identical. `grep -r "L:\\\\EDW" *.py` returns zero matches in `data_loader.py` (SC5 partial).

### Step 4: Create `slides.py`

**What:** Move all slide-building and presentation-helper functions to `slides.py`. Add `quarter_label` parameter to `build_title_slide()`, `build_summary_slide()`, `build_team_slide()`, and `build_services_slide()`.

**Files created:** `slides.py`
**Files modified:** `generate_metrics_ppt.py` — replace inline slide functions with `from slides import *`

**Verification:** Run the tool. Output is identical.

### Step 5: Wire config into `main()`

**What:** Rewrite `main()` to: (a) load config from `config.yaml`, (b) use config values for all paths, dates, and team definitions, (c) replace the hardcoded team if/elif chain with config-driven iteration, (d) call `build_summary_slide()` between title slide and team slides.

**Files modified:** `generate_metrics_ppt.py`

**Verification:**
- Run the tool with `config.yaml` set to Q1 2026 values. Output includes the summary slide and is otherwise identical to baseline (SC3, SC4).
- `grep -r "L:\\\\EDW" *.py` returns zero matches (SC5).
- Edit `config.yaml` to change `quarter.label` to `"Q2 2026"` — tool runs without Python edits (SC1).
- Add a dummy team to `config.yaml` — tool runs without Python edits (SC2).

### Step 6: Add error handling

**What:** Add `_load_workbook()` wrapper in `data_loader.py`. Add config validation in `config.py`. Test with a deliberately missing file.

**Files modified:** `data_loader.py`, `config.py`

**Verification:** Remove one source file, run the tool. Get a clear error message, non-zero exit code, no traceback (SC8).

### Step 7: Create `requirements.txt`

**What:** Pin current dependencies.

```
openpyxl>=3.1.0
python-pptx>=0.6.21
PyYAML>=6.0
```

**Files created:** `requirements.txt`

### Step 8: Write tests

**What:** 🧪 Tester creates fixture Excel files, `test_config.py`, and `test_data_loader.py` per Section 6.

**Verification:** `pytest tests/` passes (SC7).

### Step 9: Final visual parity check

**What:** Run refactored tool against Q1 2026 data. Compare output slide-by-slide against the baseline deck generated by the pre-refactor monolith.

**Verification:** Zero visual differences (SC3).

---

## Open Questions Resolution

> ⚡ Developer

| # | Question | Resolution |
|---|----------|------------|
| OQ1 | Config format (YAML, TOML, JSON)? | **YAML** — approved per PLATFORM.md. Human-readable, supports comments, lightweight `PyYAML` dependency. |
| OQ2 | Summary slide: hours + tickets or tickets only? | **Both** — the existing `build_summary_slide()` implementation already renders both hours charts and ticket volume charts. Preserve this behavior. |
| OQ3 | Plans to add new teams? | **Not blocking** — the config-driven team iteration handles any number of teams without code changes. The config schema supports the pattern. |
