"""
Data Loading & Aggregation Functions
Reads Excel source files and returns structured data for slide generation.
No imports from constants, config, or slides — this module is independent.
"""

import openpyxl
from datetime import datetime
import os
import sys


# ─────────────────────────────────────────────
# PRIVATE HELPERS
# ─────────────────────────────────────────────

def _load_workbook(path, label):
    """Load an Excel workbook with user-friendly error handling."""
    try:
        return openpyxl.load_workbook(path)
    except FileNotFoundError:
        print(f"Error: Required file not found — {path}", file=sys.stderr)
        sys.exit(1)
    except PermissionError:
        print(f"Error: Cannot read file (locked or no permission) — {path}", file=sys.stderr)
        sys.exit(1)


# ─────────────────────────────────────────────
# UTILITY FUNCTIONS
# ─────────────────────────────────────────────

def has_ticket_marker(text, markers):
    """Return True when any ticket marker exists in the supplied text."""
    return any(marker in text for marker in markers)


def normalize_person_name(name):
    """Normalize person names so 'Last, First' and 'First Last' compare equally."""
    raw_name = str(name or "").strip().lower()
    if not raw_name:
        return ""

    if "," in raw_name:
        last_name, first_name = [part.strip() for part in raw_name.split(",", 1)]
        raw_name = f"{first_name} {last_name}"

    return " ".join(raw_name.split())


def owner_matches(owner_value, expected_owner):
    """Return True when owner values refer to the same person."""
    return normalize_person_name(owner_value) == normalize_person_name(expected_owner)


def combine_weekly_counts(*series_list):
    """Sum weekly count series element-by-element."""
    return [sum(weekly_counts) for weekly_counts in zip(*series_list)]


# ─────────────────────────────────────────────
# DATA LOADING FUNCTIONS
# ─────────────────────────────────────────────

def load_weekly_hours(source_dir):
    """Load weekly actual hours from Team_PPM.xlsx.
    Returns team totals, resource totals, and weekly totals for selected support tasks.
    """
    path = os.path.join(source_dir, "Team_PPM.xlsx")
    wb = _load_workbook(path, "Team_PPM.xlsx")
    ws = wb["Data"]
    rows = list(ws.iter_rows(values_only=True))

    header = rows[0]        # week end dates (cols 4–17), Total col 18
    week_labels = [str(w) for w in header[4:18]]
    focus_tasks = {
        "Incidents": [0.0] * 14,
        "Minor Enhancements": [0.0] * 14,
        "Service Requests": [0.0] * 14,
    }

    resource_totals = {}
    for row in rows[2:]:    # skip 2 header rows
        resource, project, task = row[0], row[1], row[2]
        if (resource
                and (project == "" or project is None)
                and (task == "" or task is None)):
            resource_totals[resource] = [h or 0 for h in row[4:18]]

        task_name = (task or "").strip()
        if task_name in focus_tasks:
            week_values = [float(h) if h not in (None, "") else 0.0 for h in row[4:18]]
            for i, hours in enumerate(week_values):
                focus_tasks[task_name][i] += hours

    week_totals = [0.0] * 14
    for hours in resource_totals.values():
        for i, h in enumerate(hours):
            week_totals[i] += h

    return week_labels, week_totals, resource_totals, focus_tasks


def load_incident_counts(source_dir, week_labels, first_week_boundary, quarter_end):
    """Count incidents per week (bucketed by Resolved On date)."""
    path = os.path.join(source_dir, "Incident_Team.xlsx")
    wb = _load_workbook(path, "Incident_Team.xlsx")
    ws = wb["Data"]
    rows = list(ws.iter_rows(values_only=True))

    week_dates = [datetime.strptime(w, "%m/%d/%Y") for w in week_labels]
    incident_counts = [0] * len(week_labels)
    incident_rows = []

    for row in rows[1:]:    # skip header
        resolved = row[16]  # "Resolved On" column
        if isinstance(resolved, datetime):
            for i, wd in enumerate(week_dates):
                start = week_dates[i - 1] if i > 0 else first_week_boundary
                # For the final week, extend through quarter end to capture full quarter
                final_boundary = quarter_end if i == len(week_dates) - 1 else wd
                if start.date() < resolved.date() <= final_boundary.date():
                    incident_counts[i] += 1
                    incident_rows.append(row)
                    break

    return incident_counts, incident_rows


def load_after_hours(source_dir, week_labels, quarter_year, first_week_boundary):
    """Count after-hours escalations per week."""
    path = os.path.join(source_dir, "After Hours Support Escalation Tracker.xlsx")
    wb = _load_workbook(path, "After Hours Support Escalation Tracker.xlsx")
    ws = wb["Escalations"]
    rows = list(ws.iter_rows(values_only=True))

    week_dates = [datetime.strptime(w, "%m/%d/%Y") for w in week_labels]
    ah_counts = [0] * len(week_labels)
    ah_rows = []

    for row in rows[1:]:
        date = row[0]
        if not isinstance(date, datetime):
            continue
        if date.year < quarter_year:
            continue
        for i, wd in enumerate(week_dates):
            start = week_dates[i - 1] if i > 0 else first_week_boundary
            if start < date <= wd:
                ah_counts[i] += 1
                ah_rows.append(row)
                break

    return ah_counts, ah_rows


def load_service_request_counts(
    source_dir,
    week_labels,
    first_week_boundary,
    quarter_end,
    team_filter=None,
    owner_filter=None,
    include_markers=None,
    exclude_markers=None,
):
    """Count service requests per week (bucketed by Fulfilled On date).
    Optionally include only rows with specific markers, or exclude rows with markers.
    If team_filter is provided, only count SRs for that team.
    If owner_filter is provided, only count SRs assigned to that owner.
    """
    path = os.path.join(source_dir, "SR_Team.xlsx")
    wb = _load_workbook(path, "SR_Team.xlsx")
    ws = wb["Data"]
    rows = list(ws.iter_rows(values_only=True))

    week_dates = [datetime.strptime(w, "%m/%d/%Y") for w in week_labels]
    sr_counts = [0] * len(week_labels)
    if exclude_markers is None and not include_markers:
        exclude_markers = {"[ME]", "[TPI]"}

    for row in rows[1:]:    # skip header
        fulfilled = row[12] # "Fulfilled On" column
        team = row[9]       # "Team" column
        summary = str(row[1] or "")  # "Summary" column
        description = str(row[15] or "")  # "Description" column
        owner = str(row[10] or "") if len(row) > 10 else ""  # "Owner" column
        ticket_text = f"{summary} {description}"
        
        if not isinstance(fulfilled, datetime):
            continue
        
        # Filter by team if provided
        if team_filter and team != team_filter:
            continue
        
        # Filter by owner if provided
        if owner_filter and not owner_matches(owner, owner_filter):
            continue
        
        if include_markers and not has_ticket_marker(ticket_text, include_markers):
            continue

        if exclude_markers and has_ticket_marker(ticket_text, exclude_markers):
            continue
        
        for i, wd in enumerate(week_dates):
            start = week_dates[i - 1] if i > 0 else first_week_boundary
            # For the final week, extend through quarter end to capture full quarter
            final_boundary = quarter_end if i == len(week_dates) - 1 else wd
            if start.date() < fulfilled.date() <= final_boundary.date():
                sr_counts[i] += 1
                break

    return sr_counts


def load_team_incident_counts(source_dir, week_labels, team_names, first_week_boundary, quarter_end, owner_filter=None):
    """Count incidents per week for specified teams, optionally filtered by owner."""
    path = os.path.join(source_dir, "Incident_Team.xlsx")
    wb = _load_workbook(path, "Incident_Team.xlsx")
    ws = wb["Data"]
    rows = list(ws.iter_rows(values_only=True))

    week_dates = [datetime.strptime(w, "%m/%d/%Y") for w in week_labels]
    incident_counts = [0] * len(week_labels)

    for row in rows[1:]:    # skip header
        resolved = row[16]  # "Resolved On" column
        team = row[7]       # "Team" column
        owner = row[9]      # "Owner" column
        if not isinstance(resolved, datetime) or team not in team_names:
            continue
        if owner_filter and not owner_matches(owner, owner_filter):
            continue

        for i, wd in enumerate(week_dates):
            start = week_dates[i - 1] if i > 0 else first_week_boundary
            # For the final week, extend through quarter end to capture full quarter
            final_boundary = quarter_end if i == len(week_dates) - 1 else wd
            if start.date() < resolved.date() <= final_boundary.date():
                incident_counts[i] += 1
                break

    return incident_counts


def load_team_resources(resource_totals, team_members):
    """Return resources and hours for a given team."""
    team_resources = {}
    for resource, hours in resource_totals.items():
        if resource in team_members:
            team_resources[resource] = hours
    return team_resources


def aggregate_team_hours(source_dir, resource_totals, focus_tasks, team_members):
    """Aggregate hours by task for a team."""
    team_hours = {
        "Incidents": [0.0] * 14,
        "Minor Enhancements": [0.0] * 14,
        "Service Requests": [0.0] * 14,
    }
    
    # Load raw sheet and filter to team members, aggregating by task
    path = os.path.join(source_dir, "Team_PPM.xlsx")
    wb = _load_workbook(path, "Team_PPM.xlsx")
    ws = wb["Data"]
    rows = list(ws.iter_rows(values_only=True))
    
    for row in rows[2:]:    # skip header rows
        resource = row[0]
        if resource not in team_members:
            continue
        task = (row[2] or "").strip()
        if task in team_hours:
            week_values = [float(h) if h not in (None, "") else 0.0 for h in row[4:18]]
            for i, hours in enumerate(week_values):
                team_hours[task][i] += hours
    
    return team_hours


def load_services(source_dir):
    """Load vendor/service health scorecard from Services.xlsx."""
    path = os.path.join(source_dir, "Services.xlsx")
    wb = _load_workbook(path, "Services.xlsx")
    ws = wb["Services"]
    rows = list(ws.iter_rows(values_only=True))
    
    # Extract headers from row 0 (columns 2-7 are the rating fields)
    headers = [str(h or "").strip() for h in rows[0][2:8]] if rows else []
    
    services = []
    for row in rows[1:]:
        if row[0]:
            services.append({
                "vendor":      row[0],
                "notes":       (row[1] or "").replace("\n", " ").strip(),
                "skilled":     row[2],
                "commitments": row[3],
                "touchpoints": row[4],
                "responsive":  row[5],
                "overall":     row[6],
                "cost":        row[7],
            })
    return services, headers
