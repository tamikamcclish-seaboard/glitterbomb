# Application Requirements Document

> **Project:** My Kewl Todo App
> **Date:** February 22, 2026
> **Author:** AI-Assisted Requirements Gathering
> **Status:** Draft — Pending Stakeholder Review

---

## 1. Executive Summary

A personal web-based todo list application to replace an Excel-based task tracking workflow. The app will let a single authenticated user create, organize, and manage tasks across multiple projects with support for priorities, due dates, categories, and notes.

## 2. Business Context

### 2.1 Problem Statement

The user currently tracks tasks and to-do items in Excel, which is difficult to manage — no easy filtering, no status tracking workflow, and no structured organization. A purpose-built web app will streamline task management with a better user experience.

### 2.2 Business Domain

Personal productivity / task management.

### 2.3 Stakeholders

| Role | Name / Team | Responsibility |
|---|---|---|
| Sponsor | User (sole stakeholder) | Owner, decision-maker, sole end user |
| Product Owner | User | Defines requirements and priorities |
| End Users | User (1 person) | Day-to-day usage |
| Technical Lead | AI-assisted | Architecture and development guidance |

### 2.4 Success Criteria

- User fully migrates away from Excel for task tracking
- Tasks can be created, organized, and completed faster than in Excel
- Data is always accessible via the web with secure login

### 2.5 Timeline & Budget

| Milestone | Target Date |
|---|---|
| Requirements Finalized | February 2026 |
| MVP / Phase 1 Launch | When ready (no hard deadline) |
| Full Release | When ready |

**Budget Envelope:** Minimal — personal project, keep Azure costs as low as possible.

### 2.6 Regulatory & Compliance

- None — personal use application, no regulatory requirements.

### 2.7 Current State / Existing Solutions

Currently using Excel to manage todo items. Pain points: hard to manage, no structured workflows, no filtering/sorting by priority or due date, no multi-device web access.

---

## 3. Users & Identity

### 3.1 User Summary

| Attribute | Value |
|---|---|
| Total Users | 1 |
| Peak Concurrent Users | 1 |
| Growth Projection (1–3 yr) | No growth expected — single user |

### 3.2 User Roles

| Role | Description | Approx. Count |
|---|---|---|
| Owner | Full access — create, read, update, delete all tasks and lists | 1 |

### 3.3 Authentication & Identity

| Attribute | Value |
|---|---|
| Identity Provider | Azure AD / Entra ID |
| MFA Required | Per Entra ID policy (tenant default) |
| SSO | Yes — Entra ID SSO |
| External Users | No — only the authenticated owner may access the app |

### 3.4 Authorization Model

Single-user model. Only the authenticated owner has access. No other users may log in or access any data. The app enforces authorization by restricting login to a single allowed identity.

### 3.5 User Provisioning

Manual — single pre-configured user. No self-registration. No external user access.

---

## 4. Functional Requirements

### 4.1 Core Workflows

#### Workflow 1: Create a Task

1. User logs in to the web app
2. User selects a project/list (or uses a default list)
3. User clicks "Add Task"
4. User enters: title (required), due date (optional), priority (optional — High/Medium/Low), category/tags (optional), notes (optional)
5. Task is saved with status "Not Done"

#### Workflow 2: Manage Tasks

1. User views tasks in a list, optionally filtered by status, priority, due date, or keyword search
2. User can mark a task as done (or revert to not done)
3. User can edit any task field (title, due date, priority, category, notes)
4. User can delete a task
5. User can sort the task list by priority, due date, or creation date

#### Workflow 3: Organize by Projects/Lists

1. User creates a new project/list (e.g., "Work", "Personal", "Home")
2. User assigns tasks to a project/list
3. User can view tasks scoped to a specific project/list or view all tasks across projects
4. User can rename or delete a project/list

### 4.2 Key Data Entities

| Entity | Description | Key Relationships |
|---|---|---|
| Task | A single todo item with title, status, due date, priority, notes | Belongs to one Project; has zero or more Tags |
| Project | A named grouping of tasks (e.g., "Work", "Personal") | Has many Tasks |
| Tag / Category | A label for categorizing tasks across projects | Many-to-many with Tasks |

### 4.3 Inputs & Outputs

**Inputs:** Web forms for task creation/editing, project management.

**Outputs:** Task lists with filtering/sorting, task detail views.

### 4.4 Search & Filtering

- Keyword search across task titles and notes
- Filter by: status (done/not done), priority (high/medium/low), project/list, tag/category
- Sort by: due date, priority, creation date

### 4.5 Notifications & Alerts

| Event | Channel | Recipients |
|---|---|---|
| N/A | N/A | N/A |

No notifications required for Phase 1. Due date reminders could be a future enhancement.

### 4.6 Reporting & Analytics

N/A — not required. The filtered task list serves as the user's primary view.

### 4.7 Document Management

N/A — no file uploads required.

### 4.8 Integrations

| System | Direction | Method | Purpose |
|---|---|---|---|
| N/A | N/A | N/A | No external integrations required |

### 4.9 Offline Capability

Not required. Online-only web access is sufficient.

---

## 5. Non-Functional Requirements

### 5.1 Availability & Uptime

| Attribute | Target |
|---|---|
| Uptime SLA | Best effort (no formal SLA) |
| Maintenance Windows | Anytime — single user, flexible |
| Planned Downtime Acceptable | Yes |

### 5.2 Performance

| Metric | Target |
|---|---|
| Page Load Time | < 3 seconds |
| API Response Time (P95) | < 500 ms |
| Batch Processing | N/A |

### 5.3 Scalability

Not required. Single user, low volume. No auto-scaling needed.

### 5.4 Data Volume & Retention

| Attribute | Value |
|---|---|
| Initial Data Volume | < 1 MB (hundreds of tasks) |
| Annual Growth Rate | Negligible |
| Retention Policy | Indefinite — keep all data |

### 5.5 Security

| Attribute | Requirement |
|---|---|
| Data Classification | Internal / Personal |
| Encryption at Rest | Yes (Azure platform default) |
| Encryption in Transit | TLS 1.2+ |
| Penetration Testing | Not required |
| Vulnerability Scanning | Basic — platform defaults |

### 5.6 Disaster Recovery

| Attribute | Target |
|---|---|
| RPO (Recovery Point Objective) | 24 hours |
| RTO (Recovery Time Objective) | 48 hours |
| Backup Strategy | Azure platform default backups |
| DR Region / Site | N/A — single region |

### 5.7 Audit & Logging

Basic platform-level logging only. No compliance-driven audit requirements.

### 5.8 Internationalization

English only. Single time zone (user's local).

### 5.9 Accessibility

Best effort — follow basic semantic HTML practices. No formal WCAG compliance required.

### 5.10 Observability

Basic Azure platform monitoring. No APM or custom alerting required.

---

## 6. Technical Preferences & Constraints

### 6.1 Platform

Web application (browser-based).

### 6.2 Hosting & Infrastructure

| Attribute | Value |
|---|---|
| Cloud Provider | Azure |
| Existing Subscriptions | Yes (existing Azure tenant) |
| Infra Budget (Monthly) | Minimal — keep costs as low as possible |

### 6.3 Technology Stack

| Layer | Preference |
|---|---|
| Frontend | Per org standards (React.js) |
| Backend | Per org standards (Node.js or .NET Core) |
| Database | Per org standards (Fabric SQL or Azure SQL) |
| Messaging / Events | N/A |

### 6.4 DevOps & Environments

| Attribute | Value |
|---|---|
| CI/CD Platform | Azure DevOps |
| Environments | Dev, Test, Prod |
| IaC | Per org standards |

### 6.5 Architectural Style

Simple standalone web app — minimal moving parts (frontend + API + database).

---

## 7. Prioritization & Phasing

### 7.1 Must-Have for Launch (Phase 1)

1. Create, edit, complete, and delete tasks (with title, status, due date, priority, notes)
2. Authenticated login (Entra ID) — only the owner can access the app
3. Organize tasks by projects/lists

### 7.2 Phase 2

- Tags/categories across projects
- Advanced filtering and keyword search

### 7.3 Future / Nice-to-Have

- Due date reminders / notifications
- Recurring tasks
- Dark mode / theme customization

---

## 8. Risks & Open Questions

| # | Risk / Question | Impact | Owner | Status |
|---|---|---|---|---|
| 1 | Single-user Entra ID restriction — need to ensure app blocks all other users | Med | Developer | Open |
| 2 | Cost optimization — keep Azure costs minimal for a single-user app | Low | Architect | Open |

---

## 9. Approval

| Stakeholder | Role | Date | Signature |
|---|---|---|---|
| User | Owner / Sole Stakeholder | Pending | ☐ |

---

*This document was generated using the Requirements Gathering agent skill. Review all sections and refine with stakeholders before using as a basis for design and development.*
