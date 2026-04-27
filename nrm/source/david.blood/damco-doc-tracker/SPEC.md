# SPEC — Damco Document Tracker

## Overview

A lightweight internal web application for tracking the lifecycle of documents exchanged with Damco, Seaboard Foods' software development vendor. The app enables a small team (2–5 people) to monitor document status across key milestones — receipt, stakeholder review, feedback sent, and vendor response — with general commenting. A single user manages all status updates; other team members have read access.

## Domain & Capability

- **Level 1 Domain:** Information Technology
- **Level 2 Capability:** Project Delivery

## Users & Personas

| Persona | Role | Access |
|---------|------|--------|
| **Document Manager** | Primary user who creates document entries, updates statuses, adds comments | Full read/write |
| **Team Viewer** | Team members (2–4) who view document statuses and add comments | Read + Comment |

## User Journeys

### UJ-1: Log a New Document

1. Document Manager opens the app and clicks "Add Document."
2. Enters document metadata: name, type, date received, and optional notes.
3. Document is created with status **Received**.
4. Document appears in the tracking list.

### UJ-2: Update Document Status

1. Document Manager selects a document from the list.
2. Views current status and history.
3. Advances the status to the next milestone (e.g., Received → Under Review → Feedback Sent → Response Received → Closed).
4. Optionally adds a comment describing the update.
5. Status change and timestamp are recorded in the document's history.

### UJ-3: Add a Comment

1. Document Manager or Team Viewer opens a document's detail view.
2. User adds a free-text comment.
3. Comment is timestamped, attributed to the author, and visible in the document's activity feed.

### UJ-4: View Document Dashboard

1. Any user opens the app.
2. Sees a list of all tracked documents with: name, type, current status, last updated date.
3. Can filter by status (e.g., show only "Feedback Sent") or document type.
4. Can sort by date or status.

### UJ-5: Receive Notification

1. System checks for documents in "Feedback Sent" status with no response for a configurable number of days (default: 5).
2. Notification is displayed in-app to the Document Manager on their next visit.

### UJ-6: View Reporting Dashboard

1. Any user navigates to the Reports view.
2. Sees key metrics: average Damco response time, document count by status, and a list of aging documents (past the 2-business-day threshold).
3. Metrics update as document statuses change.

## Functional Requirements

| ID | Requirement |
|----|-------------|
| FR-1 | Create a document entry with: name, type, date received, optional notes |
| FR-2 | Document types: Policy, Requirement, Prototype, Test Plan, Test Case |
| FR-3 | Track document status through milestones: Received → Under Review → Feedback Sent → Response Received → Closed |
| FR-4 | Record a timestamped history entry for each status change |
| FR-5 | Allow any authenticated user (Document Manager or Team Viewer) to add free-text comments to any document |
| FR-6 | Display a dashboard list of all documents with name, type, status, and last updated date |
| FR-7 | Filter documents by status and by document type |
| FR-8 | Sort documents by date or status |
| FR-9 | Show in-app notifications for documents awaiting Damco response beyond a global threshold (default: 2 business days) |
| FR-11 | Provide a reporting dashboard showing metrics such as average Damco response time, documents by status, and aging documents |
| FR-10 | Track metadata only — no file upload or attachment |

## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-1 | Authenticate via Entra ID (SSO) |
| NFR-2 | Hosted as an internal web application (Azure Static Web App + API) |
| NFR-3 | Responsive layout — usable on desktop browsers |
| NFR-4 | Support 10–50 documents concurrently |
| NFR-5 | Data persisted across sessions (not local-only) |
| NFR-6 | Accessible per WCAG 2.1 AA |

## Out of Scope

- Email integration (no Outlook/Graph API)
- Damco user access (no external user login)
- File upload or document storage
- Automated status updates from email
- Mobile-native app
- Workflow automation (Power Automate)

## Success Criteria

| # | Criteria |
|---|---------|
| SC-1 | Document Manager can create, update status, and comment on a document in under 30 seconds |
| SC-2 | Team Viewers can see current status of all tracked documents on a single dashboard |
| SC-3 | In-app notification appears for documents with no Damco response after 2 business days |
| SC-5 | Reporting dashboard displays average Damco response time, documents by status breakdown, and aging document list |
| SC-4 | All status changes are recorded with timestamps and visible in a document's history |

## Open Questions

All open questions have been resolved:

| # | Question | Resolution |
|---|----------|------------|
| OQ-1 | Should Team Viewers also be able to add comments? | **Yes** — all authenticated users can comment |
| OQ-2 | Is the notification threshold per-document or global? | **Global** — set to 2 business days with no response |
| OQ-3 | Do you need reporting on document tracking data? | **Yes** — reporting dashboard with metrics (avg response time, documents by status, aging) |
