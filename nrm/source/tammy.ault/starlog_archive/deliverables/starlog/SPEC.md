# SPEC.md — StarLog Time Tracking Application

> **Status:** Draft — Revised with Resolved Decisions
> **Author:** 🔍 Business Analyst
> **Created:** 2026-03-24
> **Project:** StarLog

---

## 1. Overview

StarLog is an internal web application for IT resources to track their project and non-project time. It provides a user-friendly, visually appealing dashboard UI where resources log weekly hours against projects, tasks, and non-project categories (PTO, incidents, training, etc.). The system populates users from Active Directory (Entra ID), supports three role-based access levels (Resource, Manager, Admin), pre-populates time entry forms from prior weeks for fast data entry, and sends automated email reminders every Monday at noon when weekly time is not submitted. Managers can review their team's time entries, and admins have full control over projects, tasks, users, and system settings. All reports are sortable, filterable by multiple criteria, and exportable to CSV, Excel, and PDF.

---

## 2. Domain & Capability

| Level | Classification |
|-------|---------------|
| **Level 1 Domain** | IT Strategy, Governance & PMO |
| **Level 2 Capability** | Portfolio & Project Mgmt (PMO) |
| **Level 3 Sub-Capability** | Resource Capacity Planning |

**Rationale:** StarLog tracks how IT resources allocate their time across projects and non-project activities, directly supporting resource capacity planning within the PMO capability.

---

## 3. Users & Personas

### 3.1 Resource (Standard User)

- **Who:** Any IT resource (FTE or contractor) who logs time
- **Goals:** Quickly log weekly project and non-project hours; view personal dashboard; review their own time history
- **Access:** Own time entries, own dashboard, own reports

### 3.2 Manager

- **Who:** People managers with direct reports in the system
- **Goals:** Review team time submissions; identify missing entries; analyze team capacity and utilization; filter and export team reports
- **Access:** Everything a Resource can do, plus: view/filter direct reports' time entries, receive alerts for missing submissions, team-level dashboards and reports

### 3.3 Admin

- **Who:** System administrators (IT PMO staff or designated power users)
- **Goals:** Manage projects, task names, user roles, and system configuration; view organization-wide reports; configure email reminder settings
- **Access:** Full system access — all dashboards, all reports, all configuration panels

### 3.4 User Provisioning

- All users are populated from **Active Directory (Entra ID)**
- Role assignment (Resource, Manager, Admin) is managed by Admins within the application
- Manager-to-report relationships are derived from AD or manually configured by Admins

---

## 4. User Journeys

### UJ-01: Weekly Time Entry

1. Resource navigates to StarLog and authenticates via Entra ID
2. System displays the current week's time entry form (Monday–Friday); resource can navigate to any prior week using week navigation controls (multi-week support)
3. Form is **pre-populated** with the resource's prior week entries (same projects, tasks, and hours as a starting point)
4. Resource adjusts hours, adds/removes project lines, or adds non-project task lines as needed
5. For each line, resource selects: project → task name, or non-project category
6. Resource enters hours per day (Mon–Fri) for each line
7. Resource optionally adds **notes** to any line item for additional context
8. Entry is saved in **Draft** status automatically as the resource works
9. Resource reviews the weekly total and clicks **Submit** — entry status changes from Draft to **Submitted**
10. System confirms submission with a success message
11. System stores the entry pattern for future pre-population

### UJ-02: Dashboard View

1. Resource navigates to their personal dashboard
2. Dashboard displays:
   - Hours logged this week vs. estimated hours
   - Weekly summary bar/chart of hours by project and non-project categories
   - Monthly trend view of total hours
   - Quick-entry shortcut to the current week's time form
3. Resource can toggle between weekly and monthly views
4. Resource can click into any week to view or edit their time entry

### UJ-03: Manager Review & Approval

1. Manager navigates to the team dashboard
2. System displays a summary of direct reports' time entries for the current/selected week, including each entry's status (Draft, Submitted, Approved)
3. Manager can filter by: resource name, project, task, date range, resource type (FTE/CNTR), and submission status
4. Manager can sort by any column (resource, project, hours, status, etc.)
5. Manager can drill into an individual resource's time entry detail
6. For entries in **Submitted** status, manager can **Approve** the entry — status changes to Approved and the entry becomes locked/read-only for the resource
7. Manager can export the filtered/sorted view to CSV, Excel, or PDF
8. Manager sees visual indicators for resources with missing or incomplete submissions
9. Hours totaling 45 or more in a week are highlighted in **red** as a visual warning

### UJ-04: Admin Management

1. Admin navigates to the Admin panel
2. Admin can:
   - **Projects:** Add new projects, edit project names, deactivate completed projects
   - **Task Names:** Add/edit/deactivate task names (both project and non-project)
   - **Users:** View all users (synced from AD), assign or change roles (Resource, Manager, Admin)
   - **Manager Assignments:** Link resources to their managers (if not derived from AD)
   - **Email Settings:** Configure reminder schedule, email template text, enable/disable reminders
   - **System Settings:** Configure default work week hours, data retention policies
3. Changes take effect immediately upon save

### UJ-05: Report Generation

1. User navigates to the Reports section
2. User selects report type (e.g., time by resource, time by project, utilization summary)
3. User applies filters: resource name, project, task, date range, week number, resource type (FTE/CNTR), role, manager
4. User clicks "Generate"
5. System displays the report in a sortable data grid — any column is sortable
6. User can further refine filters or sorting without re-generating
7. User clicks "Export" and selects format: CSV, Excel, or PDF
8. System generates the file and initiates download

### UJ-06: Missing Time Reminder

1. Every Monday at 12:00 PM **CST**, the system runs an automated check
2. System identifies all active resources who have **not** submitted time for the prior week (Monday–Sunday)
3. System sends an email to **both** the non-submitting resource **and their manager** with:
   - Reminder that time has not been submitted for the prior week
   - Direct link to the time entry form for that week
4. Email delivery is logged for audit purposes
5. Admin can configure or disable this reminder from the Admin panel

### UJ-07: Pre-Population & Persistent Memory

1. When a resource opens a new week's time entry form, the system checks for the prior week's submission
2. If a prior submission exists, the system pre-fills:
   - Same project/task line items
   - Same hours distribution (as a starting template)
3. If no prior submission exists, the system checks for **frequently used project/task combinations** for that resource
4. Resource can accept the pre-filled values, modify them, or clear and start fresh
5. The system continuously updates the resource's usage patterns to improve future pre-population accuracy

---

## 5. Functional Requirements

### Time Entry

| ID | Requirement |
|----|-------------|
| **FR-01** | The system SHALL provide a time entry form with the following fields: resource name (auto-filled from AD), project, task name, date, week number, hours logged, estimated hours, resource type (FTE, CNTR), role, manager name, and notes. |
| **FR-02** | The system SHALL provide non-project task categories: PTO (EMPL), INC, SR, ME, Audit/SOX, Training/Conference, AI/Automation, Business Vertical Research, and Other. |
| **FR-03** | The system SHALL provide a separate project task name field for project-related work, distinct from the non-project task categories. |
| **FR-12** | The system SHALL pre-populate the time entry form for the current week based on the resource's prior week submission (same line items and hours as a starting template). |
| **FR-13** | The system SHALL maintain persistent memory of each resource's frequently used project/task combinations and use them to assist pre-population when no prior week submission exists. |
| **FR-15** | The system SHALL display a week view (Monday–Friday) allowing the resource to enter hours per day for each project/task line item. |

### Authentication & Authorization

| ID | Requirement |
|----|-------------|
| **FR-04** | The system SHALL authenticate all users via Active Directory (Entra ID) using single sign-on. |
| **FR-05** | The system SHALL enforce role-based access control with three levels: Resource (standard user), Manager, and Admin. |
| **FR-18** | The system SHALL allow Admins to assign, change, or revoke user roles (Resource, Manager, Admin). |

### Dashboards

| ID | Requirement |
|----|-------------|
| **FR-06** | The system SHALL provide a personal dashboard for each resource showing hours logged vs. estimated hours, with weekly and monthly views. |
| **FR-07** | The system SHALL provide a manager dashboard showing a team-level view of hours logged by direct reports, with sorting and filtering capabilities. |
| **FR-20** | The system SHALL include dashboard charts and visualizations for hours distribution by project, task type, and time period. |

### Reporting

| ID | Requirement |
|----|-------------|
| **FR-09** | The system SHALL provide a reporting module where any column in the report grid is sortable (ascending/descending). |
| **FR-10** | The system SHALL support report filtering by: resource name, project, task name, date range, week number, resource type (FTE/CNTR), role, and manager name. |
| **FR-11** | The system SHALL support report export to CSV, Excel (.xlsx), and PDF formats. |
| **FR-19** | The system SHALL allow managers to view and filter time entries for their direct reports. |

### Administration

| ID | Requirement |
|----|-------------|
| **FR-08** | The system SHALL provide an Admin panel for managing projects, task names, users, roles, and system settings. |
| **FR-16** | The system SHALL allow Admins to configure email reminder settings (enable/disable, schedule, template text). |
| **FR-17** | The system SHALL allow Admins to add, edit, and deactivate projects and task names. |

### Notifications

| ID | Requirement |
|----|-------------|
| **FR-14** | The system SHALL send an automated email notification every Monday at 12:00 PM CST to any resource who has not submitted time for the prior week AND to their manager. The email SHALL include a direct link to the time entry form for that week. |
### Approval & Status Workflow

| ID | Requirement |
|----|-------------|
| **FR-21** | The system SHALL support a time entry status workflow: Draft → Submitted → Approved. Entries in Draft or Submitted status are editable by the resource. Entries in Approved status are locked and read-only. |
| **FR-22** | The system SHALL include a notes/comments field on each time entry line item, allowing the resource to add free-text context for any entry. |
| **FR-23** | The system SHALL pull manager-to-resource relationships from Active Directory, with an Admin override capability for exceptions. |
| **FR-24** | The system SHALL support multi-week time entry, allowing resources to navigate to and submit time for any prior week (not limited to current/prior week only). |
| **FR-25** | The system SHALL define the standard work week as 40 hours. Hours totaling 45 or more in a week SHALL be visually highlighted in red on dashboards and reports. |
| **FR-26** | The system SHALL include a time entry approval capability where managers can approve submitted time entries for their direct reports. |
---

## 6. Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| **NFR-01** | All page loads and interactions SHALL complete within 2 seconds under normal load. |
| **NFR-02** | The system SHALL support a minimum of 200 concurrent users without performance degradation. |
| **NFR-03** | The UI SHALL conform to WCAG 2.1 Level AA accessibility standards. |
| **NFR-04** | The UI SHALL be responsive, supporting desktop and tablet screen sizes at minimum. |
| **NFR-05** | Authentication SHALL be handled exclusively via Microsoft Entra ID (Azure AD). |
| **NFR-06** | All communication SHALL be encrypted via HTTPS (TLS 1.2+). |
| **NFR-07** | Time entry data SHALL be retained for a minimum of 3 years. |
| **NFR-08** | Email delivery SHALL use **Microsoft Graph API** as the recommended default method (leveraging the existing Entra ID integration), with SMTP as a fallback option. |
| **NFR-09** | The UI SHALL have an appealing, modern, user-friendly design with intuitive navigation and clear visual hierarchy. |

---

## 7. Out of Scope

The following are explicitly **not included** in StarLog v1:

- **Payroll integration** — StarLog tracks time only; no payroll system feeds
- **Billing / invoicing** — No financial calculations or client billing
- **Native mobile app** — Responsive web design covers mobile/tablet; no iOS/Android app
- **Time-off approval workflows** — PTO is logged for tracking purposes only; approvals are handled outside StarLog
- **External PM tool integration** — No integration with Jira, Azure DevOps, or other project management tools in v1
- **Resource scheduling / forecasting** — StarLog captures actuals; capacity forecasting is a future enhancement
- **Multi-language / localization** — English only in v1

---

## 8. Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| SC-01 | Resources can log a full week of time in under 3 minutes | Timed user testing with pre-population enabled |
| SC-02 | Managers can generate a filtered team report in under 30 seconds | Timed user testing from report page load to export |
| SC-03 | 100% of users authenticate via Active Directory (Entra ID) | No local/manual accounts exist in the system |
| SC-04 | Missing time reminder emails are sent reliably every Monday at noon | Email delivery logs show 100% execution of scheduled job |
| SC-05 | Reports are exportable in all three formats | CSV, Excel (.xlsx), and PDF exports produce valid, correctly formatted files |
| SC-06 | Pre-population reduces weekly entry time by at least 50% vs. manual entry | Comparative timed testing: blank form vs. pre-populated form |
| SC-07 | All three user roles function correctly with proper access boundaries | Role-based access tests pass — no privilege escalation |
| SC-08 | Time entry approval workflow functions correctly end-to-end | Entries transition Draft → Submitted → Approved with proper locking; managers can approve direct reports' entries |

---

## 9. Resolved Decisions

All open questions from the initial draft have been resolved with user input.

| # | Question | Decision |
|---|----------|----------|
| OQ-01 | Should the Monday email reminder also notify the **manager** when a direct report hasn't submitted time? | **YES.** Both the resource AND their manager receive the Monday email reminder. |
| OQ-02 | Should we use a specific SMTP server or **Microsoft Graph API** for email delivery? | **Microsoft Graph API** is the recommended default (leverages existing Entra ID integration). SMTP remains as a fallback option. |
| OQ-03 | Should historical time entries be **editable** after submission, or **locked** after a configurable period? | Entries are editable while in Draft or Submitted status. Once **Approved** by a manager, entries are **locked and read-only**. This introduces a status workflow: Draft → Submitted → Approved. |
| OQ-04 | What is the standard work week (e.g., 40 hours) for flagging over/under reporting? | **40 hours** is the standard work week. Hours totaling **45 or more** in a week are **color-coded in red** on dashboards and reports as a visual warning. |
| OQ-05 | Should the "Other" non-project task category require a **description/notes** field? | **YES — expanded scope.** A notes/comments field is available on **every** time entry line item (not just "Other"), allowing free-text context for any entry. |
| OQ-06 | How should manager-to-report relationships be determined — pulled from AD attributes, or manually configured by Admins? | **Pull from Active Directory** as the primary source. Admins retain an override capability for exceptions. |
| OQ-07 | Is there a specific deadline for time submission each week (e.g., Friday EOD, Monday noon), or is the Monday reminder the only enforcement? | **Monday at 12:00 PM CST** is the submission deadline. The email reminder fires at this time for anyone who hasn't submitted. |
| OQ-08 | Should the system support **multi-week** time entry (e.g., catching up on past weeks), or only the current/prior week? | **YES.** Resources can navigate to and submit time for any prior week, not limited to current/prior week only. |

---

*End of SPEC.md*
