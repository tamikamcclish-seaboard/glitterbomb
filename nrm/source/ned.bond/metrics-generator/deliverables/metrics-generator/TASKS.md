# AID Quarterly Metrics Generator — Tasks

> **Status:** In Progress
> **Spec:** [SPEC.md](SPEC.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Date:** 2026-04-15
> **Approved by:** —

---

## Progress

- **Total:** 14
- **Complete:** 0 ✅
- **In Progress:** 0 🔄
- **Blocked:** 0 🚫
- **Remaining:** 14 ⬜

---

## Milestone 1 — Module Extraction (Constants + Config)

> Extract design constants and create config loading infrastructure. Establishes the foundation all other modules depend on.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ⚡ Developer | Create `constants.py` with all `RGBColor` tokens and font constants; update `generate_metrics_ppt.py` imports. | `from constants import ACCENT_BLUE` works; tool produces identical output. | ⬜ |
| 2 | ⚡ Developer | Create `config.py` with `load_config()` and `validate_config()`; create `config.yaml` with Q1 2026 values. | `load_config("config.yaml")` returns valid dict; validation rejects missing required fields. | ⬜ |
| 3 | ⚡ Developer | Create `requirements.txt` with pinned dependencies (`openpyxl`, `python-pptx`, `PyYAML`, `pytest`). | `pip install -r requirements.txt` succeeds. | ⬜ |
| 4 | 🧪 Tester | Write `tests/test_config.py` with 7 test cases per PLAN Section 6. | `pytest tests/test_config.py` passes. | ⬜ |

---

## Milestone 2 — Data Layer Extraction

> Move all data-loading and aggregation functions to `data_loader.py`. Eliminate hardcoded paths and dates.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 5 | ⚡ Developer | Create `data_loader.py` with all data-loading functions; add `_load_workbook()` error wrapper; parameterize `first_week_boundary`, `quarter_end`, `source_dir` per PLAN Section 3.1. Fix `aggregate_team_hours()` hardcoded `SOURCE_DIR`. | `from data_loader import load_weekly_hours` works; `grep -r "L:\\\\EDW" data_loader.py` returns 0 matches; tool produces identical output. | ⬜ |
| 6 | 🧪 Tester | Create fixture Excel files and write `tests/test_data_loader.py` with 14+ test cases per PLAN Section 6 (including missing file error test). | `pytest tests/test_data_loader.py` passes. | ⬜ |
| 7 | 🧪 Tester | Milestone 2 full suite verification. | `pytest tests/` 100% pass, zero regressions from Milestone 1 tests. | ⬜ |

---

## Milestone 3 — Slides Layer Extraction

> Move all slide-building functions to `slides.py`. Add `quarter_label` parameter.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 8 | ⚡ Developer | Create `slides.py` with all slide-building and presentation helper functions; add `quarter_label` parameter to build functions per PLAN Section 3.1. | `from slides import build_title_slide` works; tool produces identical output. | ⬜ |

---

## Milestone 4 — Main Orchestrator Rewrite

> Rewrite `main()` to be config-driven. Wire summary slide. Eliminate all hardcoded team branching.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 9 | ⚡ Developer | Rewrite `generate_metrics_ppt.py` `main()` to: load config, use config values for all paths/dates/teams, replace if/elif team chain with config-driven iteration, call `build_summary_slide()` between title and team slides. | Config-driven execution, summary slide present, `grep -r "L:\\\\EDW" *.py` returns 0 matches, changing `config.yaml` quarter label produces correct output without code edits. | ⬜ |
| 10 | 🧪 Tester | Milestone 4 full suite verification. | `pytest tests/` 100% pass; tool output with Q1 2026 config visually matches baseline. | ⬜ |

---

## Milestone 5 — Quality & Release

> Final testing, security audit, and documentation.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 11 | ⚡ Developer | Add error handling for config validation at startup (missing fields, invalid dates, empty teams). | Running with invalid `config.yaml` prints clear error and exits with non-zero code, no stack trace. | ⬜ |
| 12 | 🧪 Tester | Pre-release full suite verification. | `pytest tests/` 100% pass, all success criteria SC1–SC8 verified. | ⬜ |
| 13 | 🛡️ Auditor | Security audit: OWASP validation, dependency vulnerability scan, file path injection review. | `AUDIT.md` produced with 0 Critical/High findings. | ⬜ |
| 14 | 🚀 Release Manager | Final commit and push to dev. | All files committed and pushed to dev with `AUDIT.md`. | ⬜ |

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ⬜ | Not started |
| 🔄 | In progress |
| ✅ | Complete |
| 🚫 | Blocked |

---

## Blocker Log

| Task # | Blocker Description | Raised | Resolved |
|--------|---------------------|--------|----------|
| — | — | — | — |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-15 | 📌 Project Manager | Initial task breakdown |
