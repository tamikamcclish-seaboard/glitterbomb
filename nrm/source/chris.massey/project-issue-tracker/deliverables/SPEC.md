# Project Issue Tracker

> **Status:** Draft
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-06
> **Approved by:** Pending

---

## Overview

The **Project Issue Tracker** is an internal, multi-user web application that enables project teams to log, track, and resolve issues across one or more active projects. Each project maintains its own metadata, team roster, and milestone schedule. Issues are linked to milestones they are blocking, are attributed to the person who opened them, and carry a full chronological audit trail from creation through resolution. Team members authenticate using their existing Windows (Active Directory) credentials — no separate username or password is required. All issue data, attachments (files and forwarded emails), and project configuration are stored in a central SQL Server database, making the full project history available to the entire team in real time.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | IT Strategy, Governance & PMO |
| **Level 2 Capability** | Portfolio & Project Mgmt (PMO) |
| **Level 3 Sub-Capability** | Project Delivery Frameworks |
| **Rationale** | The application tracks project issues, milestones, and team assignments — core PMO activities. It does not manage financial or operational processes, placing it squarely in IT Strategy, Governance & PMO. |

---

## Role Concepts

The application has **two distinct and independent role systems**. All agents must understand the difference before designing or implementing any auth, UI, or data layer.

| Concept | Names | Purpose | Scope |
|---------|-------|---------|-------|
| **Security Role** | Admin / Member / Viewer | Controls what a user can *do* in the application (create, edit, view-only, manage settings, cross-project access) | A user may hold a different security role on each project they belong to, and may hold multiple distinct security roles across projects — the active session role is chosen at login (see Multi-Role Session Behavior below) |
| **Project Role** | Project Manager, Developer, Data Architect, etc. | Describes what a person *does on the project team* — their functional or professional responsibility | Application-wide — defined once, reusable across all projects |

### Security Roles (Access Control)
Assigned when a user is added to a project. Controls permissions within that project and is enforced server-side on every API endpoint.

- **Admin** — Full access: create/edit issues, manage team membership, configure project settings and milestones.
- **Member** — Standard contributor: create and edit issues, attach files, leave comments.
- **Viewer** — Read-only: view issues, milestones, and team roster; cannot create or modify any records.

### Multi-Role Session Behavior
A user may hold **different security roles on different projects** (e.g., Admin on "ERP Upgrade", Member on "Website Redesign"). If a user has more than one distinct security role across their active project memberships, they are presented a **Role Selection** screen at login to choose which role to act as for the session:

- Choosing **Admin** unlocks cross-project reporting and application-wide admin controls.
- Choosing **Member** or **Viewer** scopes the session to the projects where they hold that role, with no cross-project visibility.

A single-role user bypasses the Role Selection screen entirely and lands directly on the Dashboard. Users may also **switch their active session role at any time** without logging out, via a control in the navigation bar. Role switching never triggers re-authentication — the AD session token is preserved for the entire session; the application simply updates the active role context and refreshes the UI to reflect the new role's permissions.

### Project Roles (Functional / Professional Roles)
Maintained as a global application-level lookup list and assigned to team members on a per-project basis.

- Defined once at the application level by an Admin (Project Role Management screen).
- Reusable across any number of projects — no per-project duplication needed.
- Assigned to a team member when they are added to (or while they are on) a project.
- A team member may hold **one or more** project roles on a given project (e.g., someone who is both Technical Lead and Developer).
- Default seeded roles: Project Manager, Business Analyst, Developer, Data Architect.

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| **Project Admin** | Sets up and maintains projects, milestones, and team membership | Create new projects, configure milestones, manage who is on each team, assign roles |
| **Team Member** | Day-to-day contributor on one or more projects | Open issues, update issue details, attach files/emails, and resolve issues they own |
| **Project Manager / Viewer** | Oversees project health; read-only access | Monitor open issues, view milestone blocking status, track resolution velocity without editing records |

> **Assumption:** Every authenticated user (Windows AD account) can access the application. The Project Admin role is granted per-project by another Project Admin or by the application's global admin. Team Member is the default role for any user added to a project. Viewer access is granted explicitly and prevents any write operations.

---

## User Journeys

### Journey 1 — Setting Up a New Project

**Persona:** Project Admin
**Trigger:** A new initiative is starting and needs issue tracking in place before the team begins work.

1. Admin navigates to the **Project Setup** screen from the global navigation.
2. Admin fills in project metadata: name, description, start date, target end date, status (Planning / Active / On Hold / Closed), and selects one or more **owning organizational Teams** from the application-level team list.
3. Admin uses the **Project Members** sub-section of the Project Setup screen to add team members — searching by AD display name or email address. Each member is assigned a **security role** (Admin, Member, or Viewer) and one or more **project roles** (e.g., Project Manager, Developer, Data Architect) from the application-level project role list. Members can be added, edited, or removed exclusively within the Project Setup screen — there is no separate Project Members screen.
4. Admin defines milestones: name, description, target date, and optionally links milestones in a dependency chain.
5. Admin saves the project. The project immediately appears in the project list for all added team members.

**Success:** The new project is visible on the dashboard with correct metadata, at least one milestone, and the team roster populated.

---

### Journey 2 — Opening a New Issue

**Persona:** Team Member
**Trigger:** A defect, blocker, or open question is discovered that must be tracked to resolution.

1. Team member selects the relevant project from the **Projects screen**.
2. Team member clicks **New Issue** on the Issue List screen.
3. Team member fills in: title, description, severity (Critical / High / Medium / Low), priority (P1–P4), category (Bug / Task / Risk / Question), and selects which milestone(s) the issue is blocking.
4. System automatically records the **created date** (UTC) and **created by** (authenticated Windows user).
5. Team member optionally attaches one or more files or forwarded emails.
6. Team member saves the issue. The issue appears in the Issue List with status **Open**.

**Success:** Issue is visible to all project team members with the correct metadata, and the affected milestone(s) show the issue as a blocker.

---

### Journey 3 — Resolving an Issue

**Persona:** Team Member or Project Admin
**Trigger:** The underlying problem has been addressed and the issue can be closed.

1. Team member opens the **Issue Detail** screen for the targeted issue.
2. Team member updates the status to **Resolved**, enters resolution notes in the **Resolution** field.
3. Team member optionally attaches one or more files or emails as **resolution attachments**. These are flagged as resolution attachments (`IsResolutionAttachment = true`) and will appear in the dedicated Resolution section of the Issue Detail screen, separate from any general issue attachments.
4. System records the **resolved date** (UTC) and **resolved by** (authenticated Windows user).
5. System checks whether all issues blocking a milestone have been resolved; if so, the milestone is flagged as **Unblocked**.
6. Team member saves. The issue is moved out of the open queue.

**Success:** Issue status is Resolved with a populated resolved-by and resolved-date. Any resolution attachments appear in the Resolution section. The milestone no longer lists the issue as a blocker.

---

### Journey 4 — Attaching a File to an Issue

**Persona:** Team Member
**Trigger:** Supporting evidence (screenshot, document, log file) needs to be stored with the issue.

1. Team member opens an existing issue or creates a new one.
2. Team member clicks **Attach File** and selects one or more files from their workstation.
3. The file is uploaded to the server and a record is created linking the attachment to the issue, storing: original filename, file size, MIME type, uploader, and upload timestamp.
4. The attachment appears in the **Attachments** panel on the Issue Detail screen with a download link.

**Success:** File can be retrieved by any project team member via the issue's Attachments panel.

---

### Journey 5 — Attaching an Email to an Issue

**Persona:** Team Member
**Trigger:** A relevant email exchange needs to be preserved alongside the issue for context.

1. Team member exports or saves the email as an `.eml` or `.msg` file from their email client (Outlook).
2. Team member attaches the file to the issue using the same **Attach File** flow (Journey 4).
3. The application detects `.eml` / `.msg` MIME types and labels the attachment as **Email** in the Attachments panel (distinct visual indicator from generic file).
4. Any team member can open/download the email attachment directly from the issue.

**Success:** Email attachment is accessible from the issue and is visually distinct from other file types.

---

### Journey 6 — Reviewing a Milestone's Blocking Issues

**Persona:** Project Manager / Project Admin
**Trigger:** A milestone deadline is approaching and the PM needs to triage remaining blockers.

1. PM selects the project and navigates to the **Milestones** screen.
2. Each milestone shows: target date, days remaining, count of open blocking issues, and a status badge (On Track / At Risk / Blocked / Completed).
3. PM expands a milestone to see the list of blocking issues with their severity, owner, and age.
4. PM clicks an issue to open the Issue Detail screen for triage or reassignment.

**Success:** PM can identify all open blockers for every milestone in a single view without opening individual issues.

---

### Journey 7 — Searching and Filtering Issues

**Persona:** Any authenticated team member
**Trigger:** User needs to find a specific issue or a category of issues quickly.

1. User navigates to the **Issue List** either from the Dashboard or Projects screen.
2. User applies filters to see issues.
3. The list updates in real time to show matching issues.
4. User can sort by any column header.

**Success:** Filtering and searching return correct results; state is preserved if the user navigates away and returns.

---

### Journey 8 — Managing Project Role Definitions

**Persona:** Project Admin
**Trigger:** A new functional role needs to be available for assignment across projects, or an existing role definition needs to be updated or retired.

1. Admin navigates to the **Project Role Management** screen from the global navigation.
2. Admin views the list of all project role definitions, showing name, description, and active/inactive status.
3. Admin clicks **New Role**, enters a name and optional description, and saves.
4. The new role is immediately available for assignment when adding or editing team members in the Project Members sub-section of any project's Project Setup screen.
5. Admin can edit an existing role's name or description, or mark it **Inactive** to prevent future assignments while preserving all historical assignments.

**Success:** The new project role definition appears in the role list and is selectable when adding or editing team members on any project.

---

### Journey 9 — Logging In with Multiple Security Roles

**Persona:** Any user whose AD account is assigned to multiple projects with different security roles (or who holds the Admin security role on any project)
**Trigger:** User navigates to the application URL; Windows Authentication resolves their AD identity automatically.

1. Application resolves the user’s AD identity from the Windows/Entra ID session (no login form shown).
2. Application queries the user’s distinct security roles across all active project memberships.
3. **If the user has exactly one distinct security role** — session role is set automatically and the user lands directly on the **Project Selector / Dashboard**.
4. **If the user has more than one distinct security role** — the user is presented the **Role Selection** screen listing their available roles (e.g., "Admin", "Member").
5. User selects the role they want to act as for this session and clicks **Continue**.
6. Application sets the session role and redirects to the **Project Selector / Dashboard** with the appropriate scope applied (Admin session sees all projects; Member/Viewer session is scoped to the user’s assigned projects in that role).
7. From any screen, the user can click **Switch Role** in the navigation bar to return to the Role Selection screen and choose a different role without logging out. No re-authentication is required — the user's Windows/AD identity remains valid for the entire session; the application updates the active role context and refreshes the UI accordingly.

**Success:** A user with multiple roles sees the Role Selection screen and, after choosing, lands on the Dashboard scoped to the selected role. A mid-session role switch immediately re-applies the new scope to all views.

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| **F1** | The system must support multiple projects, each with independent metadata, team rosters, milestones, and issue queues. | Must |
| **F2** | The system must authenticate users via Windows Authentication (Active Directory / Entra ID) — no separate login screen or password entry. | Must |
| **F3** | The system must enforce role-based access: Project Admin can manage project config and team membership; Team Member can create and update issues; Viewer can read but not write. | Must |
| **F4** | The system must provide a **Project Setup** screen where Project Admins can create and edit project name, description, start date, target end date, and project status. | Must |
| **F5** | The system must allow Project Admins to add, edit, and remove team members per project, assigning each member a role (Admin / Member / Viewer). | Must |
| **F6** | The system must allow Project Admins to create, edit, and close milestones. Each milestone must have a name, description, and target date. Milestones may optionally be linked in a predecessor/successor dependency chain within the same project. | Must |
| **F7** | The system must allow issues to be associated with one or more milestones that the issue is blocking. | Must |
| **F8** | The system must automatically record the created date (UTC) and created-by user (from Windows identity) when an issue is saved for the first time. | Must |
| **F9** | The system must automatically record the resolved date (UTC) and resolved-by user when an issue's status is set to Resolved or Closed. | Must |
| **F10** | The system must support the following issue fields: IssueNumber (auto-assigned; displayed as the full human-readable reference ProjectCode + IssueNumber, e.g., "HRDATA-01 / #12"), Title, Description (rich text supported), Status, Severity (Critical / High / Medium / Low), Priority (P1–P4), Category (Bug / Task / Risk / Question), Assignee (any AD user in the organization), Milestone (the single milestone this issue is blocking, if any), Resolution notes. | Must |
| **F11** | The system must support the following issue statuses and enforce a valid lifecycle: Open → In Progress → Resolved → Closed. Reopening Closed issues back to Open must be allowed. | Must |
| **F12** | The system must allow file attachments to be uploaded and stored against an issue, with metadata: filename, size, MIME type, uploader, timestamp. | Must |
| **F13** | The system must detect `.eml` and `.msg` file types and display email attachments with a distinct **Email** label in the Attachments panel. | Must |
| **F14** | The system must provide an **Issue List** screen with filtering by status, severity, priority, milestone, category, assignee, and date range, plus free-text search across title and description. | Must |
| **F15** | The system must provide an **Issue Detail** screen showing all issue fields, full comment/activity history, and the Attachments panel with download links. | Must |
| **F16** | The system must provide a **Milestones** screen showing each milestone's target date, days remaining, count of open blockers, and a status badge (On Track / At Risk / Blocked / Completed). | Must |
| **F17** | The milestone status badge must update automatically: **Blocked** if any linked issue is Open or In Progress; **Completed** when target date is set and no open issues remain; **At Risk** if the milestone target date is within 7 days and open blockers exist; **On Track** otherwise. | Must |
| **F18** | The system must maintain an activity log (comment thread) per issue, recording the author and timestamp of each update. | Must |
| **F19** | The system must allow users to leave comments on issues without changing status or other fields (narrative updates). | Must |
| **F20** | The system must support multiple concurrent users viewing and editing issues without data corruption (optimistic concurrency or equivalent). | Must |
| **F21** | The system must allow a user to belong to multiple projects simultaneously with independent roles per project. | Must |
| **F22** | The system must provide a global **Project Selector** (e.g., dropdown in navigation) allowing users to switch between their assigned projects. | Must |
| **F23** | The system should send in-app notifications when an issue is assigned to a user or when a comment is added to an issue they own. Email notification delivery is deferred to a future version. | Should |
| **F24** | File upload size must be limited to a configurable maximum (default: 25 MB per file, 100 MB per issue). | Must |
| **F25** | The system should allow Project Admins to set a project status of Closed, which makes the project read-only for Team Members and Viewers. | Should |
| **F26** | The system could support issue linking (e.g., "blocks", "is blocked by", "related to") for tracking dependencies between issues. | Must |
| **F27** | The system could provide a dashboard view per project showing open issue counts by status, severity, and milestone. | Should |
| **F28** | The system must provide a global **Project Role Management** screen where Admins can create, edit, and deactivate project role definitions (name, description, isActive). | Must |
| **F29** | Project role definitions must be application-level — not scoped to a single project — and must be reusable across all projects without duplication. | Must |
| **F30** | When adding or editing a team member on a project, Admins must be able to assign one or more project roles to that member from the global project role list. | Must |
| **F31** | A team member may hold multiple project roles on the same project simultaneously (e.g., Project Manager and Business Analyst). | Must |
| **F32** | The Project Members sub-section of the Project Setup screen must display the project role(s) assigned to each team member alongside their security role. | Must |
| **F33** | Issues must be assigned to a specific person. The assignee may be any AD user in the organization and is not restricted to current project team members. Assignment to a project role is not supported. | Must |
| **F34** | The system must seed the following default project roles on first run: Project Manager, Business Analyst, Developer, Data Architect. | Must |
| **F35** | Admins must be able to create, edit, and deactivate organizational team definitions (name, description, isActive). | Must |
| **F36** | Organizational team definitions must be application-level — not scoped to a single project — and reusable across all projects. | Must |
| **F37** | A project must be assigned at least one owning organizational team at creation. Teams may be added or removed from a project at any time after creation — not only during initial setup. At least one team assignment is always required — the last remaining team assignment on a project cannot be removed. | Must |
| **F38** | The assigned team name must be visible on the Project Detail screen and in the Project List / Dashboard. | Must |
| **F39** | The system must provide a **Project Status Report** generating a rich-text formatted summary for a selected project. The report renders in-screen and includes: (1) project code, name, status, start/end dates, and assigned teams; (2) a milestones table with name and status; (3) an issues table with issue reference, title, status, severity, priority, assignee, milestone, and category. The report is formatted as styled HTML and includes a "Copy for Email" button that copies the content to the clipboard, preserving rich-text formatting suitable for pasting directly into an email client such as Microsoft Outlook. Accessible to all roles for projects they are a member of. | Must |
| **F44** | Users who hold more than one distinct security role across their active project memberships must be presented a **Role Selection** screen immediately after authentication, before reaching the Dashboard. | Must |
| **F45** | Users who hold exactly one distinct security role must bypass the Role Selection screen and land directly on the Dashboard. | Must |
| **F46** | Users must be able to switch their active session role at any time without logging out, via a **Switch Role** control accessible from the navigation bar. The Switch Role control is always visible in the navigation bar for all authenticated users, but is non-interactive (greyed out / not selectable) when the user has only one distinct security role. Role switching does not require re-authentication — the user's Windows identity remains valid for the entire session; only the active session role context is updated. The UI refreshes to reflect the newly selected role's permissions. | Must |
| **F48** | When resolving an issue, the user may attach one or more files and/or emails. These attachments are stored with `IsResolutionAttachment = true`, flagging them as resolution attachments that are distinct from general issue attachments. | Must |
| **F49** | Resolution attachments must be displayed in a dedicated **Resolution** section on the Issue Detail screen, separate from the general Attachments section. Both sections follow the same file-type detection rules (F13) and size limits (F24). | Must |
| **F50** | After an issue is resolved, an Admin or the original resolver (the user recorded in `ResolvedByUpn`) may add additional resolution attachments without re-opening the issue. | Should |
| **F51** | The application must include an embedded AI chat assistant accessible from the main dashboard. | Must |
| **F52** | The AI assistant must be powered by Azure OpenAI (GPT-4) using a Retrieval-Augmented Generation (RAG) pattern, querying only data the logged-in user is authorized to see under their current session role. | Must |
| **F53** | The AI assistant must support natural-language questions about issues, milestones, projects, team workloads, and resolution history scoped to the user's access (e.g., "How many open issues do I have this week?", "Which milestones are currently blocked?", "Show me all critical issues across my projects"). | Must |
| **F54** | The AI assistant must be read-only in v1 — it cannot create, edit, or delete any data. | Must |
| **F55** | The AI assistant must enforce the same role-based data scoping as the rest of the application — an Admin session may receive cross-project answers; Member/Viewer session answers are scoped strictly to their assigned projects. | Must |
| **F56** | Chat conversation history persists for the current browser session only and is not stored in the database. | Must |
| **F57** | The Project Setup screen's Project Members sub-section is the **exclusive location** for managing project team membership — there is no separate Project Members screen. Admins add, edit, and remove project team members exclusively within this sub-section. When adding a member, the user is presented with a form collecting: (1) team member search/lookup by name or AD UPN, (2) Security Role (Admin / Member / Viewer), and (3) Project Role(s) — multi-select from the application-level project role list. | Must |
| **F58** | The application must provide a **Project List** screen accessible from the sidebar Settings menu, showing all projects the user is authorized to view, with summary metadata (code, name, status, teams, start date, target end date, open issue count). Admins and Members can access this screen; Viewers cannot. | Must |
| **F59** | The Project Setup form (create/edit) is accessible only from the Project List screen — via the "+  Create New Project" button (Admin only) or the Edit action on an existing project row. It is not directly accessible from the sidebar. | Must |
| **F61** | The system must capture and display an **Assigned Project Manager** for each project. The Project Manager field must be completed when creating or editing a project (required field), selected from the Active Directory user directory via type-ahead search. The assigned Project Manager must be visible in: (1) the project metadata header on the Projects screen; (2) the Project Setup form; (3) the Project List screen; (4) the Project Status Report. | Must |
---

## Reports

The application provides a single reporting output. Reports are accessed from the **Reports** menu in the application navigation.

| ID | Report Name | Scope | Access |
|---|---|---|---|
| **R1** | Project Status Report | Rich-text formatted summary of a single selected project — project details, milestones, and issues | All roles (scoped to projects the user is a member of) |

**Access rule:** Non-admin session users can only generate reports for projects they are an active member of. Admin-session users can generate reports for any project.

**Format:** The report is rendered as styled HTML within the application and can be copied to the clipboard in rich-text format (HTML + plain text) for direct pasting into email clients such as Microsoft Outlook.

---

## AI Assistant

The application includes an **embedded AI chat assistant** accessible from the main dashboard as a **fixed bottom panel**. The assistant answers natural-language questions about projects, issues, milestones, team workloads, and resolution history. It is powered by **Azure OpenAI (GPT-4)** using a **Retrieval-Augmented Generation (RAG)** pattern — the backend retrieves only the data records the logged-in user is permitted to see, constructs a context payload, and submits it to the Azure OpenAI API to generate a response. No direct database connection is exposed to the model.

**Security scoping is non-negotiable:** the RAG retrieval layer applies the same RBAC rules as every other API endpoint. Admin session users may receive cross-project answers; Member/Viewer session users receive answers scoped solely to their assigned projects. The assistant never surfaces data outside the user's current session role permissions.

**v1 constraints:** The assistant is read-only — it cannot create, edit, or delete any records. Conversation history is maintained in browser memory for the duration of the current session only and is never persisted to the database.

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| **NF1** | Authentication | Windows Authentication via Active Directory / Entra ID (Azure AD). No custom login screen. Users are identified by their AD account. |
| **NF2** | Authorization | Role-based access control (RBAC) enforced server-side on every API endpoint. Roles are scoped per project. |
| **NF3** | Security | All API endpoints require authentication. File uploads scanned for MIME type; stored outside the web root. No unauthenticated routes except the auth handshake. OWASP Top 10 mitigations applied (input validation, parameterized queries, CSRF protection, secure headers). |
| **NF4** | Database | SQL Server (Azure SQL Database or on-premises SQL Server 2019+). All issue, project, and attachment metadata stored in relational tables. Binary attachment data stored in the file system or Azure Blob Storage — not in the database row. |
| **NF5** | Performance | Issue List loads within 2 seconds for up to 1,000 issues per project. File upload progress is shown to the user. No synchronous blocking calls on the UI thread. |
| **NF6** | Concurrency | Application supports at least 50 concurrent users without degradation. Optimistic concurrency on issue saves to prevent last-write-wins data loss. |
| **NF7** | Accessibility | WCAG 2.1 AA compliance on all screens. Keyboard navigation supported throughout. |
| **NF8** | Hosting | Internal network or Azure-hosted (to be decided by Architect). Must be reachable from all corporate workstations on the domain. |
| **NF9** | Data Retention | Issue and project data retained indefinitely unless explicitly deleted by a Project Admin. Soft-delete preferred over hard-delete to preserve audit history. |
| **NF10** | Audit | All issue state changes (status, assignee, milestone linkage, resolution) are recorded with user identity and timestamp in the activity log. |
| **NF11** | Browser Support | Latest versions of Microsoft Edge (primary), Google Chrome, and Mozilla Firefox. IE11 not required. |
| **NF12** | Backup | Database backup frequency and retention to follow existing corporate SQL Server backup policy. |
| **NF-AI1** | AI Security | Azure OpenAI API calls must be authenticated via managed identity or an API key stored in Azure Key Vault — API keys must never be hardcoded in source code or configuration files. |
| **NF-AI2** | AI Data Privacy | No issue data, user data, or attachment content is sent to Azure OpenAI in a form that could expose PII beyond what is strictly necessary to answer the query. Attachment binary content must not be included in RAG context payloads. No topic or field restrictions are applied to AI responses beyond the existing RBAC scoping rules — any data the current user is permitted to access may be included in AI context and responses. |

---

## Data Model (Entities)

> This section captures the core entities the Architect and Developer will use to design the database schema. Field names are logical; the Developer applies naming conventions.

> **Note:** Business definitions describe each entity in plain business terms. Each entity's **business key** — the attribute or combination of attributes that uniquely identifies it from a business perspective — is defined below. Whether surrogate keys are used in addition to business keys is an implementation decision deferred to the Developer. Physical data types and foreign key column names are also deferred to the Developer.

### Project

A Project is a tracked body of work with a defined scope, team, and set of milestones. It is the top-level container for issues, team members, and milestones — every issue belongs to exactly one project. A project may be owned by one or more organizational teams, which provides visibility into which departments or groups are responsible for the work. Projects progress through a defined lifecycle from Planning through Active to Closed.

**Business Key:** `ProjectCode` — A short, unique alphanumeric code assigned to the project at creation (e.g., "HRDATA-01"). Must be unique across the application.

| Field | Description |
|-------|-------------|
| ProjectCode | Required. A short, unique alphanumeric code assigned at project creation. Used to identify the project in reports and issue references (e.g., "HRDATA-01"). Must be unique across all projects in the application. |
| Name | Required. The display name of the project. Must be unique across the organization. |
| Description | Optional. A summary description of the project's purpose and scope. |
| ProjectManagerUpn | Required. The UPN (User Principal Name) of the person assigned as Project Manager for this project. Must be a valid Active Directory user. Displayed as the user's display name throughout the application. Set on project creation and editable by Admin users. |
| StartDate | Required. The date on which the project officially begins. |
| TargetEndDate | Optional. The expected completion date for the project. |
| Status | Required. Current lifecycle state of the project. Allowed values: Planning, Active, On Hold, Closed. |
| CreatedBy | Required. The AD User Principal Name of the user who created the project. Auto-set to the current user's AD identity on creation. |
| CreatedDate | Required. UTC timestamp recorded automatically when the project is created. |

### Team (Application-level Lookup)

A Team is an organizational unit — such as a department or functional group — that is responsible for one or more projects. Teams are defined at the application level and assigned to projects at creation time. They provide organizational context and ownership visibility across the portfolio, making it clear which part of the organization is accountable for each body of work.

**Business Key:** `Name` — The team's name must be unique across the application.

| Field | Description |
|-------|-------------|
| Name | Required. The display name of the team. Must be unique across the application (e.g., "Data Engineering Team", "Finance IT Team"). |
| Description | Optional. A brief description of the team's function or scope. |
| IsActive | Required. Indicates whether the team is currently active. Inactive teams cannot be assigned to new projects but are preserved for historical records. Defaults to true. |
| CreatedBy | Required. The AD User Principal Name of the user who created this team record. Auto-set to the current user's AD identity on creation. |
| CreatedDate | Required. UTC timestamp recorded automatically when the team record is created. |

### ProjectTeam (join table)

A ProjectTeam is the assignment of an organizational team to a project. A project may be owned by multiple teams. This entity records which teams are responsible for a given project, providing multi-team ownership visibility across the portfolio. At least one ProjectTeam record must exist for every project at all times.

**Business Key:** `Project + Team` — The combination of the project and the team uniquely identifies a team assignment. The same team cannot be assigned to the same project more than once.

| Field | Description |
|-------|-------------|
| Project | Required. References the project being assigned a team. |
| Team | Required. References the organizational team being assigned to the project. |
| AssignedBy | Required. The AD User Principal Name of the user who made the assignment. |
| AssignedDate | Required. UTC timestamp recorded automatically when the assignment is made. |

### Team Member (ProjectMember)

A ProjectMember is a person who has been granted access to a specific project. A project member has both a security role (controlling what they can do in the application) and one or more project roles (describing their functional responsibility on the team). A person may be a member of multiple projects simultaneously, with independent roles and access rights on each project.

**Business Key:** `Project + UserUpn` — The combination of the project and the member's AD User Principal Name uniquely identifies a project membership. A person can only be a member of a given project once.

| Field | Description |
|-------|-------------|
| UserUpn | Required. The AD User Principal Name of the team member. |
| DisplayName | Required. The display name of the team member, resolved from AD at the time they are added. |
| Role | Required. The security role assigned to this member on this project. Controls what the user can do within the project. Allowed values: Admin, Member, Viewer. |
| AddedBy | Required. The AD User Principal Name of the Admin who added this member to the project. |
| AddedDate | Required. UTC timestamp recorded automatically when the member is added. |
| IsActive | Required. Indicates whether this membership is currently active. Set to false when a member is removed (soft-delete). Defaults to true. |

> **Note:** `Role` above is the **security/access role** (Admin / Member / Viewer). Functional team roles (e.g., Developer, Data Architect) are tracked separately in the `ProjectMemberRole` join table below.

### ProjectRole (Application-level Lookup)

A ProjectRole is a functional role definition describing the type of work a person performs on a project — for example, Project Manager, Developer, or Business Analyst. Project roles are defined at the application level and are reusable across all projects without duplication. They are distinct from security roles, which control application permissions rather than reflecting professional responsibilities.

**Business Key:** `Name` — The role name must be unique across the application (e.g., "Developer", "Business Analyst").

| Field | Description |
|-------|-------------|
| Name | Required. The name of the role. Must be unique across the application (e.g., "Developer", "Data Architect"). |
| Description | Optional. A plain-English description of the role's responsibilities. |
| IsActive | Required. Indicates whether this role is currently available for assignment. Inactive roles cannot be assigned to new team members but are preserved for historical records. Defaults to true. |
| CreatedBy | Required. The AD User Principal Name of the user who created this role definition. Auto-set to the current user's AD identity on creation. |
| CreatedDate | Required. UTC timestamp recorded automatically when the role definition is created. |

### ProjectMemberRole (join table)

A ProjectMemberRole is the assignment of a project role to a specific project member. A project member may hold multiple project roles on the same project simultaneously — for example, a person may be both Developer and Data Architect on the same project. This entity records who established the assignment and when, linking a project member to a specific project role definition.

**Business Key:** `ProjectMember + ProjectRole` — The combination of the project member and the project role uniquely identifies a role assignment. A member cannot be assigned the same project role twice on the same project.

| Field | Description |
|-------|-------------|
| AssignedBy | Required. The AD User Principal Name of the Admin who made this role assignment. |
| AssignedDate | Required. UTC timestamp recorded automatically when the role assignment is made. |

### Milestone

A Milestone is a significant checkpoint or deliverable within a project that marks progress toward the project's goal. Milestones belong to exactly one project and have target dates. They can be blocked by one or more open issues, giving the team real-time visibility into delivery risk. Tracking milestone blockers allows Project Managers to triage open issues before a deadline is missed.

**Business Key:** `Project + Name` — Milestone names must be unique within a project. The same name may be reused across different projects.

| Field | Description |
|-------|-------------|
| Name | Required. The display name of the milestone. |
| Description | Optional. A plain-text description of the milestone's objectives and success criteria. Helps team members understand what must be achieved for the milestone to be considered complete. |
| StartDate | Optional. The date the milestone work is expected to begin. Provides a planned duration window alongside the Target Date. |
| TargetDate | Required. The planned completion date for this milestone. |
| Status | Required. The current health status of the milestone. Computed from linked open issues and target date proximity. Allowed values: On Track, At Risk, Blocked, Completed. |
| PredecessorMilestone | Optional. References the milestone within the same project that must be completed before this milestone begins. Null if no predecessor exists. Supports predecessor/successor dependency chains within a project. |
| CreatedBy | Required. The AD User Principal Name of the user who created the milestone. Auto-set to the current user's AD identity on creation. |
| CreatedDate | Required. UTC timestamp recorded automatically when the milestone is created. |

### Issue

An Issue is the central tracking unit of the application. It represents a problem, task, risk, or question that must be resolved within the context of a project — every issue belongs to exactly one project. Every issue may be assigned to any AD user in the organization (not restricted to project team members) and may be linked to one or more milestones it is blocking. Issues progress through a defined lifecycle from Open through In Progress to Resolved or Closed, and carry a full audit trail from creation through resolution.

**Business Key:** `Project + IssueNumber` — Each issue within a project is assigned a sequential issue number (e.g., Issue #1, #2, #3). Issue numbers are unique within a project but not across projects. The business key is the project combined with the issue number (e.g., "HRDATA-01 / #12").

| Field | Description |
|-------|-------------|
| IssueNumber | Required. A sequential number assigned automatically when an issue is created within a project. Unique within the project. Combined with the ProjectCode, forms the full issue reference (e.g., "HRDATA-01 / #12"). |
| Title | Required. A short summary or headline for the issue. |
| Description | Optional. The full description of the issue. Supports rich text or Markdown. |
| Status | Required. Current lifecycle state of the issue. Allowed values: Open, In Progress, Resolved, Closed. |
| Severity | Required. The impact level of the issue. Allowed values: Critical, High, Medium, Low. |
| Priority | Required. The urgency ranking of the issue. Allowed values: P1 (highest) through P4 (lowest). |
| Category | Required. The type or classification of the issue. Allowed values: Bug, Task, Risk, Question. |
| Milestone | Optional. The single milestone that this issue is blocking, if any. Captured at issue creation and editable thereafter. Stored via the IssueMilestone join table. An issue may have no milestone association. |
| AssigneeUpn | Optional. The AD User Principal Name of the person assigned to this issue. May be any AD user in the organization — not restricted to current project team members. |
| ResolutionNotes | Optional. Free-text notes explaining how the issue was resolved. Populated when the issue status is set to Resolved or Closed. |
| CreatedByUpn | Required. The AD User Principal Name of the user who opened the issue. Auto-set to the current user's AD identity on creation. |
| CreatedDate | Required. UTC timestamp recorded automatically when the issue is created. |
| ResolvedByUpn | Optional. The AD User Principal Name of the user who resolved the issue. Auto-set when the issue status transitions to Resolved. |
| ResolvedDate | Optional. UTC timestamp recorded automatically when the issue is resolved. |
| RowVersion | Required. A concurrency token used to detect and prevent conflicting concurrent edits (optimistic concurrency). |

### IssueMilestone (join table)

An IssueMilestone records the relationship between an issue and the single milestone it is blocking, if any. An issue may block at most one milestone. This entity captures when the association was established and by whom.

**Business Key:** `Issue` — Each issue may be associated with at most one milestone. The issue itself is the unique identifier for this relationship.

| Field | Description |
|-------|-------------|
| LinkedBy | Required. The AD User Principal Name of the user who established this link. |
| LinkedDate | Required. UTC timestamp recorded automatically when the link is created. |

### Attachment

An Attachment is a file or email message attached to an issue to provide supporting evidence, context, or documentation. Attachments belong to exactly one issue and may be general — added at any time during the issue lifecycle — or resolution-specific, added when the issue is resolved to document the fix. Attachment content is stored securely and is accessible only to project members with access to the related issue.

**Business Key:** `Issue + FileName + UploadedDate` — The combination of the issue, the file name, and the upload timestamp uniquely identifies an attachment. Duplicate file names on the same issue uploaded at different times are permitted.

| Field | Description |
|-------|-------------|
| OriginalFilename | Required. The original filename as provided by the uploader. |
| StoragePath | Required. The internal storage path or Blob Storage URI where the file is stored. Not exposed directly to the client. |
| MimeType | Required. The MIME type of the uploaded file, used for file-type detection and display labeling. |
| FileSizeBytes | Required. The size of the uploaded file in bytes. |
| AttachmentType | Required. Indicates whether the attachment is a generic file or an email export. Allowed values: File, Email (Email applies to .eml and .msg uploads). |
| IsResolutionAttachment | Required. Indicates whether this attachment was added at resolution time (true) or is a general issue attachment (false). Defaults to false. Resolution attachments are displayed in the dedicated Resolution section on the Issue Detail screen, separate from general attachments. |
| UploadedByUpn | Required. The AD User Principal Name of the user who uploaded the file. |
| UploadedDate | Required. UTC timestamp recorded automatically when the file is uploaded. |

### IssueComment (Activity Log)

An IssueComment is a narrative comment left on an issue by a team member. Comments allow the team to communicate about an issue without changing its status or other fields. All comments are timestamped and attributed to their author, and the comment thread forms part of the issue's complete activity history. Comments belong to exactly one issue and are never edited once saved — they form an immutable record of the discussion.

**Business Key:** `Issue + Author + CommentDate` — The combination of the issue, the commenting user, and the timestamp uniquely identifies a comment.

| Field | Description |
|-------|-------------|
| CommentText | Required. The body of the comment or activity log entry. Rich text is supported. |
| AuthorUpn | Required. The AD User Principal Name of the user who authored the comment. Auto-set to the current user's AD identity when the comment is saved. |
| CreatedDate | Required. UTC timestamp recorded automatically when the comment is posted. |
| IsSystemGenerated | Required. Indicates whether this entry was generated automatically by the system (e.g., a status-change notification) rather than authored by a user. Defaults to false. |

---

## Screens / Views

| Screen | Access Role | Purpose |
|--------|-------------|---------|
| **Project Selector / Dashboard** | All | Landing page — list of user's projects with summary stats |
| **Project List** | Admin (full); Member (read-only, no Create/Edit/Delete); Viewer (hidden) | Summary table of all projects the user can access, showing Project Code, Name, Status, Teams, Start Date, Target End Date, and Open Issue count. Entry point for creating or editing projects. Accessible from Settings → Projects in the sidebar. Admins see the "+  Create New Project" button and Edit/Delete actions per row; Members see the table read-only with no create, edit, or delete controls; Viewers cannot access this screen. |
| **Project Setup** | Admin | Opened from the Project List screen only — via the "+ Create New Project" button or the Edit action on an existing project row. Not directly accessible from the sidebar. Used for both creating new projects and editing existing ones. Create and edit project metadata, team roster, milestones. Team assignment uses an **interactive add/remove pattern**: currently assigned teams are displayed as removable tags; an **Add Team** button opens a selector to choose from the application-level teams list; each tag has an individual remove control. The remove control is disabled when only one team remains assigned (at least one team is always required). Includes a **Project Members** sub-section where Admins can add, edit, and remove team members (with security role and project role assignments) exclusively within the setup screen — this is the only location in the application where project members are managed. The Project Members sub-section is visible to Admins and Members only; Viewers cannot access it. Milestones are added and edited via a **form (modal)** that includes: Name (required), Description (optional), Start Date (optional), Target Date (required), Status, and Predecessor Milestone (optional). |
| **Issue List** | All | Filterable, sortable list of issues for the selected project |
| **Issue Detail / Edit** | Member + Admin (write); Viewer (read) | Full issue view with fields, comments, and two attachment areas: a general **Attachments** section (all non-resolution attachments) and a **Resolution** section (resolution attachments, visible once the issue is Resolved or Closed) |
| **New Issue** | Member + Admin | Form to create a new issue |
| **Milestones** | All | Milestone status board with blocking issue drill-down. Clicking **+ Add Milestone** or **Edit** on an existing milestone opens an inline form/modal with fields: Name (required), Description (optional), Start Date (optional), Target Date (required), Status, and Predecessor Milestone (optional). |
| **Project Role Management** | Admin | Create, edit, and deactivate application-level project role definitions |
| **Teams** | Admin | Create, edit, and deactivate application-level organizational team definitions (the owning team assigned to each project) |
| **Attachment Viewer** | All | Download/preview attachments linked to an issue |
| **Role Selection** | All (authenticated) | Shown at login when a user holds more than one distinct security role; also accessible mid-session via the Switch Role control in the navigation bar (always visible but non-interactive for single-role users) |
| **AI Chat Panel** | All (authenticated) | Embedded read-only chat panel accessible from the Dashboard; persists across navigation within a session; conversation history is session-only and not stored in the database |

---

## Seed Data

| # | Entity | Volume | Description |
|---|--------|--------|-------------|
| SD1 | Projects | 2 | "Website Redesign" (Active) and "ERP Upgrade" (Planning) — realistic names and descriptions |
| SD2 | Team Members | 5 per project | Fictional AD usernames (e.g., `jsmith@corp.local`) with mixed roles |
| SD3 | Milestones | 3–4 per project | Named milestones with target dates spread across the next 6 months |
| SD4 | Issues | 20 per project | Mix of statuses (Open, In Progress, Resolved), severities, and categories; some resolved with resolution notes |
| SD5 | Attachments | 5 total | 3 sample PDF files, 2 `.eml` files — linked to existing seed issues |
| SD6 | Comments | 2–3 per issue | Short realistic narrative comments attributed to seed team members |
| SD7 | Project Roles | 4 | Default application-level project role definitions: Project Manager, Business Analyst, Developer, Data Architect |
| SD8 | Teams | 3 | Example organizational teams: "Data Engineering Team", "Finance IT Team", "Infrastructure Team" — one assigned to each seed project |

**Seed data principles:** All usernames and display names are fictional. No real PII. Dates relative to 2026-04-06. Issues reference valid seed milestones and team members.

---

## Out of Scope

- **Email notification delivery** — The system does not send outbound email or calendar invites. In-app notifications are a *Should* requirement (F23); full email delivery is out of scope for v1.
- **Time tracking / effort logging** — No hours-worked or time-spent fields on issues.
- **Third-party integrations** — No GitHub, Jira, Azure DevOps, or ServiceNow integration.
- **Mobile native app** — The web application must be usable on mobile browsers, but no iOS/Android native application is in scope.
- **Gantt / timeline charts** — Milestone targets and dates are shown in list/board form only; no Gantt rendering.
- **Automated testing / CI-CD pipeline** — Application delivery infrastructure is not in scope for the spec; that is handled by the Release Manager.
- **User provisioning** — The application does not create or manage AD accounts. It only consumes AD identity for authentication.
- **Billing, cost tracking, or financial data** — The tracker is for issues only, not project financials.
- **SLA enforcement / escalation automation** — No automated escalation rules or SLA breach alerting in v1.

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| **S1** | All seven user journeys can be completed end-to-end by a real team member | Manual walkthrough by at least two different AD users passes without errors |
| **S2** | Windows Authentication works — no login form appears; user identity is resolved from the browser session | Verified on domain-joined workstation; user display name appears in the app header |
| **S3** | Issues are persisted in SQL Server and survive application restart | Issue created in one browser session is accessible in another session after IIS/app recycle |
| **S4** | File and email attachments upload successfully and are downloadable | Upload a PDF and a .msg file; both are downloadable by a second user |
| **S5** | Milestone blocking status updates correctly when issues are opened and resolved | Open an issue linked to milestone → milestone shows Blocked; resolve the issue → milestone shows On Track |
| **S6** | Role-based access is enforced | A Viewer account cannot create or edit an issue (returns HTTP 403); a Member can |
| **S7** | All automated tests pass | Unit and integration test suites pass with ≥ 80% code coverage |
| **S8** | Application is deployed and accessible on the corporate network | URL is reachable from any domain-joined workstation |

---

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|
| **Q1** | **Hosting target:** Cloud (Azure — App Service + Azure SQL) or on-premises (IIS + SQL Server)? This determines whether Windows Auth is classic NTLM/Kerberos (on-prem IIS) or Entra ID SSO (Azure). | User | Resolved — deferred to Architect in Phase 3 (platform classification). |
| **Q2** | **Windows Auth mechanism:** If hosted on Azure, should authentication use Entra ID (Azure AD) SSO — which is the modern equivalent of Windows Auth for web apps — or is on-premises IIS hosting with NTLM required? | User / Architect | Pending |
| **Q3** | **File storage:** Should attachment binaries be stored in the file system (UNC share / local disk) or Azure Blob Storage? Azure Blob is recommended if cloud-hosted; file share if on-prem. | Architect | Pending |
| **Q4** | **Notification delivery (F23):** v1 in-app notifications only, or should email notifications via SMTP also be delivered in v1? | User | Resolved — in-app notifications only in v1; email notifications deferred to a future version. F23 updated. |
| **Q5** | **Issue number format:** Should issues have a human-readable identifier (e.g., `WR-001` for Website Redesign project issue #1) in addition to an internal GUID/int? | User | Resolved — issue references are human-readable: ProjectCode + IssueNumber (e.g., "HRDATA-01 / #12"). F10 updated to include IssueNumber in the displayed field list. |
| **Q6** | **Assignee scope:** Can an issue be assigned to any AD user (even someone not on the project team), or only to current project team members? | User | Resolved — any AD user in the organization may be assigned to an issue; not restricted to project members. F33 and Issue AssigneeUpn field updated. |
| **Q7** | **Rich text in descriptions:** Should issue descriptions and resolution notes support rich text (bold, lists, code blocks) or plain text only? | User | Resolved — rich text supported in issue descriptions and comments. Issue Description field already reflects this; IssueComment CommentText updated. |
| **Q8** | **Milestone dependency chains:** The setup journey mentions linking milestones in a dependency chain. Is this a v1 requirement or a future enhancement? | User | Resolved — v1 requirement. F6 updated to include dependency chain support; Milestone entity updated with PredecessorMilestone field. |
| **Q9** | **Maximum number of projects / users:** Are there scale expectations beyond the 50 concurrent users assumption documented in NF6? | User | Resolved — 50 concurrent users confirmed. NF6 value of 50 stands. |
| **Q10** | **AD user lookup:** When adding team members, should the application search AD / Entra ID directly (requires Graph API or LDAP access) or allow manual entry of UPN strings? | Architect | Pending |
| **Q11** | **Project role assignment UX:** Should the UI allow assigning multiple project roles in a single interaction (multi-select), or is one role per team member per project sufficient for v1? | User | Resolved — multi-select confirmed. F30, F31, and ProjectMemberRole already reflect multi-role assignment per team member. |
| **Q12** | **Issue assignment by role (F33):** When an issue is assigned to a project role, should the system notify all team members currently holding that role, or only the first/primary role holder? | User | Resolved — not applicable. Issues are assigned to persons only (F33 revised). |
| **Q13** | **Project team cardinality:** Can a project be assigned to more than one organizational team, or is a single owning team the correct constraint? | User | Resolved — a project can belong to multiple teams. ProjectTeam join entity added; Project entity updated; F37 updated; Project Setup screen and Journey 1 updated; Assumption 13 updated. |
| **Q14** | **Role switch visibility:** Should the Switch Role control (F46) always be visible in the navigation bar for all authenticated users, or only appear when the user has more than one available security role? | User | Resolved — Switch Role control is always visible but non-interactive (greyed out) when the user has only one security role. F46 and Role Selection screen updated; Assumption 16 updated. |
| **Q15** | **Azure OpenAI model tier:** GPT-4o is recommended for cost/performance — confirm which model tier to use. | User / Architect | Pending |
| **Q16** | **Chat panel layout:** Should the AI chat panel be a slide-out sidebar or a fixed bottom panel? | User | Resolved — fixed bottom panel. AI Assistant section updated. |
| **Q17** | **AI response exclusions:** Are there any topics or data fields that should be explicitly excluded from AI responses (e.g., attachment file contents, resolution notes containing sensitive information)? | User | Resolved — no topic or field restrictions beyond existing RBAC scoping rules. NF-AI2 updated. |

---

## Assumptions

1. All users are on an Active Directory domain or have Entra ID (Azure AD) accounts — no anonymous or external users.
2. A user's first name, last name, and email are resolvable from their AD/Entra ID profile at authentication time.
3. SQL Server is available (Azure SQL Database or on-premises) and the application service account has DDL rights for initial schema deployment.
4. The maximum file size per attachment is 25 MB by default (F24), configurable via app settings.
5. Milestone status (On Track / At Risk / Blocked / Completed) is computed at query time from linked open issues and target date proximity; it is not manually set by users.
6. "Closing" a project makes it read-only for Members and Viewers but Admins can still view history and re-open if needed.
7. The seven-day "At Risk" threshold for milestones (F17) is configurable in app settings.
8. Issue numbers reset per project and carry a project-code prefix, forming the full human-readable reference (e.g., "HRDATA-01 / #12").
9. Soft-delete is used for issues and projects; hard-delete is not exposed in the UI.
10. The application is an internal tool — public internet exposure is not required, but cloud hosting is possible via private networking.
11. A team member may hold multiple project roles on the same project simultaneously (e.g., a Developer who is also a Business Analyst).
12. Default seeded project roles (SD7 / F34) can be edited or deactivated by an Admin but cannot be hard-deleted, to preserve historical assignment records.
13. A project may be assigned to one or more organizational teams. At least one team assignment is always required. Team assignments are tracked in the ProjectTeam join entity.
14. The Role Selection screen (F44) is triggered based on distinct security roles across all **active** project memberships — memberships where IsActive = false are excluded from the role set.
15. Organizational teams (Teams) can be deactivated but not hard-deleted, to preserve historical project assignment records.
16. The Switch Role control (F46) is always visible in the navigation bar for all authenticated users, but is non-interactive (greyed out) when the user has only one distinct security role.

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-06 | 🔍 Business Analyst | Initial draft — full spec produced from user requirements |
| 2026-04-06 | 🔍 Business Analyst | Rev 1 — Added Project Roles requirement: Role Concepts section, ProjectRole entity, ProjectMemberRole join table, AssigneeProjectRoleId on Issue, F28–F34, Journey 8, Project Role Management screen, SD7, Q11–Q12, Assumptions 11–12 |
| 2026-04-06 | 🔍 Business Analyst | Rev 2 — Added Teams (organizational unit), multi-role login / Role Selection, and Reporting requirements: Team entity, TeamId on Project, F35–F46, R1–R5 Reports section, Journey 9, Role Selection screen, Teams screen, renamed Team Management → Project Members, Multi-Role Session Behavior in Role Concepts, SD8, Q13–Q14, Assumptions 13–16 |
| 2026-04-06 | 🔍 Business Analyst | Rev 3 — Added My Issues (Cross-Project) report: R6 added to Reports table, F47 added to Functional Requirements, access rule exception documented in Reports section — R6 is available to all authenticated users but is always scoped to the current user's own assignments |
| 2026-04-06 | 🔍 Business Analyst | Rev 4 — Strengthened in-session role switching: F46 explicitly states no re-authentication is required; Multi-Role Session Behavior subsection clarified that the AD session token is preserved and only the active role context changes; Journey 9 step 7 updated to confirm no re-authentication on mid-session role switch |
| 2026-04-06 | 🔍 Business Analyst | Rev 5 — Issue assignee must be a person: removed `AssigneeProjectRoleId` FK from Issue entity; replaced F33 (Should) with Must requirement stating assignment is to a specific team member only; removed role-assignment bullet from Project Roles section; closed Q12 as not applicable |
| 2026-04-06 | 🔍 Business Analyst | Rev 6 — Reduced default seeded project roles from 8 to 4: removed QA Engineer, DBA, DevOps Engineer, and Technical Lead. Updated F34, SD7 (volume 8 → 4), Role Concepts seeded-roles bullet, F31 example, and Assumption 11 example to reflect the four remaining roles: Project Manager, Business Analyst, Developer, Data Architect |
| 2026-04-06 | 🔍 Business Analyst | Rev 7 — Added resolution attachments: `IsResolutionAttachment` flag added to Attachment entity; F48 (Must) — attach files/emails at resolution time; F49 (Must) — display resolution attachments in a dedicated Resolution section on Issue Detail; F50 (Should) — Admin or original resolver may add resolution attachments post-resolution without re-opening; Journey 3 updated with optional attachment step; Issue Detail screen description updated to note two attachment areas |
| 2026-04-06 | 🔍 Business Analyst | Rev 8 — Priority corrections: F19 elevated from Should → Must (commenting on issues without status change is a core workflow); F26 elevated from Could → Should (issue linking is a valuable near-term feature); F27 elevated from Could → Should (per-project dashboard is a near-term priority) |
| 2026-04-06 | 🔍 Business Analyst | Rev 9 — Added embedded AI chat assistant: new AI Assistant section describing Azure OpenAI/RAG architecture and security scoping; F51–F56 (all Must); AI Chat Panel screen added to Screens inventory; NF-AI1 (Azure Key Vault auth for OpenAI API key) and NF-AI2 (PII data minimization in RAG payloads) added to Non-Functional Requirements; Q15–Q17 added to Open Questions |
| 2026-04-06 | 🔍 Business Analyst | Rev 10 — Priority correction: F26 elevated from Should → Must (issue linking is a required dependency-tracking capability) |
| 2026-04-06 | 🔍 Business Analyst | Rev 11 — Data Model cleanup: removed all physical database type annotations (SQL types, nullability markers, default values) from every entity table; replaced the Type column with a plain-English Description column capturing field purpose, required/optional status, applicable business rules, and allowed values for enumerated fields |
| 2026-04-06 | 🔍 Business Analyst | Rev 12 — Data Model entity definitions: added business definitions for all 10 entities (Project, Team, ProjectMember, ProjectRole, ProjectMemberRole, Milestone, Issue, IssueMilestone, Attachment, IssueComment); removed primary key and foreign key surrogate ID fields from all entity tables (18 fields removed) while preserving relationship context in business definition paragraphs; added Data Model section note deferring keys and physical types to the Developer |
| 2026-04-06 | 🔍 Business Analyst | Rev 13 — Updated Data Model section note to clarify business keys vs. surrogate keys; added Business Key definition to all 10 entities; added ProjectCode field to Project entity; added IssueNumber field to Issue entity |
| 2026-04-06 | 🔍 Business Analyst | Rev 14 — Resolved open questions Q1, Q4, Q5, Q6, Q7, Q8, Q9, Q11, Q13, Q14, Q16, Q17. Updates: in-app notifications only in v1 (Q4, F23); human-readable issue references confirmed as ProjectCode + IssueNumber, e.g., "HRDATA-01 / #12" (Q5, F10); assignee expanded to any AD user in the organization (Q6, F33, Issue entity paragraph, AssigneeUpn field); rich text in descriptions and comments (Q7, IssueComment CommentText; Issue Description already reflected); milestone dependency chains confirmed as v1 requirement (Q8, F6, Milestone entity PredecessorMilestone field added); 50 concurrent users confirmed, NF6 unchanged (Q9); multi-select project role assignment confirmed, F30/F31/ProjectMemberRole already compliant (Q11); multiple teams per project — ProjectTeam join entity added, Project entity description updated, F37 updated, Journey 1 step 2 updated, Project Setup screen updated, Assumption 13 updated (Q13); Switch Role control always visible but greyed out for single-role users (Q14, F46, Role Selection screen, Assumption 16); AI chat fixed bottom panel (Q16, AI Assistant section); no AI field restrictions beyond RBAC (Q17, NF-AI2); Q1 deferred to Architect. Assumption 8 updated to remove conditional. |
| 2026-04-06 | 🔍 Business Analyst | Rev 15 — Added Project Members sub-section to Project Setup screen: Project Setup screen description updated to include in-place member management sub-section (visible to Admins and Members only, not Viewers); Journey 1 step 3 updated to explicitly reference the Project Members sub-section within the setup screen; F57 (Must) added requiring the Project Setup screen to support adding, editing, and removing team members without navigating away |
| 2026-04-06 | 🔍 Business Analyst | Rev 16 — Removed standalone Project Members screen — member management consolidated exclusively into Project Setup screen's Project Members sub-section. Updated F57 to assert exclusivity and add member-add form field details (AD name/UPN lookup, Security Role, Project Role(s) multi-select). Removed Project Members row from Screens table. Updated Journey 1 step 3 (removed reference to separate screen), Journey 8 step 4 (replaced "Team Management screen" reference), F32 (replaced "Team Management screen" reference), and Project Setup screen description ("exclusively within" / "only location"). |
| 2026-04-06 | 🔍 Business Analyst | Rev 17 — Team assignment on Project Setup screen changed from static multi-select to interactive add/remove pattern. F37 updated to allow post-creation team changes. |
| 2026-04-06 | 🔍 Business Analyst | Rev 18 — Added Description field to Milestone entity. Milestone add/edit form documented with full field list including Description. |
| 2026-04-06 | 🔍 Business Analyst | Rev 19 — Start Date field restored to Milestone entity and milestone form documentation. |
| 2026-04-06 | 🔍 Business Analyst | Rev 20 — Added Project List screen as the new entry point for project management: Project List screen added to Screens/Views table (Admin full access, Member read-only, Viewer hidden); Project Setup screen description updated to note it is opened from Project List only, not from the sidebar directly; F58 (Must) added requiring a Project List screen accessible from the sidebar Settings menu; F59 (Must) added stating Project Setup is only accessible via Project List actions. |
| 2026-04-06 | 🔍 Business Analyst | Rev 21 — Added CSV export requirement for all reports (F60). Reports screen Project Issues tab updated with Project column and project filter. |
| 2026-04-06 | 🔍 Business Analyst | Rev 22 — Replaced all reports (R1–R6, F39–F43, F47, F60) with a single Project Status Report (R1, F39). Report generates rich-text in-screen with project details, milestones, and issues; includes Copy for Email button for pasting into Outlook. |
| 2026-04-06 | 🔍 Business Analyst | Rev 23 — Added Assigned Project Manager field (F61). ProjectManagerUpn added to Project entity. PM captured on project create/edit via AD type-ahead search; displayed in project header, Project List screen, and Project Status Report. |
| 2026-04-06 | 🔍 Business Analyst | Rev 24 — Updated Journey 2 step 1 (Project Selector → Projects screen). Updated Journey 7 steps to reflect navigation from Dashboard or Projects screen, simplified filter step, removed freetext search step. |
| 2026-04-06 | 🔍 Business Analyst | Rev 25 — Added Milestones field to Issue entity table, cross-referencing the IssueMilestone join table. Addresses gap identified during spec re-approval: milestone association was described in Journey 2 and F10 but absent from the Issue entity field list. |
| 2026-04-06 | 🔍 Business Analyst | Rev 26 — Changed Issue-to-Milestone association from many-to-many to one-to-one (an issue may block at most one milestone). Updated F10, Issue entity Milestone field, and IssueMilestone description and business key accordingly. |
