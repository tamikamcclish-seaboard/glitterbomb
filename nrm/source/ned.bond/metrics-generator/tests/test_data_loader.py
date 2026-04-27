"""Unit tests for data_loader.py — loading, aggregation, and utility functions."""

import os
import sys
import pytest
from datetime import datetime

# Ensure the project root is importable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from data_loader import (
    load_weekly_hours,
    load_incident_counts,
    load_after_hours,
    load_service_request_counts,
    load_team_incident_counts,
    load_services,
    aggregate_team_hours,
    combine_weekly_counts,
    has_ticket_marker,
    normalize_person_name,
    owner_matches,
)

# ---------------------------------------------------------------------------
# Shared test constants
# ---------------------------------------------------------------------------

FIXTURES_DIR = os.path.join(os.path.dirname(__file__), "fixtures")
WEEK_LABELS = ["01/06/2026", "01/13/2026", "01/20/2026"]
FIRST_WEEK_BOUNDARY = datetime(2025, 12, 22)
QUARTER_END = datetime(2026, 3, 31)


# ---------------------------------------------------------------------------
# 1. load_weekly_hours — week count
# ---------------------------------------------------------------------------

def test_load_weekly_hours_week_count():
    """Fixture has 3 week-label columns → len(week_labels) == 3."""
    week_labels, _, _, _ = load_weekly_hours(FIXTURES_DIR)
    assert len(week_labels) == 3


# ---------------------------------------------------------------------------
# 2. load_weekly_hours — focus task aggregation
# ---------------------------------------------------------------------------

def test_load_weekly_hours_focus_tasks():
    """Incidents sums Alice (5,8,3) + Bob (4,6,5) = [9, 14, 8]."""
    week_labels, _, _, focus_tasks = load_weekly_hours(FIXTURES_DIR)
    assert focus_tasks["Incidents"][:len(week_labels)] == [9.0, 14.0, 8.0]


# ---------------------------------------------------------------------------
# 3. load_weekly_hours — resource totals
# ---------------------------------------------------------------------------

def test_load_weekly_hours_resource_totals():
    """Both Alice Smith and Bob Jones appear as resource-total rows."""
    _, _, resource_totals, _ = load_weekly_hours(FIXTURES_DIR)
    assert "Alice Smith" in resource_totals
    assert "Bob Jones" in resource_totals


# ---------------------------------------------------------------------------
# 4. load_incident_counts — total per week
# ---------------------------------------------------------------------------

def test_load_incident_counts_per_week():
    """5 incidents distributed across 3 weeks."""
    counts, rows = load_incident_counts(
        FIXTURES_DIR, WEEK_LABELS,
        first_week_boundary=FIRST_WEEK_BOUNDARY,
        quarter_end=QUARTER_END,
    )
    assert sum(counts) == 5
    assert len(counts) == 3


# ---------------------------------------------------------------------------
# 5. load_incident_counts — final week boundary extension
# ---------------------------------------------------------------------------

def test_load_incident_counts_final_week_boundary():
    """Incidents after last week label but before quarter_end land in final bucket."""
    counts, _ = load_incident_counts(
        FIXTURES_DIR, WEEK_LABELS,
        first_week_boundary=FIRST_WEEK_BOUNDARY,
        quarter_end=QUARTER_END,
    )
    # Two incidents (Jan 15, Jan 18) fall after 01/13 but before quarter end
    assert counts[2] == 2


# ---------------------------------------------------------------------------
# 6. load_service_request_counts — excludes [ME]/[TPI] by default
# ---------------------------------------------------------------------------

def test_load_service_request_counts_excludes_markers():
    """Base SR count excludes rows with [ME] and [TPI] markers → 2."""
    counts = load_service_request_counts(
        FIXTURES_DIR, WEEK_LABELS,
        first_week_boundary=FIRST_WEEK_BOUNDARY,
        quarter_end=QUARTER_END,
    )
    assert sum(counts) == 2


# ---------------------------------------------------------------------------
# 7. load_service_request_counts — include [ME] only
# ---------------------------------------------------------------------------

def test_load_service_request_counts_include_me():
    """include_markers={'[ME]'} returns only the 1 ME-tagged SR."""
    counts = load_service_request_counts(
        FIXTURES_DIR, WEEK_LABELS,
        first_week_boundary=FIRST_WEEK_BOUNDARY,
        quarter_end=QUARTER_END,
        include_markers={"[ME]"},
    )
    assert sum(counts) == 1


# ---------------------------------------------------------------------------
# 8. load_service_request_counts — filter by team
# ---------------------------------------------------------------------------

def test_load_service_request_counts_filter_by_team():
    """team_filter='Data Warehouse' reduces base count from 2 to 1."""
    counts = load_service_request_counts(
        FIXTURES_DIR, WEEK_LABELS,
        first_week_boundary=FIRST_WEEK_BOUNDARY,
        quarter_end=QUARTER_END,
        team_filter="Data Warehouse",
    )
    assert sum(counts) == 1


# ---------------------------------------------------------------------------
# 9. load_service_request_counts — filter by owner
# ---------------------------------------------------------------------------

def test_load_service_request_counts_filter_by_owner():
    """owner_filter='Alex Hood' returns only Alex's 1 base SR."""
    counts = load_service_request_counts(
        FIXTURES_DIR, WEEK_LABELS,
        first_week_boundary=FIRST_WEEK_BOUNDARY,
        quarter_end=QUARTER_END,
        owner_filter="Alex Hood",
    )
    assert sum(counts) == 1


# ---------------------------------------------------------------------------
# 10. load_after_hours — excludes prior year
# ---------------------------------------------------------------------------

def test_load_after_hours_excludes_prior_year():
    """The 2025 row is filtered out → count = 2."""
    counts, rows = load_after_hours(
        FIXTURES_DIR, WEEK_LABELS,
        quarter_year=2026,
        first_week_boundary=FIRST_WEEK_BOUNDARY,
    )
    assert sum(counts) == 2


# ---------------------------------------------------------------------------
# 11. load_team_incident_counts — filters by team
# ---------------------------------------------------------------------------

def test_load_team_incident_counts_filters_team():
    """team_names={'Data Warehouse'} → 3 incidents (rows 1, 2, 5)."""
    counts = load_team_incident_counts(
        FIXTURES_DIR, WEEK_LABELS,
        team_names={"Data Warehouse"},
        first_week_boundary=FIRST_WEEK_BOUNDARY,
        quarter_end=QUARTER_END,
    )
    assert sum(counts) == 3


# ---------------------------------------------------------------------------
# 12. load_team_incident_counts — filters by owner
# ---------------------------------------------------------------------------

def test_load_team_incident_counts_filters_owner():
    """owner_filter='Alice Smith' across all teams → only Alice's 3 incidents."""
    counts = load_team_incident_counts(
        FIXTURES_DIR, WEEK_LABELS,
        team_names={"Data Warehouse", "EDI", "Power Platform"},
        first_week_boundary=FIRST_WEEK_BOUNDARY,
        quarter_end=QUARTER_END,
        owner_filter="Alice Smith",
    )
    assert sum(counts) == 3


# ---------------------------------------------------------------------------
# 13. combine_weekly_counts — element-wise sum
# ---------------------------------------------------------------------------

def test_combine_weekly_counts():
    """[1,2,3] + [4,5,6] = [5,7,9]."""
    assert combine_weekly_counts([1, 2, 3], [4, 5, 6]) == [5, 7, 9]


# ---------------------------------------------------------------------------
# 14. has_ticket_marker — detection
# ---------------------------------------------------------------------------

def test_has_ticket_marker():
    """'[ME] Fix' with {'[ME]'} → True; 'Fix' → False."""
    assert has_ticket_marker("[ME] Fix", {"[ME]"}) is True
    assert has_ticket_marker("Fix", {"[ME]"}) is False


# ---------------------------------------------------------------------------
# 15. normalize_person_name — Last, First → first last
# ---------------------------------------------------------------------------

def test_normalize_person_name():
    """'Dow, Nate' → 'nate dow'."""
    assert normalize_person_name("Dow, Nate") == "nate dow"


# ---------------------------------------------------------------------------
# 16. owner_matches — cross-format comparison
# ---------------------------------------------------------------------------

def test_owner_matches_cross_format():
    """'Hood, Alex' matches 'Alex Hood'."""
    assert owner_matches("Hood, Alex", "Alex Hood") is True


# ---------------------------------------------------------------------------
# 17. load_services — vendor count
# ---------------------------------------------------------------------------

def test_load_services_vendor_count():
    """Fixture has 2 vendors → len(services) == 2."""
    services, _ = load_services(FIXTURES_DIR)
    assert len(services) == 2


# ---------------------------------------------------------------------------
# 18. load_services — rating values
# ---------------------------------------------------------------------------

def test_load_services_ratings():
    """First vendor (Acme Corp) has overall rating 'G'."""
    services, _ = load_services(FIXTURES_DIR)
    assert services[0]["overall"] == "G"


# ---------------------------------------------------------------------------
# 19. Missing file raises SystemExit
# ---------------------------------------------------------------------------

def test_missing_file_raises_exit():
    """load_weekly_hours with nonexistent dir → SystemExit."""
    with pytest.raises(SystemExit):
        load_weekly_hours("nonexistent/")
