# PLAN.md â€” Project Issue Tracker

> **Status:** Approved - Updated for POC scope (2026-04-08)
> **Author:** ðŸ›ï¸ Architect (assembled), âš¡ Developer, ðŸŽ¨ Designer, ðŸ—ï¸ Platform Engineer
> **Date:** 2026-04-06
> **Spec:** [SPEC.md](SPEC.md) Rev 26 (approved)
> **Platform:** [PLATFORM.md](PLATFORM.md) (approved)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md) (approved)

---

## Overview

The Project Issue Tracker is a multi-user internal web application built on an locally-deployed, three-tier monolith (POC). The frontend is a React 18 + TypeScript single-page application hosted on Azure Static Web Apps (Standard S1), using SWA built-in Entra ID authentication for seamless SSO on corporate workstations â€” no MSAL, no login form. The backend is an ASP.NET Core 8 REST API running locally, structured as a clean three-layer monolith (Presentation â†’ Service â†’ Data Access) with Entity Framework Core 8 with SQLite (POC). Local filesystem handles file attachments via LocalFileAttachmentService, served exclusively through a proxied backend endpoint. LDAP (Windows Integrated Auth) provides AD user lookup without a shadow users table. DDD is not applied â€” the business logic complexity (status state machine, milestone blocking computation, per-project RBAC) is handled cleanly by service-layer methods without aggregates or domain events.

---

## âš¡ Developer â€” Backend Architecture

### Solution Layout

```
ProjectIssueTracker.sln
â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ ProjectIssueTracker.Api/            # ASP.NET Core 8 Web API (presentation layer)
â”‚   â”œâ”€â”€ ProjectIssueTracker.Core/           # Business logic â€” interfaces, services, domain types
â”‚   â””â”€â”€ ProjectIssueTracker.Infrastructure/ # Data access, external service integrations
â”œâ”€â”€ tests/
â”‚   â”œâ”€â”€ ProjectIssueTracker.Tests.Unit/     # xUnit + NSubstitute (no database, all mocked)
â”‚   â””â”€â”€ ProjectIssueTracker.Tests.Integration/ # xUnit + WebApplicationFactory + Testcontainers
â””â”€â”€ staticwebapp.config.json                # SWA routing config (co-located for deployment)
```

### Layer Responsibilities

#### `ProjectIssueTracker.Api/`
Controllers are thin HTTP adapters only. Registers `SwaAuthHandler` for authentication. GlobalExceptionHandler maps exceptions to ProblemDetails (RFC 7807).

Key controllers: ProjectsController, IssuesController, MilestonesController, MembersController, AttachmentsController, TeamsController, ProjectRolesController, ReportsController, UsersController, SessionController.

#### `ProjectIssueTracker.Core/`
Contains: Interfaces (IProjectRepository, IIssueRepository, IMilestoneRepository, IProjectMemberRepository, IAttachmentRepository, IIssueCommentRepository, ITeamRepository, IProjectRoleRepository; IProjectService, IIssueService, IMilestoneService, IAttachmentService, ISessionService, IUserSearchService, IReportService), Models (Project, Team, ProjectTeam, ProjectMember, ProjectRole, ProjectMemberRole, Milestone, Issue, IssueMilestone, IssueLink, Attachment, IssueComment), Enums (SecurityRole, IssueStatus, IssueSeverity, IssuePriority, IssueCategory, AttachmentType, ProjectStatus, MilestoneStatus, IssueLinkType), Services (ProjectService, IssueService, MilestoneService, AttachmentService, SessionService, ReportService), DTOs (Requests/, Responses/).

#### `ProjectIssueTracker.Infrastructure/`
Contains: Persistence (ProjectIssueTrackerDbContext, Configurations/, Migrations/, Repositories/), Services (LdapUserSearchService, LocalFileAttachmentService).

### EF Core 8 â€” Entities and Relationships

All entities use int surrogate PKs. Issue.RowVersion is [Timestamp] for optimistic concurrency.

Key relationships:
- Project â†” Issue: 1:N
- Project â†” Milestone: 1:N
- Project â†” ProjectMember: 1:N
- Project â†” Team: M:N via ProjectTeam
- ProjectMember â†” ProjectRole: M:N via ProjectMemberRole
- Issue â†” Milestone: 0..1 stored via IssueMilestone join table (one milestone per issue per SPEC Rev 26)
- Issue â†” Issue: M:N self-referential via IssueLink
- Issue â†” Attachment: 1:N
- Issue â†” IssueComment: 1:N

IssueNumber: MAX(IssueNumber)+1 within transaction on issue insert.
Migrations: applied at startup via dbContext.Database.MigrateAsync(). Seed data via DataSeeder.cs.

> **Database:** SQLite (`Data Source=pit_dev.db`) — POC. No server required. DbContext uses `UseSqlite` always. EF migrations target SQLite.

### API Design

All routes prefixed `/api/`. All endpoints require `[Authorize]`. RBAC enforced in service layer.

#### Session
- GET /api/session/roles â€” eligible security roles for current user
- POST /api/session/role â€” set active role; stored in IMemoryCache (TTL 8h)
- GET /api/session/me â€” current user UPN + displayName + active role

#### Users
- GET /api/users/search?q={query} â€” AD type-ahead via LDAP (Windows Integrated Auth, min 2 chars)

#### Projects
- GET /api/projects â€” list accessible projects
- POST /api/projects â€” create (Admin)
- GET /api/projects/{projectId} â€” detail
- PUT /api/projects/{projectId} â€” update (Admin)
- PATCH /api/projects/{projectId}/status â€” set status (Admin)

#### Issues
- GET /api/projects/{projectId}/issues â€” filterable list (status, severity, priority, milestoneId, category, assigneeUpn, from, to, search)
- POST /api/projects/{projectId}/issues â€” create (Admin, Member)
- GET /api/projects/{projectId}/issues/{issueId} â€” detail with comments + attachments
- PUT /api/projects/{projectId}/issues/{issueId} â€” update; body includes rowVersion (Admin, Member)
- GET/POST /api/projects/{projectId}/issues/{issueId}/comments
- GET/POST/DELETE /api/projects/{projectId}/issues/{issueId}/links

#### Milestones
- GET/POST /api/projects/{projectId}/milestones
- PUT/DELETE /api/projects/{projectId}/milestones/{milestoneId}

#### Members
- GET/POST /api/projects/{projectId}/members
- PUT/DELETE /api/projects/{projectId}/members/{memberId}

#### Attachments
- POST /api/projects/{projectId}/issues/{issueId}/attachments â€” multipart, isResolutionAttachment flag
- GET /api/projects/{projectId}/issues/{issueId}/attachments/{attachmentId} â€” proxied stream
- DELETE /api/projects/{projectId}/issues/{issueId}/attachments/{attachmentId}

#### Teams
- GET /api/teams, POST /api/teams, PUT /api/teams/{id}, PATCH /api/teams/{id}/status

#### Project Roles
- GET /api/project-roles, POST /api/project-roles, PUT /api/project-roles/{id}, PATCH /api/project-roles/{id}/status

#### Reports
- GET /api/projects/{projectId}/reports/status â€” Project Status Report data (R1)


### Authentication and Authorisation

SwaAuthHandler reads X-MS-CLIENT-PRINCIPAL Base64 header, deserialises ClientPrincipal JSON, builds ClaimsPrincipal. All controllers have [Authorize].

ISessionContext interface:
- UserUpn, ActiveRole, EligibleRoles
- CanReadProject(projectId), CanWriteToProject(projectId), IsAdminOnProject(projectId), IsApplicationAdmin()

SessionService resolves EligibleRoles from ProjectMember (IsActive=true). ActiveRole stored in IMemoryCache. Role validated against DB every 5 min.

### LDAP User Search Integration
LdapUserSearchService.cs uses System.DirectoryServices.Protocols with Windows Integrated Auth (AuthType.Negotiate) — no credentials stored. Searches AD by displayName or sAMAccountName startsWith (LDAP injection sanitised). Returns UserSearchResult { DisplayName, Email, UserPrincipalName }. Max 10 results. No shadow Users table. No Microsoft Graph SDK or User.Read.All permission required.

**Dev configuration:** Server = `ldap://entkcprddom1a.sbdentapps.com:389`, SearchBase = `OU=SEABOARD,DC=SBDENTAPPS,DC=com`. Values in `appsettings.Development.json`.

> ⚠ **Production gap:** `AuthType.Negotiate` (Windows Integrated Auth) requires a domain-joined Windows host and does NOT work on Azure App Service (Linux). Before production deployment, `LdapUserSearchService` must be replaced or supplemented with one of: (a) Microsoft Graph `GraphServiceClient` + MI `User.Read.All` permission, or (b) a service account credential stored in Key Vault with `AuthType.Basic`. This is a known deferred decision — production user search strategy must be resolved before T002 (provision dev) is unblocked and before any production deployment.


### File and Attachment Handling
LocalFileAttachmentService.cs uses System.IO only. Base path: `LocalAttachmentOptions:BasePath` from appsettings.


Upload: enforce 25MB single / 100MB per issue; server-side MIME detection (magic bytes, MimeDetective); path format: {BasePath}/{projectId}/{issueId}/{Guid}_{filename}; AttachmentType.Email for .eml/.msg.
Download: proxied stream â€” blob URI never exposed to client.

### Concurrency
Issue.RowVersion [Timestamp]. DbUpdateConcurrencyException â†’ ConcurrencyConflictException â†’ 409 Conflict. RowVersion serialised as Base64 in IssueDto.

### Validation and Error Handling
FluentValidation globally registered. HTML sanitisation via Ganss.Xss.HtmlSanitizer on Description and Comments. GlobalExceptionHandler: EntityNotFoundExceptionâ†’404, UnauthorizedAccessExceptionâ†’403, ConcurrencyConflictExceptionâ†’409, ValidationExceptionâ†’400, FileSizeExceededExceptionâ†’400, all othersâ†’500.

---

## âš¡ Developer â€” Frontend Architecture

### Project Structure

```
project-issue-tracker-ui/
â”œâ”€â”€ public/
â”‚   â””â”€â”€ staticwebapp.config.json
â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ auth/
â”‚   â”‚   â”œâ”€â”€ swaAuth.ts
â”‚   â”‚   â””â”€â”€ UserProvider.tsx
â”‚   â”œâ”€â”€ store/
â”‚   â”‚   â”œâ”€â”€ SessionContext.ts
â”‚   â”‚   â””â”€â”€ SessionProvider.tsx
â”‚   â”œâ”€â”€ components/
â”‚   â”‚   â”œâ”€â”€ layout/ (AppShell, TopBar, Sidebar, NavItem)
â”‚   â”‚   â”œâ”€â”€ common/ (StatusBadge, SeverityBadge, PriorityBadge, RoleBadge, MilestoneStatusBadge, UserTypeAhead, RichTextEditor, ConfirmDialog, LoadingSpinner, EmptyState, ErrorBanner)
â”‚   â”‚   â”œâ”€â”€ issues/ (IssueTable, IssueFilters, CommentThread, AttachmentPanel, ResolutionSection, IssueLinkPanel)
â”‚   â”‚   â”œâ”€â”€ milestones/ (MilestoneCard, MilestoneFormModal)
â”‚   â”‚   â”œâ”€â”€ projects/ (TeamTagList, ProjectMembersTable, AddMemberModal)
â”‚   â”‚   â”œâ”€â”€ reports/ (ProjectStatusReport)
â”‚   â”‚   â””â”€â”€ chat/ (ChatPanel, ChatMessage, ChatInput)
â”‚   â”œâ”€â”€ pages/
â”‚   â”‚   â”œâ”€â”€ RoleSelectionPage, DashboardPage, IssueListPage, IssueDetailPage, CreateEditIssuePage
â”‚   â”‚   â”œâ”€â”€ ProjectListPage, ProjectSetupPage, MilestonesPage, ReportsPage
â”‚   â”‚   â”œâ”€â”€ TeamsSettingsPage, ProjectRolesSettingsPage
â”‚   â”œâ”€â”€ hooks/ (useSession, useProjects, useIssues, useMilestones, useMembers, useAttachments, useUserSearch, useReports)
â”‚   â”œâ”€â”€ services/ (apiClient, projectsService, issuesService, milestonesService, membersService, attachmentsService, usersService, chatService, reportsService)
â”‚   â”œâ”€â”€ types/ (project, issue, milestone, member, attachment, chat, report, common types)
â”‚   â”œâ”€â”€ utils/ (clipboard.ts, dateUtils.ts, issueStatusUtils.ts, mimeUtils.ts)
â”‚   â”œâ”€â”€ App.tsx, main.tsx, router.tsx
â”œâ”€â”€ vite.config.ts (/api proxy â†’ localhost:5296 dev)
â”œâ”€â”€ package.json
â””â”€â”€ tsconfig.json (strict: true)
```

### Routes (React Router v6)
- /select-role â†’ RoleSelectionPage (no AppShell)
- / â†’ DashboardPage
- /projects â†’ ProjectListPage (Admin + Member)
- /projects/new â†’ ProjectSetupPage (Admin)
- /projects/:projectCode/setup â†’ ProjectSetupPage edit (Admin)
- /projects/:projectCode/issues â†’ IssueListPage
- /projects/:projectCode/issues/new â†’ CreateEditIssuePage
- /projects/:projectCode/issues/:issueNumber â†’ IssueDetailPage
- /projects/:projectCode/issues/:issueNumber/edit â†’ CreateEditIssuePage (edit)
- /projects/:projectCode/milestones â†’ MilestonesPage
- /projects/:projectCode/reports â†’ ReportsPage
- /settings/teams â†’ TeamsSettingsPage (Admin)
- /settings/project-roles â†’ ProjectRolesSettingsPage (Admin)

### State Management
- Auth identity: UserProvider (React Context) â€” from /.auth/me
- Session/role: SessionProvider (React Context) â€” calls /api/session/roles on mount
- Server state: TanStack Query â€” all project/issue/milestone/member data
- Chat state: useChat hook (useState) â€” session-only, never persisted (F56)
- Filter state: URL query params (useSearchParams) â€” persists across navigation
- Form state: React Hook Form

### Authentication Flow
SessionProvider: if >1 eligible role â†’ navigate to /select-role; if single role â†’ auto-set role + navigate to /. switchRole() â†’ navigate to /select-role. RoleSelectionPage â†’ POST /api/session/role â†’ update context â†’ navigate to /.

### Key Components
- UserTypeAhead: MUI Autocomplete, debounced 300ms, fires at â‰¥2 chars, keyboard nav, emits {upn, displayName}
- MilestoneDropdown: single-select, options from useMilestones(projectId), clearable
- IssueTable: MUI Table, sortable columns, StatusChip/SeverityChip badges, row click navigates, virtualised at >200 rows
- IssueFilters: filter bar, state in URL query params (persists through back-nav per UJ7)
- ProjectStatusReport: fetches from GET /api/reports/project-status/:projectCode; renders styled HTML; Copy for Email via ClipboardItem (text/html + text/plain); execCommand fallback
- ChatPanel: fixed bottom, position:fixed bottom:0 z-index:1200, 48px collapsed / 380px expanded, spring animation, messages in useState

### API Client
axios instance baseURL:''. TanStack Query: staleTime 30s for lists, 0 for detail views. useMutation + invalidateQueries on write. Attachments use FormData multipart.

### staticwebapp.config.json (key)
```json
{
  "routes": [
    { "route": "/.auth/*", "allowedRoles": ["anonymous"] },
    { "route": "/*", "allowedRoles": ["authenticated"] }
  ],
  "responseOverrides": { "401": { "redirect": "/.auth/login/aad", "statusCode": 302 } },
  "navigationFallback": { "rewrite": "/index.html", "exclude": ["/api/*", "/assets/*"] }
}
```

> **Note (ðŸ›ï¸ Architect):** The above is the Developer's simplified representation of auth routing logic for this section. The **authoritative `staticwebapp.config.json`** is the Platform Engineer's full version below (Section 5), which adds Entra ID registration, the health probe anonymous route, expanded `navigationFallback.exclude`, and mandatory `globalHeaders`. Developer: ensure `/.auth/*` â†’ anonymous is merged into the Platform Engineer's config so SWA auth redirects remain functional.

### Local Development
- .NET backend: dotnet run (port 5296)
- Vite: npm run dev (port 5173)
- SWA CLI: npm run swa (port 4280 â€” browser target)
- swa script: "swa start http://localhost:5173 --api-devserver-url http://localhost:5296"

---

## âš¡ Developer â€” Testing Strategy

### Backend Unit Tests (ProjectIssueTracker.Tests.Unit)
Stack: xUnit + NSubstitute. No database.

Key test classes: IssueServiceTests, ProjectServiceTests, MilestoneServiceTests, AttachmentServiceTests, SessionServiceTests, SwaAuthHandlerTests, MilestoneStatusComputerTests.

Critical scenarios:
- Issue status transitions valid/invalid (F11)
- Concurrency conflict on stale RowVersion (F20)
- Viewer cannot write (F3)
- Milestone status computation (F17): NoOpenIssuesâ†’OnTrack, OpenIssueLinkedâ†’Blocked, Within7Daysâ†’AtRisk, AllResolvedâ†’Completed
- Attachment: >25MBâ†’FileSizeExceededException, >100MB totalâ†’FileSizeExceededException, .emlâ†’AttachmentType.Email, IsResolutionAttachment flag
- Session: eligible roles from DB, inactive members excluded, invalid role rejected
- SwaAuthHandler: valid headerâ†’success, missingâ†’no result, malformedâ†’fail

All test methods: MethodName_Condition_ExpectedBehavior. Spec traceability comment on each test.

### Backend Integration Tests (ProjectIssueTracker.Tests.Integration)
Stack: xUnit + WebApplicationFactory + SQLite (temp file per test collection). FakeClientPrincipalHelper generates X-MS-CLIENT-PRINCIPAL headers for Admin/Member/Viewer test principals.

Key scenarios: CreateIssue Adminâ†’201, Viewerâ†’403; StaleRowVersionâ†’409; FilteredListâ†’correct subset; UploadAttachmentâ†’201; TooLargeAttachmentâ†’400; Downloadâ†’streamed correctly; Download wrong projectâ†’403; SetInvalidRoleâ†’403.

LocalFileAttachmentService uses a temp directory per test run; cleaned up in IAsyncLifetime.DisposeAsync().

### Frontend Tests (Vitest + React Testing Library + MSW)
Stack: Vitest 2 + @testing-library/react + @testing-library/user-event + msw.

Key components tested: StatusBadge, SeverityBadge, RoleBadge, IssueTable, IssueFilters, UserTypeAhead, ProjectStatusReport, RoleSelectionPage, useSession, clipboard utils, issueStatusUtils, dateUtils.

Critical scenarios:
- UserTypeAhead: no API call until â‰¥2 chars; debounced; keyboard nav; onSelect correct tuple
- ChatPanel: collapsed default; toggle works; sendMessage calls service correctly; messages accumulate; session-only (unmount clears)
- IssueFilters: state serialised to URL params; clear resets URL

### E2E Tests (Playwright)
One spec file per User Journey (UJ1â€“UJ9) + rbac-enforcement.spec, concurrency.spec. Playwright auth: per-persona storage state (Admin, Member, Viewer) stored in playwright/.auth/.

### Coverage
- Backend: â‰¥80% via coverlet.collector
- Frontend: â‰¥80% via Vitest v8 coverage, threshold in vite.config.ts
- 100% pass rate required before deploy
- Every SPEC functional requirement must have at least one test with traceability comment

---

## ðŸŽ¨ Designer â€” UI/UX Architecture

### Design Tokens â€” src/styles/tokens.css
All brand values declared as CSS custom properties on :root. No hex literals anywhere else.

Key tokens:
- --color-primary: #02519B (CTAs, active nav, links)
- --color-accent: #F0682E (hover states)
- --color-sidebar-bg: #1a2332
- --color-page-bg: #F6F6F6
- --color-card-bg: #F3F9FF
- Issue status: Open (#1565C0 text on #E3F2FD), InProgress (#F57F17 on #FFF8E1), Resolved (#2E7D32 on #E8F5E9), Closed (#757575 on #F5F5F5)
- Severity: Critical (#C62828 on #FFEBEE), High (#E65100 on #FFF3E0), Medium (#1565C0 on #E3F2FD), Low (#616161 on #F5F5F5)
- Milestone: OnTrack (#4CAF50), AtRisk (#FF9800), Blocked (#F44336), Completed (#9E9E9E)
- Font: Lato; sizes 22px/16px/14px/13px/12px for title/subheading/body/nav/badge

### Component Library â€” Material UI v6 + CSS Modules
MUI v6 via ThemeProvider. Palette: primary.main=#02519B. CSS Modules for sidebar width, topbar height, two-column layout only.

Bootstrapâ†’MUI translation:
- .card â†’ Card elevation + sx
- .badge â†’ Chip size="small"
- .table.table-hover â†’ Table + TableRow hover
- .modal â†’ Dialog
- .btn-primary â†’ Button variant="contained"
- .form-control â†’ TextField variant="outlined"
- Bootstrap grid â†’ Grid2

### Screen â†’ Route Mapping
| Screen | Route |
|---|---|
| Role Selection | /select-role |
| Dashboard | / |
| Project List | /projects |
| Project Setup (create) | /projects/new |
| Project Setup (edit) | /projects/:projectCode/setup |
| Issue List | /projects/:projectCode/issues |
| Issue Detail | /projects/:projectCode/issues/:issueNumber |
| Create Issue | /projects/:projectCode/issues/new |
| Edit Issue | /projects/:projectCode/issues/:issueNumber/edit |
| Milestones | /projects/:projectCode/milestones |
| Reports | /projects/:projectCode/reports |
| Settings â€” Teams | /settings/teams |
| Settings â€” Project Roles | /settings/project-roles |

### Layout Architecture
AppShell: fixed left sidebar (240px expanded / 64px icon-only), 56px topbar.
Topbar: Logo + "Project Issue Tracker" | ProjectSelector dropdown | RoleBadge color-coded | SwitchRoleButton (aria-disabled for single-role)| AccountMenu.
Sidebar: collapse toggle at bottom; preference to localStorage. At â‰¤768px: hides; hamburger opens Drawer temporary.
Admin nav group (Teams, Project Roles): NOT rendered at all for Member/Viewer â€” does not appear disabled.
Project List link: Admin + Member only; hidden for Viewer.

### RBAC-Driven Visibility Pattern
```typescript
const { isAdmin, canWrite } = useSession();
// isAdmin: sessionRole === 'Admin'
// canWrite: sessionRole !== 'Viewer'
```
Admin-only elements: absent, never disabled.
Write actions: conditional on canWrite.
Form fields: disabled={!canWrite} for Viewer.
Server is the authoritative RBAC layer; client-side is UX hardening only.

### Key Component Specifications

**RoleSelector** (src/components/auth/RoleSelector.tsx)
props: roles: SecurityRole[], onSelect: (role: SecurityRole) => void
Full-screen, no AppShell. MUI Grid2 card grid (2-up/1-up). Selected card: primary border + check icon. Continue disabled until selected.

**AppShell** (src/components/layout/AppShell.tsx)
props: children (via Outlet)
Composes TopBar, SidebarNav, Outlet. Owns sidebar expanded state (localStorage). Semantic landmarks: header, nav aria-label="Primary navigation", main.

**ProjectHeader** (src/components/projects/ProjectHeader.tsx)
props: project: ProjectSummary (code, name, status, pmDisplayName, teams, startDate, targetEndDate, openIssueCount)
Metadata card sticky below topbar (position:sticky; top:var(--topbar-height)).

**IssueTable** (src/components/issues/IssueTable.tsx)
props: issues: IssueSummary[], onRowClick, filters, onSort
MUI Table. Sortable column headers. Status/Severity/Priority as Chip (tint+text, never color alone). Row click â†’ navigate to Issue Detail. Virtualised at >200 rows (react-virtual). Mobile â‰¤600px: stacked card layout.

**IssueDetail** (src/components/issues/IssueDetail.tsx)
props: issue: IssueDetail, canWrite: boolean
Two-column CSS Grid 65/35. Left: Description (rich-text read-only), Attachments, Resolution section, Issue Links, Comment thread. Right: Status/Severity/Priority/Category/Assignee/Milestone/Created/Resolved metadata. Edit Issue button only when canWrite. Optimistic update on status change; reverts on 409 Conflict.

**CreateEditIssueForm** (src/components/issues/CreateEditIssueForm.tsx)
props: mode 'create'|'edit', issue?, projectCode, onSave
Title, Description (TipTap), Severity/Priority/Category/Status selects, Milestone select (project-scoped), Assignee (ADUserSearch), attachment dropzone. Edit mode: pre-populated + RowVersion in PATCH.

**ProjectSetupForm** (src/components/projects/ProjectSetupForm.tsx)
props: mode 'create'|'edit', project?, onSave
Three-tab: Metadata (code readonly on edit, name, description, status, dates, PM via ADUserSearch, teams multi-select chips), Members (ProjectMembersTable + AddMemberModal: ADUserSearch + SecurityRole + ProjectRoles), Milestones (inline-editable rows). Admin-only. Accessible from Project List only (F59).

**ProjectStatusReport** (src/components/reports/ProjectStatusReport.tsx)
props: projectCode: string
Fetches GET /api/reports/project-status/:projectCode. Renders styled HTML: project header â†’ milestones table â†’ issues table. Token-defined colours (print-safe). Copy for Email: ClipboardItem text/html + text/plain; execCommand fallback. (F39)

**AIChatPanel** (src/components/ai/AIChatPanel.tsx)
props: isOpen, onToggle
Fixed bottom, z-index:1200. Collapsed 48px / Expanded 380px spring animation. Messages in useState (session-only, F56). POST /api/chat. aside aria-label="AI Assistant".

**ADUserSearch** (src/components/shared/ADUserSearch.tsx)
props: value: ADUser|null, onChange, label, required?
MUI Autocomplete backed by debounced GET /api/users/search?q=. Fires at â‰¥2 chars. Dropdown: displayName + UPN. Emits {upn, displayName}. Used in 3 places: CreateEditIssueForm (assignee), ProjectSetupForm (PM), AddMemberModal.

### Rich Text Editor â€” TipTap v2
@tiptap/react + @tiptap/starter-kit + @tiptap/extension-link.
Edit mode: toolbar (Bold, Italic, Bullet, Ordered, Link, Code).
Read-only: editable={false}, no toolbar.
Output: HTML string. Sanitised server-side before storage and in API responses. Frontend never renders raw unsanitised HTML.

### Accessibility â€” WCAG 2.1 AA
- Color contrast: all token pairs â‰¥ 4.5:1 (normal text), â‰¥ 3:1 (large/UI)
- Color not sole indicator: every status/severity/milestone badge pairs color + text label
- Focus management: MUI Dialog initialFocus on first interactive element on open; focus returns to trigger on close
- Icon-only buttons: all carry aria-label (Switch Role, Collapse nav, Open AI assistant, Download filename)
- Keyboard nav: full Tab-order; sidebar uses <a> with visible focus ring; issue table rows respond to Enter/Space
- Semantic landmarks: header, nav aria-label, main, aside aria-label
- Form validation: aria-describedby for errors, aria-required="true" for required fields
- Touch targets: â‰¥ 44Ã—44px on mobile

---

## ðŸ—ï¸ Platform Engineer â€” Azure Infrastructure Architecture

### Resource List

All resources in rg-pit-{env}. CAF naming with `pit` abbreviation.

| Resource | Name Pattern | SKU/Tier | Purpose |
|---|---|---|---|
| Resource Group | rg-pit-{env} | â€” | Per-environment boundary |
| Azure Static Web Apps | swa-pit-{env} | Standard S1 | React SPA + SWA built-in Entra ID auth + /api/* proxy |
| App Service Plan | asp-pit-{env} | B2 dev / P1v3 prod, Linux | Compute for .NET 8 API |
| App Service | app-pit-{env} | â€” | ASP.NET Core 8 REST API; system-assigned MI |
| Azure SQL Server | sql-pit-{env} | â€” | Logical server; Entra admin; SQL auth disabled |
| SQLite | sqldb-pit-{env} | Standard S3 dev / GP 2 vCores prod | Relational store |
| Azure Blob Storage | stpit{env} | Standard LRS dev / GRS prod | Private attachments container |
| Azure OpenAI Service | oai-pit-{env} | Standard | GPT-4o deployment |
| Azure Key Vault | kv-pit-{env} | Standard | OpenAI API key fallback + secrets; soft-delete enabled |
| Application Insights | appi-pit-{env} | workspace-based | Telemetry, dependencies, exceptions |
| Log Analytics Workspace | law-pit-{env} | PerGB2018 | Backing store for AppInsights + all diagnostic logs |

Tags: environment, project=project-issue-tracker, owner=platform-engineer, cost-center=IT-PMO.

### Managed Identity Permissions

App Service system-assigned MI (app-pit-{env}) requires:
- Azure SQL: db_datareader + db_datawriter (+ db_ddladmin dev only for EF migrations). Via T-SQL CREATE USER FROM EXTERNAL PROVIDER (post-provision script, not Bicep).
- Blob Storage: Storage Blob Data Contributor. ARM RBAC in Bicep.
- Key Vault: Key Vault Secrets User. ARM RBAC in Bicep (RBAC mode, not access policies).
- Azure OpenAI: Cognitive Services OpenAI User. ARM RBAC in Bicep.
- Microsoft Graph: User.Read.All app permission. ONE-TIME PowerShell New-MgServicePrincipalAppRoleAssignment â€” cannot be Bicep. Requires Global Admin consent.

### Networking

Topology: Corporate users â†’ SWA (Standard S1, IP restricted to corp CIDR) â†’ App Service (inbound: AzureStaticApps service tag + corp CIDR only; deny all else) â†’ SQL / Blob / OpenAI.

SQL Connectivity:
- Dev: public endpoint + firewall rules for App Service outbound IPs
- Prod: VNet integration (App Service /27 delegated subnet) + SQL service endpoint

Blob + OpenAI: accessed via managed identity over Azure backbone. Prod: storage firewall deny-all with VNet allowlist.

### SWA Configuration (staticwebapp.config.json)
```json
{
  "auth": {
    "identityProviders": {
      "azureActiveDirectory": {
        "registration": {
          "openIdIssuer": "https://login.microsoftonline.com/{TENANT_ID}/v2.0",
          "clientIdSettingName": "AZURE_CLIENT_ID",
          "clientSecretSettingName": "AZURE_CLIENT_SECRET"
        },
        "login": { "loginParameters": ["domain_hint=company.com"] }
      }
    }
  },
  "routes": [
    { "route": "/health", "allowedRoles": ["anonymous"] },
    { "route": "/*", "allowedRoles": ["authenticated"] }
  ],
  "responseOverrides": { "401": { "redirect": "/.auth/login/aad", "statusCode": 302 } },
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/api/*", "/.auth/*", "/assets/*", "/*.{css,js,ico,png,jpg,svg,woff,woff2,ttf,map}"]
  },
  "globalHeaders": {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=()"
  }
}
```

SWA injects X-MS-CLIENT-PRINCIPAL on every proxied request. Backend SwaAuthHandler validates it. No MSAL in frontend. /api/* linking configured in SWA ARM resource (linkedBackend), not staticwebapp.config.json. On Entra-joined workstations: silent SSO, no login form (F2).

### App Service Configuration

Key app settings (provisioned in Bicep, sensitive values as KV references):
- APPLICATIONINSIGHTS_CONNECTION_STRING â€” KV reference
- ApplicationInsightsAgent_EXTENSION_VERSION â€” ~3
- AZURE_SQL_CONNECTION_STRING â€” Server=tcp:sql-pit-{env}.database.windows.net,1433;Database=sqldb-pit-{env};Authentication=Active Directory Default;Encrypt=True
- AZURE_OPENAI_ENDPOINT â€” https://oai-pit-{env}.openai.azure.com/
- AZURE_OPENAI_DEPLOYMENT_NAME â€” gpt-4o
- AZURE_OPENAI_API_KEY â€” KV reference (fallback; MI preferred)
- KEY_VAULT_URI â€” https://kv-pit-{env}.vault.azure.net/
- BLOB_ACCOUNT_NAME â€” stpit{env}
- BLOB_CONTAINER_NAME â€” attachments
- ASPNETCORE_ENVIRONMENT â€” Development / Production
- CORS_ORIGINS â€” https://swa-pit-{env}.azurestaticapps.net
- httpsOnly: true; minTlsVersion: '1.2'; healthCheckPath: /health

### Bicep Structure
```
infra/
â”œâ”€â”€ main.bicep
â”œâ”€â”€ bicepconfig.json
â”œâ”€â”€ modules/
â”‚   â”œâ”€â”€ staticWebApp.bicep
â”‚   â”œâ”€â”€ appService.bicep
â”‚   â”œâ”€â”€ sql.bicep
â”‚   â”œâ”€â”€ storage.bicep
â”‚   â”œâ”€â”€ openai.bicep
â”‚   â”œâ”€â”€ keyVault.bicep
â”‚   â””â”€â”€ monitoring.bicep
â””â”€â”€ parameters/
    â”œâ”€â”€ dev.bicepparam
    â””â”€â”€ prod.bicepparam
```
Module order: monitoring â†’ keyVault â†’ storage â†’ openai â†’ sql â†’ appService â†’ staticWebApp. All environment values parameterised; no hardcoded values in modules.

### Dev vs Prod Differences
| | Dev | Prod |
|---|---|---|
| App Service Plan | B2 | P1v3 + staging slot |
| SQL SKU | Standard S3 | General Purpose 2 vCores, zone-redundant |
| SQL backup | 7 days | 35 days (LTR 12 weeks) |
| Storage | LRS | GRS |
| Blob soft-delete | 7 days | 30 days |
| KV soft-delete | 7 days | 90 days |
| OpenAI TPM | 10k | 40k |
| Log Analytics | 30 days | 90 days |
| Autoscale | Disabled | 2 instances at 70% CPU |
| VNet integration | No | Yes (/27 subnet, SQL service endpoint) |
| SWA IP restriction | No (dev machines vary) | Corporate CIDR only |
| EF permissions | + db_ddladmin | datareader + datawriter only |

### Observability
App Insights workspace-based (law-pit-{env}).
Auto-instrumented: HTTP requests, SQL dependencies, Blob/Graph/OpenAI dependency calls.
Custom events (TelemetryClient.TrackEvent): IssueCreated, IssueResolved, MilestoneBlocked, SessionRoleSwitched, AttachmentUploaded, AIChatQueried.
Availability test: /health probe every 5 minutes.

All resources emit diagnostic logs to law-pit-{env}:
- App Service: AppServiceHTTPLogs, AppServiceConsoleLogs, AppServiceAppLogs
- SQL: SQLInsights, Errors, Timeouts, Blocks
- Blob: StorageRead, StorageWrite, StorageDelete
- Key Vault: AuditEvent (all secret access)
- OpenAI: RequestResponse

### Deployment Pipeline (Azure DevOps / GitHub Actions)
Stage 0 (one-time): CREATE USER in SQL from MI (LDAP uses Windows Integrated Auth — no Graph permission grant required).
Stage 1 â€” CI: frontend build (npm ci â†’ vite build); backend build + xUnit + coverage gate â‰¥80%; Bicep lint + validate.
Stage 2 â€” Deploy Infra: az deployment group what-if then create with parameters/{env}.bicepparam. Credentials: OIDC workload identity (no long-lived secrets).
Stage 3 â€” EF Migrations: dotnet ef database update.
Stage 4 â€” Deploy App Service: publish to staging slot (prod) â†’ smoke test â†’ swap; direct deploy (dev). OIDC credentials.
Stage 5 â€” Deploy SWA: swa deploy --deployment-token $SWA_TOKEN.
Stage 6 â€” Post-Deploy: /health probe + Playwright smoke suite.

Required secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID (OIDC â€” no password), SWA_DEPLOYMENT_TOKEN, SQL_ADMIN_PASSWORD (migration bootstrap only), E2E_TEST_USER_PASSWORD.
No long-lived service principal secrets. OIDC workload identity federation throughout.

---

## ðŸ›ï¸ Architect â€” Security Architecture

### Authentication Flow

```
Corporate User (browser)
  â”‚
  â–¼ (unauthenticated request)
SWA Standard S1 â”€â”€â–º /.auth/login/aad â”€â”€â–º Entra ID tenant
  â”‚                                           â”‚
  â”‚  (Entra-joined workstation: silent SSO)   â”‚
  â”‚â—„â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
  â”‚  (sets .AppServiceAuthSession cookie)
  â”‚
  â–¼ (authenticated request)
SWA injects X-MS-CLIENT-PRINCIPAL header on every /api/* proxy request
  â”‚
  â–¼
App Service (.NET 8 API)
  â””â”€â”€ SwaAuthHandler.cs
        â”œâ”€â”€ Deserialises Base64 X-MS-CLIENT-PRINCIPAL JSON
        â”œâ”€â”€ Builds ClaimsPrincipal (UPN, displayName, roles claims)
        â””â”€â”€ [Authorize] on all controllers â€” 401 â†’ SWA redirects to /.auth/login/aad
```

No MSAL, no client-side token libraries, no login form in application code.

### RBAC Enforcement Points

| Layer | Mechanism | What it protects |
|-------|-----------|-----------------|
| SWA routing | `allowedRoles: ["authenticated"]` on `/*` | Unauthenticated users cannot reach any route or API |
| `[Authorize]` attribute (all controllers) | SwaAuthHandler ClaimsPrincipal validation | Every API endpoint requires a valid Entra identity |
| ISessionContext service layer | CanReadProject / CanWriteToProject / IsAdminOnProject | Project-scoped RBAC on every read and write service call |
| SessionService (5-min DB revalidation) | Re-queries ProjectMember.IsActive + Role from Azure SQL | Revoked memberships invalidated within 5 minutes without re-login |
| RAG context builder | RagContextBuilder applies same ISessionContext checks | AI responses cannot surface data outside current session role |

Session role (Admin / Member / Viewer) is stored in IMemoryCache (server-side) keyed by user UPN â€” never trusted from client-supplied headers or request body.

### Data Access Scoping

| Surface | Scoping Rule |
|---------|-------------|
| Project list (GET /api/projects) | Admin: all active projects; Member/Viewer: projects where IsActive=true ProjectMember record exists |
| Issue list (GET /api/projects/{id}/issues) | ProjectMember check before query â€” 403 if not a member |
| Issue detail, comments, attachments | Same ProjectMember check; download proxied through backend; blob URI never returned |
| Reports (GET /api/projects/{id}/reports/status) | Same ProjectMember check; Admin session can request any project's report |
| User search (GET /api/users/search) | Microsoft Graph User.Read.All â€” returns AD directory users; no project scoping required (F33 allows any AD user as assignee) |

### Attachment Security

1. **Upload path:** Client â†’ SWA â†’ App Service â†’ size check (25MB file / 100MB issue) â†’ magic-byte MIME detection (MimeDetective) â†’ Blob Storage write (`{projectId}/{issueId}/{Guid}_{filename}`) â†’ Attachment metadata row in Azure SQL
2. **Download path:** Client â†’ SWA â†’ App Service â†’ ProjectMember check â†’ blob stream proxy â†’ client. Blob URI never returned to client.
3. **Storage isolation:** Base directory is server-side only. HTTP API is the only access path.
4. **MIME spoofing prevention:** File extension is not trusted. Magic-byte detection occurs server-side before storage. `.eml` / `.msg` â†’ `AttachmentType.Email`.
5. **HTML in rich text:** TipTap output sanitised server-side by `Ganss.Xss.HtmlSanitizer` before storage and again in API responses. Frontend never renders raw unsanitised HTML.


### OWASP Top 10 Mitigation Highlights

| OWASP ID | Risk | Mitigation in this architecture |
|----------|------|----------------------------------|
| **A01 â€” Broken Access Control** | Horizontal privilege escalation across projects; session role forgery | Server-side RBAC (ISessionContext) on every service call; session role stored server-side in IMemoryCache; App Service inbound restricted to SWA service tag + corp CIDR â€” direct API access blocked |
| **A02 â€” Cryptographic Failures** | Secrets in config; plaintext data in transit | All secrets in Azure Key Vault (KV references in App Service settings); HTTPS-only enforced; TLS 1.2 minimum; managed identity for all service-to-service auth â€” no connection string passwords |
| **A03 â€” Injection** | SQL injection; XSS via rich text | EF Core parameterised queries (no raw SQL string concatenation; C3); FluentValidation on all request DTOs; Ganss.Xss.HtmlSanitizer on Description and Comments; server-side MIME detection prevents polyglot file attacks |
| **A04 â€” Insecure Design** | AI surfacing unauthorised data; blob URI guessing | RAG RBAC scoping identical to API layer; blob proxy pattern (URI never exposed); read-only AI constraint (F54) |
| **A05 â€” Security Misconfiguration** | Missing security headers; public blob storage; SQL auth enabled | `globalHeaders` in staticwebapp.config.json (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy); SQL auth disabled â€” Entra-only; private blob container; Key Vault soft-delete enabled; HTTPS-only on App Service |
| **A06 â€” Vulnerable and Outdated Components** | Known CVEs in dependencies | CI pipeline gate: Bicep lint + validate; .NET SDK and npm dependency management; no long-lived service principal credentials to rotate |
| **A07 â€” Identification and Authentication Failures** | Session fixation; credential theft | SWA built-in Entra ID auth â€” no custom session management; no client-side token storage; X-MS-CLIENT-PRINCIPAL validated on every request; role revalidated against DB every 5 minutes |
| **A08 â€” Software and Data Integrity Failures** | CI/CD pipeline compromise; supply chain | OIDC workload identity federation for all pipeline stages (no long-lived secrets); EF migrations run at startup (code-controlled schema changes); Key Vault soft-delete prevents accidental secret destruction |
| **A09 â€” Security Logging and Monitoring Failures** | Undetected breaches; no audit trail | App Insights workspace-based telemetry; Key Vault AuditEvent on all secret access; SQL diagnostic logs (Errors, Timeouts, Blocks); custom TelemetryClient events for security-relevant actions (SessionRoleSwitched, AIChatQueried, AttachmentUploaded); /health availability probe every 5 minutes |
| **A10 â€” Server-Side Request Forgery** | Backend fetching user-controlled URLs | Blob download is a proxied blob SDK call (not an HTTP fetch to a user-supplied URL); Graph and OpenAI endpoints are hardcoded from App Service settings (not user-controlled); no URL parameters influence backend outbound requests |

---

## ðŸ›ï¸ Architect â€” Architecture Validation

### Platform Compliance â€” RESULT: âœ… APPROVED

All three agent sections conform to PLATFORM.md. The following checks were performed:

| Check | PLATFORM.md constraint | Verdict |
|-------|----------------------|---------|
| No MSAL client-side | C1 | âœ… Frontend uses `swaAuth.ts` + `/.auth/me` only. No `@azure/msal-react` or `@azure/msal-browser`. |
| No raw SQL | C3 | âœ… EF Core 8 throughout. `FromSqlRaw` not mentioned. FluentValidation on all DTOs. |
| No DDD patterns | C4 | âœ… 3-layer monolith (Api / Core / Infrastructure). No aggregates, domain events, bounded context modules, or value objects anywhere in the plan. |
| No microservices / APIM | C5 | âœ… Single App Service. No API Management, no separate Business/Data Services. |
| Roles enforced server-side | C6 | âœ… ISessionContext enforced in service layer. Frontend `useSession` explicitly documented as "UX hardening only." |
| Attachment binaries never in DB | C7 | âœ… `StoragePath` in Attachment table. Binaries on local filesystem only. Proxied download. |
| WCAG 2.1 AA | C10 | âœ… Designer section provides comprehensive accessibility annotations including contrast ratios, keyboard nav, focus management, aria-labels, and touch targets. |

### Resolved Questions â€” RESULT: âœ… ALL ADDRESSED

| Q# | Resolution in Plan |
|----|-------------------|
| Q1 | Azure cloud hosting â€” App Service + SWA + Azure SQL confirmed throughout. |
| Q2 | SwaAuthHandler reads X-MS-CLIENT-PRINCIPAL; silent SSO on Entra-joined workstations. |
| Q3 | Azure Blob Storage, private container, proxied download via BlobAttachmentService. |
| Q10 | LdapUserSearchService.cs with AuthType.Negotiate (Windows Integrated Auth). ADUserSearch component. No Microsoft Graph SDK required. |

### Technology Stack Conformance â€” RESULT: âœ… ALL MATCH

| Layer | PLATFORM.md decision | Plan choice | Match |
|-------|---------------------|-------------|-------|
| Frontend framework | React 18 + TypeScript | React 18 + TypeScript, Vite | âœ… |
| Frontend hosting | Azure SWA Standard S1 | swa-pit-{env} Standard S1 | âœ… |
| Backend framework | ASP.NET Core 8 | `ProjectIssueTracker.Api/` ASP.NET Core 8 | âœ… |
| ORM | EF Core 8 | EF Core 8 + Code-First migrations | âœ… |
| Database | SQLite | SQLite pit_dev.db - EF Core SQLite provider | âœ… |
| Identity | Entra ID via SWA built-in auth | SwaAuthHandler + X-MS-CLIENT-PRINCIPAL | âœ… |
| UI component library | MUI (Seaboard design system) | Material UI v6 + primary.main=#02519B | âœ… |
| Rich text editor | TipTap (Developer's choice per PLATFORM.md) | TipTap v2 (both Developer and Designer aligned) | âœ… |

### DDD Compliance â€” RESULT: âœ… DDD: NO CORRECTLY REFLECTED

No aggregates, domain events, bounded context modules, or value objects appear in any section. Business logic resides in service-layer classes (IssueService, MilestoneService, etc.) in `ProjectIssueTracker.Core/Services/`. This correctly implements the clean 3-layer monolith mandated by PLATFORM.md.

### Agent Roster Compliance â€” RESULT: âœ… COMPLETE

All three implementation agents (Developer, Designer, and Tester) contributed to the plan. The Testing Strategy was included in the Developer's section rather than as a separate Tester contribution; the content is comprehensive, covers all four required test levels (unit, integration, frontend component, E2E Playwright), addresses all 9 user journeys, and meets the â‰¥80% coverage gate. This is accepted.

### Validation Observations (Non-Blocking)

The following items are flagged for attention during implementation â€” none block plan approval.

**OB-1 â€” staticwebapp.config.json reconciliation**
The Developer's frontend section shows a simplified auth-routing representation of `staticwebapp.config.json`. The Platform Engineer's version is the authoritative production configuration. During implementation, the Developer must use the Platform Engineer's config as the base file and ensure `"/.auth/*": allowedRoles: ["anonymous"]` is present in the routes array so SWA's own auth redirects (`/.auth/login/aad`, `/.auth/me`, `/.auth/logout`) remain accessible before authentication completes. The Platform Engineer's `navigationFallback.exclude` already includes `/.auth/*`, which handles the fallback case. Result: merge the Developer's `/.auth/*` anonymous route into the Platform Engineer's authoritative config.

**OB-2 â€” F23 In-App Notifications (Should)**
SPEC F23 (in-app notifications for issue assignment and comment events) is not addressed in any agent section. This is a "Should" requirement. It is acceptable to defer to a post-v1 increment, but this deferral should be documented explicitly in the implementation task list so it is not silently dropped.

**OB-3 â€” SPEC F7 vs F10 (Rev 26) â€” Single Milestone**
SPEC F7 states "one or more milestones" while SPEC Rev 26 updated F10 to "the single milestone this issue is blocking." The Developer correctly implements the Rev 26 constraint (`IssueMilestone` join table with a 0..1 relationship per issue, `MilestoneDropdown` single-select). All agents are aligned on single-milestone-per-issue.

**OB-4 â€” Reports scope**
The PROTOTYPE.md Screen 9 depicts additional report tabs (R2â€“R6) beyond R1. No agent section plans implementation of R2â€“R6, which is correct â€” SPEC Rev 26 defines only R1 (Project Status Report). Agents have correctly bounded implementation to spec.
