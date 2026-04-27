# SPEC ΓÇö USDA Report Management

> **Status:** Approved
> **Created:** April 14, 2026
> **Author:** ≡ƒöì Business Analyst
> **Project Folder:** `source/usda-report-managment/`

---

## 1. Problem Statement

Seaboard Foods sources agricultural market data from the United States Department of Agriculture (USDA) into its Microsoft Fabric data lakehouse. Currently, there is no governed interface for managing which USDA reports are actively being sourced, onboarding new reports, or formally retiring reports that are no longer needed. The absence of a management tool creates risk: stale or unwanted data sources may continue to be ingested without oversight, and there is no audit trail when a report is removed.

The **USDA Report Management** web application provides a governed catalog interface where authorized users can view all current USDA report sources, add new reports to the sourcing pipeline, and formally inactivate reports ΓÇö capturing who removed the report, when, and why.

---

## 2. Goals & Success Criteria

### Goals

| # | Goal |
|---|------|
| G1 | Provide a single, authoritative view of all USDA reports currently being sourced into the Fabric lakehouse |
| G2 | Enable authorized users to register new USDA reports for ingestion without requiring developer intervention |
| G3 | Provide a governed, auditable inactivation workflow that captures the user, timestamp, and reason for every report removal |
| G4 | Maintain a permanent, queryable audit log of all inactivated reports |
| G5 | Comply with Seaboard Foods UI/UX design standards and enterprise security requirements |

### Success Criteria

| # | Criterion | Measurable Outcome |
|---|-----------|-------------------|
| SC1 | Report list loads from Azure SQL | Active report list renders data from Azure SQL Database (`usda_reports` table) within 3 seconds |
| SC2 | New report registration | User can complete the Add Report form and see the new entry appear in the active list without page refresh |
| SC3 | Inactivation audit trail | Every inactivation event records: inactivated-by user principal, UTC timestamp, and reason text ΓÇö 100% of the time |
| SC4 | Inactive reports are visible | Inactive Reports view displays all deactivated reports with their full audit log details |
| SC5 | Security | No unauthenticated access to any route; all write operations are authorized via Entra ID |
| SC6 | Design compliance | Application passes design system compliance review: correct color tokens, Lato font, MUI icons, WCAG 2.1 AA |

---

## 3. Scope

### 3.1 In Scope

- Read-only display of USDA report catalog from Azure SQL Database (system of record; see Sections 8 and 9)
- Add New Report form with structured metadata capture
- Inactivate Report workflow with mandatory reason capture and system-generated audit fields
- Active Reports list view
- Inactive Reports list view with audit details
- Authentication via Microsoft Entra ID (SSO)
- Seaboard Foods design system compliance (color tokens, typography, MUI component library)
- OWASP Top 10 security compliance
- Desktop-first responsive layout (1366├ù768 and 1920├ù1080)

### 3.2 Out of Scope

- Editing or modifying existing active report metadata (not requested; add + inactivate only)
- Reactivating an inactivated report (future enhancement)
- Scheduling or monitoring actual USDA data ingestion pipelines (the app may trigger the Bronze ingest notebook immediately after a report is added, but does not configure or manage scheduled ingestion runs)
- Role-based access control beyond authenticated/unauthenticated (RBAC is a future enhancement)
- Mobile / tablet layout optimization
- Bulk import of reports
- Email notifications on inactivation events
- Report data preview or visualization

---

## 4. Users & Roles

| Persona | Description | Primary Actions |
|---------|-------------|-----------------|
| **Data Analyst** | Manages external data sources for the analytics team. Primary user of the application. | View active reports, add new reports, inactivate reports |
| **Data Engineer** | Responsible for ingestion pipeline health. Reviews active/inactive catalog to reconcile pipeline configurations. | View active reports, view inactive audit log |
| **Team Lead / Manager** | Occasional reviewer who wants visibility into what USDA data is being sourced. | View active reports, view inactive audit log |

> **Note:** All personas share the same access level at MVP. A future enhancement may add role-based controls to restrict Add/Inactivate to specific roles.

---

## 5. Functional Requirements

### 5.1 Report List View (Active Reports)

| ID | Requirement |
|----|-------------|
| F1.1 | The application SHALL display a list of all USDA reports with status = Active, sourced from the Azure SQL Database (`usda_reports` table ΓÇö system of record) |
| F1.2 | The list SHALL display, at minimum: Report Name, USDA Category/Series, Source URL/Identifier, Frequency, Start Date, and Date Added to Catalog |
| F1.3 | The list SHALL support column-level sorting (ascending/descending) |
| F1.4 | The list SHALL support free-text search/filter by Report Name or USDA Category |
| F1.5 | The list SHALL display the total count of active reports |
| F1.6 | Each row SHALL provide an "Inactivate" action button/control |
| F1.7 | The list SHALL refresh automatically after a new report is successfully added |

### 5.2 Add New Report

| ID | Requirement |
|----|-------------|
| F2.1 | The application SHALL provide an "Add Report" button prominently placed in the Active Reports view |
| F2.2 | Clicking "Add Report" SHALL open a form (modal or dedicated page) to capture new report metadata |
| F2.3 | The Add Report form SHALL capture the following fields: |
| | ΓÇó **Report Name** (text, required) |
| | ΓÇó **USDA Category / Series** (text or dropdown, required) |
| | ΓÇó **Source URL / Identifier** (URL, required ΓÇö must be a valid URL format) |
| | ΓÇó **Description** (textarea, optional) |
| | ΓÇó **Reporting Frequency** (dropdown: Daily, Weekly, Monthly, Quarterly, Annual, required) |
| | ΓÇó **Data Start Date** (date picker ΓÇö earliest date of data to ingest, required) |
| | ΓÇó **Report Program** (dropdown: MPR, MARS; required ΓÇö classifies the report under its USDA program for filtering and downstream notebook routing; list is extensible for future programs) |
| F2.4 | The form SHALL validate all required fields before submission and display clear inline error messages per field |
| F2.5 | On successful save, the form SHALL dismiss and the Active Reports list SHALL update to include the new entry |
| F2.6 | On successful save, a success notification SHALL slide down from the top of the screen confirming the report was added |
| F2.7 | The system SHALL record the date/time the report was added and the authenticated user who added it (system-generated ΓÇö not user-editable) |
| F2.8 | Duplicate report names (exact match, case-insensitive) SHALL be rejected with a clear error message |
| F2.9 | After successfully saving a new report, the Add Report form SHALL present the user with a choice: **"Run Now"** (triggers the Bronze ingest notebook immediately) or **"Schedule with Next Run"** (no immediate trigger ΓÇö report will be picked up on the next scheduled notebook execution) |
| F2.10 | If the user selects "Run Now", the backend SHALL call the Fabric REST API to trigger notebook `nb_usda_mpr_bronze_ingest` in workspace `sales-hub-workspace-dev` (GUID: `3432c18a-242c-4924-9a8d-4082c8a79b56`), passing the newly added report's `report_id` as a notebook parameter so that ONLY the new report is ingested. The backend SHALL capture the returned Fabric job run ID and surface it in the notification to the user. |
| F2.11 | The frontend SHALL display a confirmation notification indicating whether the notebook trigger succeeded or failed; if the Fabric API call fails, an error notification SHALL be shown but the report save SHALL NOT be rolled back |
| F2.12 | The notebook trigger SHALL be fire-and-forget from the user's perspective ΓÇö the application does not poll or wait for notebook completion |

### 5.3 Inactivate Report

| ID | Requirement |
|----|-------------|
| F3.1 | Clicking "Inactivate" on a report SHALL open a confirmation modal before any action is taken |
| F3.2 | The confirmation modal SHALL display the report name clearly so the user can verify the correct record |
| F3.3 | The confirmation modal SHALL require the user to enter a **Reason for Inactivation** (free text, required, minimum 10 characters) |
| F3.4 | The confirmation modal SHALL have two actions: **Confirm Inactivation** (primary) and **Cancel** (secondary) |
| F3.5 | On confirmation, the system SHALL record: |
| | ΓÇó **Inactivated By** ΓÇö authenticated user's display name and UPN (from Entra ID token, system-generated) |
| | ΓÇó **Inactivation Date** ΓÇö UTC timestamp (system-generated) |
| | ΓÇó **Reason** ΓÇö text entered by the user |
| F3.6 | After successful inactivation, the report SHALL be removed from the Active Reports list and appear in the Inactive Reports view |
| F3.7 | After successful inactivation, a success notification SHALL confirm the action to the user |
| F3.8 | The inactivation operation SHALL be atomic ΓÇö the report status and audit record SHALL be written together or not at all |

### 5.4 Inactive Reports View (Audit Log)

| ID | Requirement |
|----|-------------|
| F4.1 | The application SHALL provide an "Inactive Reports" navigation item/tab that lists all reports that have been inactivated |
| F4.2 | The Inactive Reports view SHALL display, at minimum: Report Name, USDA Category/Series, Inactivation Date, Inactivated By, and Reason |
| F4.3 | The list SHALL support column-level sorting and free-text search/filter |
| F4.4 | Inactive report records SHALL be read-only ΓÇö no edit or delete actions are available |
| F4.5 | The list SHALL display the total count of inactive reports |

---

## 6. Non-Functional Requirements

### 6.1 Authentication & Authorization

| ID | Requirement |
|----|-------------|
| NF1.1 | All routes (frontend and API) SHALL require authentication ΓÇö no anonymous access to any endpoint |
| NF1.2 | Authentication SHALL use **Microsoft Entra ID** via MSAL (Microsoft Authentication Library) |
| NF1.3 | The authenticated user's identity (display name, UPN) SHALL be extracted from the Entra ID token and used to populate audit fields ΓÇö the client SHALL NOT pass user identity in request payloads |
| NF1.4 | API endpoints SHALL validate the Bearer token on every request |

### 6.2 UI / UX Design Compliance

The application MUST comply with the **Seaboard Foods Design System (v1.0, Feb 2026)**:

| Area | Standard |
|------|----------|
| **Primary font** | Lato ΓÇö all text elements |
| **Primary color** | `#02519B` (Primary Blue) ΓÇö CTAs, links, active states |
| **Accent color** | `#F0682E` (Orange) ΓÇö hover states only, used sparingly |
| **Page background** | `#F6F6F6` |
| **Header background** | `#F7FAFF` |
| **Card/panel background** | `#F3F9FF` |
| **Body text** | `#35353A` |
| **Navigation** | Left-side accordion navigation pattern |
| **Buttons** | One primary action per screen; secondary buttons outlined |
| **Notifications** | Slide down from top of screen, dismissible, state-typed |
| **Icon library** | Material UI Icons |
| **Accessibility** | WCAG 2.1 AA ΓÇö 4.5:1 contrast ratio for normal text |
| **Resolutions** | Desktop-first: 1366├ù768 (laptop) and 1920├ù1080 (desktop) |
| **Confirmation flows** | Explicit confirmation modals for all destructive actions |

### 6.3 Security

| ID | Requirement |
|----|-------------|
| NF3.1 | Application SHALL be OWASP Top 10 compliant |
| NF3.2 | All data in transit SHALL use HTTPS / TLS 1.2+ |
| NF3.3 | API SHALL enforce input validation and parameterized queries ΓÇö no string-concatenated SQL |
| NF3.4 | API SHALL implement appropriate CORS policy restricting allowed origins |
| NF3.5 | Sensitive configuration (connection strings, client secrets) SHALL be stored in Azure Key Vault ΓÇö never in source code or environment files committed to source control |
| NF3.6 | The application SHALL not expose internal error stack traces to the client |

### 6.4 Performance

| ID | Requirement |
|----|-------------|
| NF4.1 | Active and Inactive Reports lists SHALL load within 3 seconds on a standard enterprise network connection |
| NF4.2 | Form submissions (Add, Inactivate) SHALL complete and return a response within 5 seconds |

### 6.5 Hosting & Infrastructure

| Area | Standard |
|------|----------|
| **Frontend** | Azure Static Web Apps (React SPA) |
| **Backend API** | Azure App Service (Node.js or .NET) |
| **Persistence ΓÇö system of record** | Azure SQL Database (dedicated, managed by this application ΓÇö reads and writes) |
| **Persistence ΓÇö downstream sync** | Fabric SQL Analytics Endpoint (`wh_analytics_operational.warehouse`) ΓÇö populated via downstream sync from Azure SQL; not a live read source for this app |
| **Secrets management** | Azure Key Vault |

---

## 7. User Journeys

### Journey 1 ΓÇö View Active USDA Report Catalog

1. User navigates to the USDA Report Management application URL
2. User is redirected to Entra ID login (if not already authenticated)
3. User authenticates via SSO
4. Application loads and displays the **Active Reports** list, populated from Azure SQL Database (`usda_reports` table)
5. User may sort columns, search by name or category, and review report details
6. **Exit:** User has a clear, current view of all active USDA sourcing targets

### Journey 2 ΓÇö Add a New USDA Report

1. User is on the Active Reports view
2. User clicks the **Add Report** button (primary CTA)
3. A modal / form panel opens with the Add Report fields
4. User fills in: Report Name, Report Program (MPR / MARS), USDA Category, Source URL, Description (optional), Frequency, Data Start Date
5. User clicks **Save** (primary button)
6. System validates fields inline; if errors, user corrects and re-submits
7. On success: report is saved; the user is immediately presented with a choice: **"Run Now"** or **"Schedule with Next Run"**
8. If "Run Now" selected: backend triggers `nb_usda_mpr_bronze_ingest` in `sales-hub-workspace-dev`; a notification confirms whether the trigger succeeded or failed (failure does not roll back the saved report)
9. Modal closes; Active Reports list refreshes showing the new entry; green success notification confirms "Report added successfully"
10. **Exit:** New report is registered in the catalog and visible to all users

### Journey 3 ΓÇö Inactivate a Report

1. User is on the Active Reports view
2. User locates the report to inactivate (may search/filter to narrow list)
3. User clicks **Inactivate** on the target report row
4. A confirmation modal appears showing the report name and a **Reason** text field
5. User enters the reason (e.g., "USDA discontinued this report series as of Q1 2026")
6. User clicks **Confirm Inactivation** (primary button)
7. System records inactivation date (UTC), authenticated user identity, and reason
8. Modal closes; report disappears from Active Reports list; green success notification confirms "Report inactivated"
9. **Exit:** Report is formally retired with a complete audit record

### Journey 4 ΓÇö Review Inactive Reports Audit Log

1. User navigates to the **Inactive Reports** view via the left-side navigation
2. Application loads and displays all inactivated reports with audit fields (who, when, why)
3. User may sort or search/filter the list
4. All records are read-only ΓÇö no actions available on inactive records
5. **Exit:** User has a full, transparent audit trail of all removed reports

---

## 8. Data Model

> **Note (Updated ΓÇö OQ1 & OQ2 Resolved):** The `wh_analytics_operational.warehouse` schema has been confirmed. **Azure SQL Database is the application system of record** ΓÇö all reads and writes by this app go through Azure SQL. The Fabric warehouse `usda_reports` table (renamed from `usda_mpr_reports`) is a downstream sync consumer only and is NOT a live read source for the app.

### 8.1 Fabric Warehouse ΓÇö Downstream Sync Consumer (Not App Read Source)

> **Design Decision ΓÇö Table Rename:** The existing Fabric warehouse table `usda_mpr_reports` (currently holding 13 MPR reports) SHALL be renamed to `usda_reports` and a `report_program` column SHALL be added. This makes MARS onboarding ΓÇö and any future USDA program ΓÇö a data change rather than a schema or application change, and avoids prefix-based table proliferation.
>
> **Recommendation:** Rename `usda_mpr_reports` ΓåÆ `usda_reports`, add `report_program` VARCHAR column (values: `MPR`, `MARS`, future TBD). This is a one-time prerequisite migration ΓÇö not implemented by this application. The Azure SQL table (`usda_reports`) also uses the same naming and `report_program` field as the canonical column.
>
> **Note:** The app does NOT read from this Fabric table at runtime. It is populated via a downstream sync from Azure SQL (mechanism TBD ΓÇö likely a Fabric pipeline or notebook). It serves downstream reporting and notebook consumers only.

**Table:** `wh_analytics_operational.warehouse.usda_reports` *(renamed from `usda_mpr_reports`)*

| Column | Type | Description |
|--------|------|-------------|
| `report_id` | UNIQUEIDENTIFIER | Unique identifier (synced from Azure SQL) |
| `report_name` | VARCHAR | Human-readable name of the USDA report |
| `report_program` | VARCHAR | USDA program classification: `MPR`, `MARS`, etc. |
| `usda_category` | VARCHAR | USDA series or category |
| `source_url` | VARCHAR | URL or identifier used to retrieve the report |
| `description` | VARCHAR(MAX) | Optional description |
| `frequency` | VARCHAR | Ingestion frequency |
| `data_start_date` | DATE | Earliest date of data to ingest |
| `added_date` | DATETIME | Date/time the report was registered |
| `added_by` | VARCHAR | UPN of the user who registered |
| `status` | VARCHAR | Active / Inactive |

### 8.2 Application Persistence ΓÇö Azure SQL Database (System of Record ΓÇö Read/Write)

**Azure SQL Database is the system of record for this application.** All application reads (Active Reports list, Inactive Reports list) and all writes (new report registrations, inactivation records) go through Azure SQL. A downstream sync to the Fabric warehouse `usda_reports` table will be handled by a separate Fabric artifact (pipeline or notebook ΓÇö out of scope for this application).

**Table: `usda_reports`**

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `report_id` | UNIQUEIDENTIFIER (PK) | No | System-generated GUID |
| `report_name` | NVARCHAR(255) | No | Report name (unique, case-insensitive) |
| `report_program` | NVARCHAR(50) | No | USDA program classification (`MPR`, `MARS`, etc.) |
| `usda_category` | NVARCHAR(255) | No | USDA category / series |
| `source_url` | NVARCHAR(2000) | No | Source URL or identifier |
| `description` | NVARCHAR(MAX) | Yes | Optional description |
| `frequency` | NVARCHAR(50) | No | Ingestion frequency |
| `data_start_date` | DATE | No | Earliest data date |
| `status` | NVARCHAR(20) | No | 'Active' or 'Inactive' |
| `added_date` | DATETIMEOFFSET | No | UTC timestamp when added |
| `added_by_upn` | NVARCHAR(255) | No | UPN of user who added |
| `added_by_display_name` | NVARCHAR(255) | No | Display name of user who added |

**Table: `usda_report_inactivations`**

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `inactivation_id` | UNIQUEIDENTIFIER (PK) | No | System-generated GUID |
| `report_id` | UNIQUEIDENTIFIER (FK) | No | FK ΓåÆ usda_reports.report_id |
| `inactivated_date` | DATETIMEOFFSET | No | UTC timestamp of inactivation |
| `inactivated_by_upn` | NVARCHAR(255) | No | UPN of user who inactivated |
| `inactivated_by_display_name` | NVARCHAR(255) | No | Display name of user |
| `reason` | NVARCHAR(MAX) | No | Reason entered by user (required, min 10 chars) |

---

## 9. Integration Points

| System | Direction | Method | Purpose |
|--------|-----------|--------|---------|
| Azure SQL Database (`usda_reports`) | **Read / Write** | Parameterized SQL | System of record ΓÇö serve Active/Inactive report lists; persist new reports and inactivation records |
| Microsoft Entra ID | **Read** | MSAL / OAuth 2.0 | Authenticate users; extract identity for audit fields |
| `wh_analytics_operational.warehouse` (Fabric SQL Analytics Endpoint) | **Write (sync)** | Downstream sync (TBD ΓÇö Fabric pipeline or notebook) | Populate `usda_reports` table for reporting consumers ΓÇö NOT a live read source for the app |
| Fabric REST API (Notebook Trigger) | **Write** | REST / Bearer Token | Trigger `nb_usda_mpr_bronze_ingest` in `sales-hub-workspace-dev` (workspace GUID: `3432c18a-242c-4924-9a8d-4082c8a79b56`) after a new report is added, passing `report_id` as a notebook parameter (fire-and-forget) |
| Azure Key Vault | **Read** | Azure SDK / Managed Identity | Retrieve connection strings and secrets at runtime |

---

## 10. Open Questions

| # | Question | Owner | Priority |
|---|----------|-------|----------|
| ~~OQ1~~ | ~~Does `wh_analytics_operational.warehouse` already contain a table representing the USDA report catalog?~~ **Closed.** | ΓÇö | ~~High~~ |
| | **Resolution:** Table exists as `usda_mpr_reports` (13 MPR reports). **Decision:** Rename to `usda_reports`, add `report_program` column (`MPR`, `MARS`, future TBD). One-time migration prerequisite ΓÇö not part of this application. See ┬º8.1. | | |
| ~~OQ2~~ | ~~Should Azure SQL or the Fabric warehouse be the system of record?~~ **Closed.** | ΓÇö | ~~High~~ |
| | **Resolution:** Azure SQL IS the system of record. All app reads and writes go through Azure SQL. The Fabric warehouse `usda_reports` table is a downstream sync consumer (sync mechanism TBD). See ┬º8.2 and ┬º9. | | |
| OQ3 | Are there specific USDA categories / series that should be pre-populated as a dropdown, or is free text entry acceptable for MVP? | Product Owner | Medium |
| OQ4 | Should the Inactive Reports view be a full-page view or a tab on the same page as Active Reports? | Designer | Low |
| OQ5 | Is there a need for an export function (CSV / Excel) for either the Active or Inactive reports list? | Product Owner | Low |
| OQ6 | What is the intended deployment environment ΓÇö Dev, QA, Prod ΓÇö and is a CI/CD pipeline required at this stage? | Release Manager | Medium |
| ~~OQ7~~ | ~~What is the workspace GUID for `sales-hub-workspace-dev`? Needed for the Fabric REST API notebook trigger call.~~ **Closed.** | ΓÇö | ~~High~~ |
| | **Resolved:** Workspace GUID = `3432c18a-242c-4924-9a8d-4082c8a79b56` (extracted from URL: `https://app.fabric.microsoft.com/groups/3432c18a-242c-4924-9a8d-4082c8a79b56/`) | | |
| ~~OQ8~~ | ~~Is `nb_usda_mpr_bronze_ingest` parameterized? If so, what parameters does it accept? (Needed for the trigger call payload.)~~ **Closed.** | ΓÇö | ~~Medium~~ |
| | **Resolved:** The notebook will be parameterized to accept a `report_id` (GUID string) parameter. This enables the app to trigger ingestion for only the newly added report. If the notebook is not currently parameterized, it is a **prerequisite** that the Integrator adds parameterization before this feature can be activated. See F2.10 update. | | |

---

## 11. Assumptions

| # | Assumption |
|---|-----------|
| A1 | The Fabric SQL Analytics Endpoint for `wh_analytics_operational.warehouse` is accessible from the backend API over the enterprise network / Azure private connectivity |
| A2 | Users accessing the application are already present in Entra ID and do not require provisioning as part of this project |
| A3 | The application is internal-only (no internet-facing public access) |
| A4 | A single shared user role is acceptable for MVP ΓÇö all authenticated users can view, add, and inactivate reports |
| A5 | This application does not write directly to the Fabric warehouse at runtime ΓÇö all application writes go to Azure SQL. A one-time migration (rename `usda_mpr_reports` ΓåÆ `usda_reports`, add `report_program` column) is required in `wh_analytics_operational.warehouse` before implementation begins (see ┬º8.1). The downstream sync from Azure SQL ΓåÆ Fabric is out of scope for this application. |
| A6 | The React frontend stack (Vite + MUI) aligns with `source/template-react/` already in the workspace, and will be used as the scaffold baseline |
| A7 | "Inactivation" is permanent for MVP ΓÇö there is no reactivation workflow at this time |
| A8 | The notebook `nb_usda_mpr_bronze_ingest` will be updated by the Integrator to accept a `report_id` parameter before the "Run Now" feature can be activated. If this prerequisite is not met at implementation time, the "Run Now" option will trigger a full-catalog run (all active reports) as a fallback. |

---

## 12. Domain & Capability Classification

| Level | Value |
|-------|-------|
| **Level 1 Domain** | Data Management & Analytics |
| **Level 2 Capability** | Data Governance & Quality |
| **Level 3 Sub-Capability** | Metadata Tagging & Cataloging |

**Rationale:** This application governs a catalog of external data sources (USDA reports) being ingested into the Fabric lakehouse. Its primary function ΓÇö tracking what data is sourced, by whom, when, and with a full audit trail of additions and removals ΓÇö aligns directly with Data Governance & Quality / Metadata Tagging & Cataloging.

---

## 13. Implementation Constants

| Constant | Value |
|----------|-------|
| `SALES_HUB_WORKSPACE_DEV_GUID` | `3432c18a-242c-4924-9a8d-4082c8a79b56` |
| `NOTEBOOK_NAME` | `nb_usda_mpr_bronze_ingest` |
| `NOTEBOOK_PATH` | `Bronze/usda` |
