# SPEC.md — Ivanti IT Leadership Dashboard

> **Status:** Draft — Final Review
> **Author:** 🔍 Business Analyst
> **Created:** 2026-04-16
> **Project:** Ivanti Dashboard

---

## 1. Overview

The Ivanti IT Leadership Dashboard is a standalone application that provides IT leadership with a consolidated, at-a-glance view of **Severity 1 incidents** and **problem management tickets** from Ivanti. Data is refreshed daily and presented as a **Monday morning snapshot** — leadership reviews the dashboard each Monday to assess the current state of critical incidents and open problems. The dashboard displays key fields (title, description, status, owner) for each ticket and is designed for rapid consumption without requiring Ivanti login or report navigation.

This is a **standalone project** — it is NOT part of the StarLog application or any other existing application in the portfolio.

---

## 2. Domain & Capability

| Level | Classification |
|-------|---------------|
| **Level 1 Domain** | IT Service Delivery & Operations |
| **Level 2 Capability** | Change & Problem Mgmt |
| **Level 3 Sub-Capability** | Major Incident Management |

**Rationale:** The dashboard surfaces Severity 1 incidents (major incident management) and problem management tickets, both of which fall squarely within the Change & Problem Management capability of IT Service Delivery & Operations. The dashboard is a reporting/visualization layer over these ITSM processes.

---

## 3. Users & Personas

### 3.1 IT Leadership (Primary)

- **Who:** IT Directors, VP of IT, CIO, and other IT senior leaders
- **Goals:** Quickly assess the current state of critical incidents and problem management on Monday mornings; identify trends or recurring issues; ensure accountability via owner visibility
- **Access:** Read-only dashboard — no ticket editing or Ivanti administration
- **Usage pattern:** Weekly (primarily Monday morning), with ad-hoc access during the week as needed

### 3.2 IT Service Delivery Managers (Secondary)

- **Who:** Service Desk Manager, Problem Manager, Incident Manager
- **Goals:** Use the same dashboard view as leadership to prepare for Monday discussions; confirm data accuracy against Ivanti source
- **Access:** Read-only dashboard

### 3.3 System Administrator (Technical)

- **Who:** IT staff responsible for maintaining the dashboard's data refresh and connectivity
- **Goals:** Monitor data refresh status; troubleshoot connectivity to Ivanti; manage authentication credentials for the data source
- **Access:** Admin/configuration access to the refresh mechanism (not the dashboard UI itself)

---

## 4. User Journeys

### UJ-01: Monday Morning Review

1. IT leader opens the Ivanti Dashboard (bookmark or shared link) on Monday morning
2. Dashboard displays the most recent data snapshot (refreshed earlier that morning or the prior evening)
3. Leader sees two sections: **Severity 1 Incidents** and **Problem Management Tickets**
4. Each section displays a table/card list with: Ticket ID, Title, Description (truncated with expand), Status, Owner, Created Date, Last Updated
5. Leader scans for new Sev 1 incidents since last week, checks status progression on existing ones
6. Leader scans problem tickets for new problems and status updates
7. Leader notes any items requiring follow-up for their Monday staff meeting

### UJ-02: Ad-Hoc Status Check

1. IT leader or service delivery manager opens the dashboard mid-week
2. Dashboard shows the same snapshot from the most recent daily refresh
3. User reviews current Sev 1 incidents and problems to prepare for an unscheduled meeting or escalation

### UJ-03: Data Refresh Monitoring (Admin)

1. System administrator checks the dashboard's data refresh status indicator
2. Dashboard displays: last successful refresh timestamp, refresh status (success/failure), and next scheduled refresh time
3. If refresh has failed, admin investigates connectivity to Ivanti and re-triggers a manual refresh if needed

---

## 5. Functional Requirements

### Data Retrieval

| ID | Requirement |
|----|-------------|
| **FR-01** | The system SHALL retrieve **Severity 1 incident** records from Ivanti, filtered by `Priority = 1`. |
| **FR-02** | The system SHALL retrieve **problem management ticket** records from Ivanti, identified by the `Problem` field. |
| **FR-03** | The system SHALL extract the following fields for each ticket: Ticket ID, Title, Description, Status, Owner (assigned to), Created Date, Last Updated Date. |
| **FR-04** | The system SHALL support at least one of the following Ivanti data access methods (to be confirmed during the Classify phase): REST API, direct SQL database access, OData/ODBC feed, or scheduled file export (CSV/Excel). |

### Data Refresh

| ID | Requirement |
|----|-------------|
| **FR-05** | The system SHALL refresh data from Ivanti on a **daily schedule** (minimum once per day). |
| **FR-06** | The system SHALL complete the daily refresh before **6:00 AM CST on weekdays** so that Monday morning data is current. |
| **FR-07** | The system SHALL display the **timestamp of the last successful data refresh** on the dashboard. |
| **FR-08** | The system SHALL support manual refresh triggering by an administrator or IT leadership user. The dashboard SHALL include a **"Refresh Now" button** in the header (adjacent to the last-refresh timestamp) that triggers an on-demand data refresh and updates the displayed timestamp upon completion. |

### Dashboard Display

| ID | Requirement |
|----|-------------|
| **FR-09** | The dashboard SHALL display a **Severity 1 Incidents** section showing all active Sev 1 incidents (current-state snapshot only, filtered by `Priority = 1`). |
| **FR-10** | The dashboard SHALL display a **Problem Management** section showing all open problem tickets. |
| **FR-11** | Each ticket entry SHALL display: Ticket ID, Title, Description (truncated to ~200 characters with an expand/detail option), Status, Owner, Created Date, Last Updated Date. |
| **FR-12** | The dashboard SHALL sort tickets by Last Updated Date (most recent first) by default. |
| **FR-13** | The dashboard SHALL allow sorting by any displayed column. |
| **FR-14** | The dashboard SHALL visually distinguish ticket status (e.g., Open, In Progress, Resolved, Closed) using color coding or badges. |
| **FR-15** | The dashboard SHALL display a **summary count** at the top of each section (e.g., "5 Active Sev 1 Incidents", "12 Open Problems"). |

### Authentication & Access

| ID | Requirement |
|----|-------------|
| **FR-16** | The dashboard SHALL authenticate users via Entra ID SSO (organizational standard). Access SHALL be restricted to **IT Leadership only**. |
| **FR-17** | The dashboard SHALL be **read-only** — no ticket creation, editing, or status changes from the dashboard. |

---

## 6. Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| **NFR-01** | Performance | The dashboard SHALL load within 3 seconds for the initial page render (data already refreshed and cached). |
| **NFR-02** | Availability | The dashboard SHALL be available 99% of the time during business hours (6 AM – 6 PM CST, Monday–Friday). |
| **NFR-03** | Security | All data access to Ivanti SHALL use encrypted connections (TLS). Credentials SHALL NOT be stored in source code. |
| **NFR-04** | Security | The dashboard SHALL enforce authentication — no anonymous access to ticket data. |
| **NFR-05** | Accessibility | The dashboard SHALL meet WCAG 2.1 AA standards for basic accessibility. |
| **NFR-06** | Hosting | Platform and hosting to be determined by Architect during the Classify phase. |
| **NFR-07** | Data Retention | Current snapshot only — no historical retention required for Phase 1. The system SHALL retain only the latest data refresh. |
| **NFR-08** | Browser Support | The dashboard SHALL support modern browsers (Edge, Chrome, Firefox — latest two major versions). |

---

## 7. Ivanti Data Access — Research Summary

The organization uses **Ivanti Neurons for Enterprise Service Management** (cloud SaaS deployment). Since this is a cloud-hosted SaaS product, direct SQL database access is **not available**. The confirmed data access method is the **REST API** exposed by the Ivanti Neurons cloud platform.

### Confirmed: REST API (Ivanti Neurons Cloud)

- **Product:** Ivanti Neurons for Enterprise Service Management (cloud SaaS)
- **Availability:** Ivanti Neurons cloud exposes a REST/OData API as the standard integration interface
- **Capabilities:** Query incidents by priority, query problem records, retrieve individual ticket details, support pagination and filtering
- **Authentication:** TBD — Ivanti admin to provision API credentials (see OQ-04, OQ-10)
- **Typical endpoints:**
  - `GET /api/odata/businessobject/incidents?$filter=Priority eq '1'`
  - `GET /api/odata/businessobject/problems` — problem tickets are identified by the `Problem` field
  - Exact endpoint paths to be confirmed during implementation with Ivanti admin
- **Key consideration:** API rate limits may apply; response schema to be validated once credentials are available

### Fallback: Scheduled File Export (CSV/Excel)

- **Availability:** Ivanti Neurons supports report exports and scheduled report delivery
- **Capabilities:** Ivanti can be configured to export a filtered report (e.g., "All Sev 1 Incidents") on a schedule
- **Use case:** Fallback only — if REST API access proves infeasible or is significantly delayed
- **Cons:** Batch-only (not real-time); file format may require parsing/cleansing; fragile if export format changes; manual dependency on Ivanti admin to maintain the scheduled report

> **Resolved:** REST API is the confirmed approach. Direct SQL (Option B) and OData/ODBC (Option C) have been removed as they are not applicable to the cloud SaaS deployment model.

---

## 8. Out of Scope

| Item | Rationale |
|------|-----------|
| Ticket creation or editing from the dashboard | This is a read-only reporting view; ticket management stays in Ivanti |
| Integration with StarLog or other internal apps | This is explicitly a standalone project |
| Ivanti administration or configuration changes | The dashboard consumes data; it does not modify Ivanti settings |
| User management within the dashboard | Authentication is handled by the organizational IdP; no in-app user admin |
| Alerting or notifications (email, Teams, etc.) | Phase 1 is a passive dashboard; alerting could be a future enhancement |
| Mobile-native application | Browser-based responsive design is sufficient for the target audience |
| Ticket types beyond Sev 1 incidents and problems | Other severities and request types are excluded unless scope is expanded |

---

## 9. Open Questions

Status of open questions. Resolved items are marked ✅. Remaining open items (⏳) are non-blocking dependencies:

| # | Question | Impact | Suggested Owner | Status |
|---|----------|--------|-----------------|--------|
| **OQ-01** | **Which Ivanti product and version is deployed?** | Determines the available data access methods and API schema | IT Service Delivery / Ivanti Admin | ✅ Resolved — Ivanti Neurons for Enterprise Service Management |
| **OQ-02** | **What is the deployment model?** | Determines whether REST API, direct SQL, or file export is feasible | IT Service Delivery / Ivanti Admin | ✅ Resolved — Cloud SaaS deployment |
| **OQ-03** | **Which data access method is available?** | Directly drives the integration architecture | IT Service Delivery / Ivanti Admin | ✅ Resolved — REST API (Ivanti Neurons cloud exposes REST/OData API; direct SQL not available for SaaS) |
| **OQ-04** | **What authentication is required for data access?** (API key, OAuth, service account) | Drives security architecture and credential management | IT Service Delivery / InfoSec | ⏳ Open (non-blocking) — Ivanti admin to provision API credentials. Dependency, not a blocker to planning. |
| **OQ-05** | **What are the exact Ivanti field names for severity/priority?** | Needed to correctly filter Severity 1 incidents | IT Service Delivery / Ivanti Admin | ✅ Resolved — Severity field is `Priority`, filter by `Priority = 1`. Problem management tickets are identified by the `Problem` field. |
| **OQ-06** | **What are the Ivanti status values for incidents and problems?** | Needed for correct status display and filtering of "active" vs. "resolved" tickets | IT Service Delivery / Ivanti Admin | ✅ Resolved — Status field is literally `Status`. |
| **OQ-07** | **Is historical trend data desired?** | Affects data storage requirements and dashboard complexity | IT Leadership (User) | ✅ Resolved — Current-state snapshot only. No historical trends. Show what's open/active right now. |
| **OQ-08** | **How many Sev 1 incidents and problems are typically active at any given time?** | Affects UI design (table vs. cards, pagination needs) and performance requirements | IT Service Delivery | ⏳ Open (non-blocking) — TBD. Not critical for architecture. |
| **OQ-09** | **Who should have access to this dashboard?** | Affects authentication/authorization scope | IT Leadership (User) | ✅ Resolved — IT Leadership only — restricted access. |
| **OQ-10** | **Is there an existing Ivanti API credential or service account available, or does one need to be provisioned?** | Determines lead time for the integration setup | IT Service Delivery / Ivanti Admin | ⏳ Open (non-blocking) — TBD. Ivanti admin to provision. Dependency, not a blocker to planning. |

---

## 10. Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| **SC-01** | IT Leadership can view all active Sev 1 incidents on Monday morning without logging into Ivanti | Dashboard displays Sev 1 incidents with title, description, status, and owner |
| **SC-02** | IT Leadership can view all open problem management tickets on Monday morning without logging into Ivanti | Dashboard displays problem tickets with title, description, status, and owner |
| **SC-03** | Data is current as of the morning of access | Last refresh timestamp shows a date/time within the last 24 hours (daily refresh before 6 AM CST) |
| **SC-04** | Dashboard loads quickly and is easy to scan | Page load under 3 seconds; ticket data is immediately visible without clicks or navigation |
| **SC-05** | Dashboard is standalone and independent | No dependency on StarLog or other internal applications; accessible via its own URL |
| **SC-06** | Dashboard is secure | Authentication required; no anonymous access; encrypted data transport |

---

## 11. Data Model (Preliminary)

The following data elements are needed from Ivanti. Exact field mappings depend on the Ivanti product version and will be finalized after OQ-01 through OQ-06 are resolved.

### Severity 1 Incidents

| Field | Description | Example |
|-------|-------------|---------|
| `TicketID` | Unique incident identifier | INC-00012345 |
| `Title` | Short summary of the incident | "Production ERP system down" |
| `Description` | Full description of the incident | "Users unable to access ERP since 2:00 AM..." |
| `Status` | Current incident status | Open, In Progress, Resolved, Closed |
| `Owner` | Person or group assigned to the incident | "John Smith" or "Server Operations" |
| `Priority` | Priority level (filtered to `Priority = 1` for Sev 1) | 1 |
| `CreatedDate` | Date/time the incident was opened | 2026-04-14 02:15:00 |
| `LastUpdated` | Date/time of the most recent update | 2026-04-15 14:30:00 |
| `ResolvedDate` | Date/time the incident was resolved (if applicable) | 2026-04-15 10:00:00 |

### Problem Management Tickets

| Field | Description | Example |
|-------|-------------|---------|
| `TicketID` | Unique problem identifier | PRB-00000456 |
| `Problem` | Problem type/category identifier — used to identify records as problem management tickets | Problem |
| `Title` | Short summary of the problem | "Recurring network latency at Plant 3" |
| `Description` | Full description and root cause analysis status | "Intermittent packet loss observed since..." |
| `Status` | Current problem status | Open, Under Investigation, Root Cause Identified, Closed |
| `Owner` | Person or group assigned to the problem | "Jane Doe" or "Network Engineering" |
| `CreatedDate` | Date/time the problem was logged | 2026-03-20 09:00:00 |
| `LastUpdated` | Date/time of the most recent update | 2026-04-10 16:45:00 |
| `RelatedIncidents` | Count or list of related incidents (if available) | 3 related incidents |

---

*End of SPEC.md*
