"""Generate minimal Excel fixture files for data_loader tests."""

import os
from datetime import datetime
from openpyxl import Workbook

FIXTURES_DIR = os.path.join(os.path.dirname(__file__), "fixtures")


def create_team_ppm():
    """Team_PPM.xlsx — 2 resources, 3 weeks, known task hours."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Data"
    # Row 1 (header): week labels in columns 4-6
    ws.append([None, None, None, None, "01/06/2026", "01/13/2026", "01/20/2026"])
    # Row 2 (second header — skipped by code)
    ws.append(["Resource", "Project", "Task", "Col3", "W1", "W2", "W3"])
    # Row 3: Alice resource total (project & task are None)
    ws.append(["Alice Smith", None, None, None, 10, 20, 15])
    # Row 4: Alice - Incidents
    ws.append(["Alice Smith", "Project A", "Incidents", None, 5, 8, 3])
    # Row 5: Alice - Minor Enhancements
    ws.append(["Alice Smith", "Project A", "Minor Enhancements", None, 2, 5, 4])
    # Row 6: Alice - Service Requests
    ws.append(["Alice Smith", "Project A", "Service Requests", None, 3, 7, 8])
    # Row 7: Bob resource total
    ws.append(["Bob Jones", None, None, None, 8, 12, 10])
    # Row 8: Bob - Incidents
    ws.append(["Bob Jones", "Project B", "Incidents", None, 4, 6, 5])

    wb.save(os.path.join(FIXTURES_DIR, "Team_PPM.xlsx"))


def create_incident_team():
    """Incident_Team.xlsx — 5 incidents across 3 weeks, mixed teams/owners."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Data"
    # Row 1 (header) — 17 columns (col 7=Team, col 9=Owner, col 16=Resolved On)
    ws.append([f"Col{i}" for i in range(17)])

    def incident_row(team, owner, resolved):
        row = [None] * 17
        row[7] = team
        row[9] = owner
        row[16] = resolved
        return row

    ws.append(incident_row("Data Warehouse", "Alice Smith", datetime(2026, 1, 5)))   # week 1
    ws.append(incident_row("Data Warehouse", "Alice Smith", datetime(2026, 1, 10)))  # week 2
    ws.append(incident_row("EDI", "Bob Jones", datetime(2026, 1, 8)))                # week 2
    ws.append(incident_row("Power Platform", "Alex Hood", datetime(2026, 1, 15)))    # week 3
    ws.append(incident_row("Data Warehouse", "Alice Smith", datetime(2026, 1, 18)))  # week 3

    wb.save(os.path.join(FIXTURES_DIR, "Incident_Team.xlsx"))


def create_sr_team():
    """SR_Team.xlsx — 4 SRs with [ME] and [TPI] markers, mixed teams/owners."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Data"
    # Row 1 (header) — 16 columns (col 1=Summary, 9=Team, 10=Owner, 12=Fulfilled, 15=Description)
    ws.append([f"Col{i}" for i in range(16)])

    def sr_row(summary, team, owner, fulfilled, desc):
        row = [None] * 16
        row[1] = summary
        row[9] = team
        row[10] = owner
        row[12] = fulfilled
        row[15] = desc
        return row

    ws.append(sr_row("Fix login bug", "Data Warehouse", "Alice Smith", datetime(2026, 1, 7), "standard fix"))
    ws.append(sr_row("[ME] Add field", "Data Warehouse", "Alice Smith", datetime(2026, 1, 12), "enhancement"))
    ws.append(sr_row("[TPI] Partner setup", "EDI", "Bob Jones", datetime(2026, 1, 9), "trade partner"))
    ws.append(sr_row("Reset password", "Power Platform", "Alex Hood", datetime(2026, 1, 16), "routine"))

    wb.save(os.path.join(FIXTURES_DIR, "SR_Team.xlsx"))


def create_after_hours():
    """After Hours Support Escalation Tracker.xlsx — 3 rows, one outside quarter year."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Escalations"
    ws.append(["Date"])  # header
    ws.append([datetime(2026, 1, 4)])    # week 1
    ws.append([datetime(2026, 1, 11)])   # week 2
    ws.append([datetime(2025, 12, 1)])   # before quarter — should be filtered out

    wb.save(os.path.join(FIXTURES_DIR, "After Hours Support Escalation Tracker.xlsx"))


def create_services():
    """Services.xlsx — 2 vendors with known G/Y/R ratings."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Services"
    ws.append(["Vendor", "Notes", "Skilled", "Commitments", "Touchpoints", "Responsive", "Overall", "Cost"])
    ws.append(["Acme Corp", "good partner", "G", "G", "Y", "G", "G", "G"])
    ws.append(["Widget Inc", "needs work", "Y", "R", "Y", "Y", "Y", "R"])

    wb.save(os.path.join(FIXTURES_DIR, "Services.xlsx"))


if __name__ == "__main__":
    os.makedirs(FIXTURES_DIR, exist_ok=True)
    create_team_ppm()
    create_incident_team()
    create_sr_team()
    create_after_hours()
    create_services()
    print(f"Fixtures created in {FIXTURES_DIR}")
