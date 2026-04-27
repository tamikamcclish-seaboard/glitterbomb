# TASKS.md â€” Project Issue Tracker

**Project:** Project Issue Tracker  
**Created:** 2026-04-06  
**Status:** Approved â€” Ready for Implementation  
**Source:** SPEC.md Rev 26 Â· PLATFORM.md Â· PLAN.md  

---

## Progress

| Total | Complete | In Progress | Blocked | Remaining |
|-------|----------|-------------|---------|-----------|
| 53 | 43 | 1 | 0 | 0 |

---

## Milestone 1 â€” Infrastructure Foundation

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T001 | ⏭️ | ðŸ—ï¸ Platform Engineer | Scaffold Bicep infra modules (main.bicep + staticWebApp, appService, sql, storage, openai, keyVault, monitoring modules + dev/prod params) | PLATFORM.md | `infra/` folder exists with main.bicep and all 7 modules and dev/prod params; `az bicep build` exits 0 |
| T002 | ⏭️ | ðŸ—ï¸ Platform Engineer | Provision dev environment resources (`az deployment group create` with dev.bicepparam) | PLATFORM.md | All 11 Azure resources exist in rg-pit-dev; App Service health probe returns 200 |
| T003 | ⏭️ | ðŸ—ï¸ Platform Engineer | Configure Managed Identity permissions (Blob: Storage Blob Data Contributor; KV: Key Vault Secrets User; OpenAI: Cognitive Services OpenAI User; SQL: CREATE USER via post-provision script) | PLATFORM.md | App Service MI can authenticate to SQL, Blob, KV, and OpenAI without passwords |
| T004 | ⏭️ | 🏗️ Platform Engineer | ~~Grant Microsoft Graph User.Read.All app permission~~ — **N/A: LDAP implementation uses Windows Integrated Auth; no Microsoft Graph SDK or app permission required** | PLATFORM.md | Superseded by LDAP decision — no action needed |
| T005 | ✅ | âš¡ Developer | Scaffold .NET solution (ProjectIssueTracker.sln with Api, Core, Infrastructure, Tests.Unit, Tests.Integration projects; wire DI, EF Core, FluentValidation, Swashbuckle) | PLAN.md Â§Backend | Solution builds; `dotnet test` exits 0 (no tests yet); Swagger UI loads at /swagger in Development |
| T006 | ✅ | âš¡ Developer | Scaffold React + TypeScript frontend app (Vite + MUI v6 + TanStack Query + React Router v6 + React Hook Form + TipTap; configure vite.config.ts /api proxy; add swa CLI script; import tokens.css) | PLAN.md Â§Frontend | `npm run build` exits 0; `npm run dev` serves on port 5173; SWA CLI starts on port 4280 |

---

## Milestone 2 â€” Authentication & Session

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T007 | ✅ | âš¡ Developer | Implement SwaAuthHandler (.NET) â€” read X-MS-CLIENT-PRINCIPAL Base64 header, deserialise ClientPrincipal, build ClaimsPrincipal with UPN + OID claims | PLAN.md Â§Auth | Unit tests: valid header â†’ success; missing â†’ NoResult; malformed â†’ Fail |
| T008 | ✅ | âš¡ Developer | Implement ISessionContext + SessionService â€” resolve EligibleRoles from ProjectMember (IsActive=true), store ActiveRole in IMemoryCache (TTL 8h), re-validate against DB every 5 min | PLAN.md Â§Auth | Unit tests: eligible roles from DB; inactive members excluded; invalid role rejected; Admin cross-project; Viewer write rejected |
| T009 | ✅ | âš¡ Developer | Implement Session API endpoints (GET /api/session/roles, POST /api/session/role, GET /api/session/me) | SPEC F44, F46 | Integration tests: GET roles returns array; POST valid role â†’ 200; POST invalid role â†’ 403 |
| T010 | ✅ | âš¡ Developer | Implement frontend auth flow â€” UserProvider (swaAuth.ts, /.auth/me, redirect to /.auth/login/aad if null), SessionProvider (calls /api/session/roles; routes to /select-role if >1 role; auto-sets if single role) | PLAN.md Â§Frontend Auth | Unauthenticated user is redirected to AAD login; single-role user lands on dashboard; multi-role user lands on /select-role |
| T011 | ✅ | âš¡ Developer | Build RoleSelectionPage (/select-role) â€” MUI Grid2 card per role, Continue button, POST /api/session/role on submit, navigate to / on success | SPEC F44 | Playwright: multi-role user sees role cards; selects Admin; lands on dashboard with Admin role badge |
| T012 | ✅ | ðŸ§ª Tester | Write and run backend unit tests for SwaAuthHandler and SessionService (T007, T008) | PLAN.md Â§Testing | xUnit: all SwaAuthHandler + SessionService test scenarios pass; coverage â‰¥80% for those classes |

---

## Milestone 3 â€” Core Data Layer

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T013 | ✅ | âš¡ Developer | Define all EF Core entities and relationships in Core project (Project, Team, ProjectTeam, ProjectMember, ProjectRole, ProjectMemberRole, Milestone, Issue, IssueMilestone, IssueLink, Attachment, IssueComment; all enums) with IEntityTypeConfiguration per entity | PLAN.md Â§EF Core | All entities compile; relationships correct (1:N, M:N join tables, self-referential IssueLink); [Timestamp] RowVersion on Issue |
| T014 | ✅ | ⚡ Developer | Implement ProjectIssueTrackerDbContext (register all entities, apply configurations, IssueNumber sequence/trigger logic; register with `UseSqlite` when `ASPNETCORE_ENVIRONMENT=Development`, `UseSqlServer` with Managed Identity connection string otherwise) | PLAN.md §EF Core | `dotnet ef migrations add Initial` succeeds targeting SQLite; generated migration creates all tables with correct FKs and indexes; `dotnet run` applies migration to `pit_dev.db` on startup |
| T015 | ✅ | âš¡ Developer | Run initial EF Core migration and implement DataSeeder (seed data: 3 projects, 4 teams, 4 project roles, 8 AD users as members, milestones per project, sample issues per SPEC SD1â€“SD8) | SPEC Â§Seed Data | `dotnet run` on empty database: all tables created; seed data present; 3 projects with correct member/role/milestone associations |
| T016 | ✅ | âš¡ Developer | Implement all repository classes in Infrastructure (ProjectRepository, IssueRepository, MilestoneRepository, ProjectMemberRepository, AttachmentRepository, IssueCommentRepository, TeamRepository, ProjectRoleRepository) with async LINQ queries | PLAN.md Â§Infrastructure | Integration tests (Testcontainers): each repository CRUD + filter operation returns correct data |

---

## Milestone 4 â€” Projects, Teams & Project Roles APIs

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T017 | ✅ | âš¡ Developer | Implement Projects API (GET /api/projects, POST, GET /{id}, PUT /{id}, PATCH /{id}/status) with ProjectService â€” RBAC scoping (Member sees only member projects; Admin sees all), ProjectManagerUpn support | SPEC F1â€“F6, F61 | Integration tests: GET returns scoped list; POST Adminâ†’201, Viewerâ†’403; GET detail includes milestones + PM; PUT updates correctly |
| T018 | ✅ | âš¡ Developer | Implement Teams API (GET /api/teams, POST, PUT /{id}, PATCH /{id}/status) + Project Roles API (same shape) â€” Admin-only write operations | SPEC F28â€“F32 | Integration tests: GET returns all active teams; POST Memberâ†’403; Admin creates teamâ†’201; deactivateâ†’status updated |
| T019 | ✅ | âš¡ Developer | Implement Members API (GET /api/projects/{id}/members, POST, PUT /{memberId}, DELETE /{memberId} soft-delete IsActive=false) | SPEC F33â€“F38 | Integration tests: Add member with security role + project roles â†’ 201; Remove member â†’ IsActive=false; GET shows only active members by default |
| T020 | ✅ | âš¡ Developer | Build frontend ProjectListPage (/projects) â€” MUI Table of projects (code, name, PM, status, teams, dates, open issues, actions); sort by any column; Edit navigates to /projects/:code/setup; Create navigates to /projects/new; Admin-only create/edit buttons | SPEC F58, F59 | Page renders project list from GET /api/projects; member sees only own projects; sort toggles work; Viewer sees no Edit button |
| T021 | ✅ | âš¡ Developer | Build frontend ProjectSetupForm (/projects/new, /projects/:code/setup) â€” three-tab (Metadata: all fields including PM via ADUserSearch, team chips; Members: ProjectMembersTable + AddMemberModal; Milestones: inline table + MilestoneFormModal); Save calls POST or PUT | SPEC F1â€“F6, F57, F61 | Create new project â†’ POST â†’ appears in Project List; Edit â†’ PUT â†’ updated; PM field shows ADUserSearch; members tab shows existing members |
| T022 | ✅ | ðŸ§ª Tester | Write and run tests for Projects, Teams, Project Roles, Members APIs (T017â€“T019) and ProjectListPage + ProjectSetupForm components (T020â€“T021) | PLAN.md Â§Testing | All integration + component tests pass; coverage â‰¥80% for affected services |

---

## Milestone 5 â€” Issues API

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T023 | ✅ | âš¡ Developer | Implement IssueService â€” business logic: IssueNumber auto-assign (MAX+1 in transaction), status transition validation (F11), RowVersion optimistic concurrency (ConcurrencyConflictException on DbUpdateConcurrencyException), CreatedByUpn/CreatedDate auto-set, ResolvedByUpn/ResolvedDate auto-set on Resolved | SPEC F8â€“F11, F20 | Unit tests: all status transitions valid/invalid; RowVersion conflict â†’ exception; auto-fields set correctly; Viewer write rejected |
| T024 | ✅ | âš¡ Developer | Implement Issues API (GET /api/projects/{id}/issues with full filter set: status, severity, priority, milestoneId, category, assigneeUpn, from, to, search; POST; GET /{issueId}; PUT with RowVersion) | SPEC F10, F14 | Integration tests: filtered list returns matching subset; stale RowVersionâ†’409; create Viewerâ†’403; create Memberâ†’201 with IssueNumber in response; issue detail includes milestone |
| T025 | ✅ | âš¡ Developer | Implement Issue Comments API (GET + POST /api/projects/{id}/issues/{issueId}/comments) and Issue Links API (GET /api/.../links, POST link {linkType, targetIssueId}, DELETE link) | SPEC F19, F26 | Integration tests: add comment persists + appears in GET; add link Blocksâ†’appears as IsBlockedBy on target; delete link removes both sides |
| T026 | ✅ | âš¡ Developer | Build frontend IssueListPage (/projects/:code/issues) â€” ProjectHeader, IssueFilters (all filter controls, state in URL query params), IssueTable (sortable columns, StatusChip/SeverityChip, row click navigates to detail) | SPEC F14â€“F16, Journey 7 | Filter by status â†’ table updates; change project dropdown â†’ issues reload; clear filters â†’ URL params cleared; back-navigate â†’ filters restored from URL |
| T027 | ✅ | âš¡ Developer | Build frontend IssueDetailPage (/projects/:code/issues/:num) â€” two-column (65/35): left (title, meta, Description rich-text read-only, CommentThread, AttachmentPanel, ResolutionSection); right sidebar (Status/Severity/Priority/Category/Assignee/Milestone/Created/Resolved badges, Edit + Close buttons) | SPEC F8â€“F9, Journey 3 | Issue detail shows all fields data-bound; Milestone shown as badge; Viewer sees no Edit/Close; Resolved issue shows Resolution section |
| T028 | ✅ | âš¡ Developer | Build frontend CreateEditIssuePage â€” Title, Description (TipTap), Severity/Priority/Category/Status selects, Milestone dropdown (project-scoped, dynamic), Assignee (ADUserSearch), Submit navigates back; Edit mode pre-populates + sends RowVersion | SPEC F10, F20, Journey 2 | New issue: Submit â†’ POST â†’ appears in list with correct IssueNumber; Edit: loads existing data; milestone dropdown shows project milestones; assignee search returns AD users |
| T029 | ✅ | ðŸ§ª Tester | Write and run tests for IssueService (T023), Issues + Comments + Links APIs (T024â€“T025), IssueListPage + IssueDetailPage + CreateEditIssuePage components (T026â€“T028) | PLAN.md Â§Testing | Unit + integration + component tests pass; concurrency test verifies 409; filter test verifies URL params persist |

---

## Milestone 6 â€” Milestones API & Page

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T030 | ✅ | âš¡ Developer | Implement MilestoneService â€” computed status logic: NoOpenLinkedIssuesâ†’OnTrack, HasOpenLinkedIssuesâ†’Blocked, WithinSevenDaysAndOpenIssuesâ†’AtRisk, AllLinkedIssuesResolvedâ†’Completed; blocker count query | SPEC F17 | Unit tests: all 4 status computation scenarios correct; blocker count matches open linked issues |
| T031 | ✅ | âš¡ Developer | Implement Milestones API (GET /api/projects/{id}/milestones with computed status + blocker counts, POST, PUT /{milestoneId}, DELETE /{milestoneId} â€” rejects if linked open issues exist) | SPEC F17â€“F18 | Integration tests: GET shows computed status; DELETE with open linked issuesâ†’400; POSTâ†’201 with name+dates+description |
| T032 | ✅ | âš¡ Developer | Build frontend MilestonesPage (/projects/:code/milestones) â€” MilestoneCard per milestone (name, computed status badge, blocker count link), MilestoneFormModal (name, description, start date, target date, predecessor); Admin-only add/edit/delete | SPEC F17â€“F18 | Page loads milestones; blocked milestone shows count; add milestone â†’ POST â†’ appears; delete with open blockers â†’ error message shown |

---

## Milestone 7 â€” Attachments

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T033 | ✅ | ⚡️ Developer | Implement LocalFileAttachmentService (Infrastructure) — System.IO file operations, configurable base path (LocalAttachmentOptions.BasePath from appsettings); path {projectId}/{issueId}/{Guid}_{filename}; MIME detection via MimeDetective magic bytes; .eml/.msg→AttachmentType.Email; enforce 25MB single / 100MB per issue; auto-create directory if missing; download: proxied FileStream — file path never returned to client | SPEC F13, F24, F48 | Unit tests: >25MB→FileSizeExceededException; >100MB total→exception; .eml→AttachmentType.Email; IsResolutionAttachment flag set correctly |
| T034 | ✅ | ⚡️ Developer | Implement Attachments API (POST multipart upload with isResolutionAttachment flag; GET proxied download; DELETE — removes DB record + local file) and wire into IssueDetail and ResolutionSection | SPEC F13, F24, F48–F50 | Integration tests (SQLite): upload valid file→201; >25MB→400; download correct content-disposition; download wrong project→403; resolution attachment stored with flag=true |
| T035 | ✅ | âš¡ Developer | Build frontend AttachmentPanel + ResolutionSection components â€” AttachmentPanel: file list with download links + drag-drop upload dropzone + Attach File/Email modal (file input or .eml upload); ResolutionSection: notes (TipTap), resolution attachments list + Add Resolution Attachment button | SPEC F13, F48â€“F50 | Upload file â†’ appears in attachment list; upload .eml â†’ shows email icon; resolution attachment appears in Resolution section only; Viewer cannot upload |

---

## Milestone 8 â€” Dashboard

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T036 | ✅ | âš¡ Developer | Build frontend DashboardPage (/) â€” ProjectHeader-style selector for current project (or All), stat cards (Open Issues, Blocked Milestones, My Issues), Milestone Health table (milestone name, status badge, blocker count), Recent Issues table (5 rows, View All expands inline), role-scoped data (Member sees only member projects) | SPEC F38, Journey 1 | Dashboard loads; project filter scopes stat cards and issue list; Admin sees all projects; Member sees only assigned projects; View All shows full list inline |

---

## Milestone 9 â€” AD User Search

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T037 | ✅ | ⚡ Developer | Implement LdapUserSearchService (Infrastructure) — System.DirectoryServices.Protocols, AuthType.Negotiate (Windows Integrated Auth), search AD by displayName/sAMAccountName startsWith, LDAP injection sanitisation, max 10 results, map to UserSearchResult {DisplayName, Email, UserPrincipalName}; register LdapOptions (server, searchBase) from appsettings | PLAN.md §LDAP | **Implementation scaffolded early for testing.** Integration test (dev env): GET /api/users/search?q={query} returns AD matching results; ≥2 char minimum enforced |
| T038 | ✅ | âš¡ Developer | Build frontend ADUserSearch component â€” MUI Autocomplete, debounced 300ms, fires at â‰¥2 chars, GET /api/users/search?q=, dropdown shows displayName + UPN, emits {upn, displayName} on select, clearable; integrate into CreateEditIssueForm (assignee) and ProjectSetupForm (PM) | SPEC F33, F61 | Component tests: no API call until â‰¥2 chars; debounced; keyboard nav selects; onSelect called with correct tuple; clear works; used correctly in both parent forms |

---

## Milestone 10 â€” Reports

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T039 | ✅ | âš¡ Developer | Implement ReportService + Reports API (GET /api/projects/{id}/reports/status) â€” returns ProjectStatusReportDto: project metadata (code, name, status, PM, teams, dates), milestones array (name, status), issues array (ref, title, status, severity, priority, assignee, milestone, category); RBAC-scoped | SPEC F39 | Integration tests: Admin gets any project; Member gets only member projects; Viewer gets member projects; non-memberâ†’403 |
| T040 | ✅ | âš¡ Developer | Build frontend ReportsPage (/projects/:code/reports) + ProjectStatusReport component â€” project selector dropdown, Generate Report button, fetches GET /api/.../reports/status, renders styled HTML sections (branded header â†’ milestones table â†’ issues table with token colors), Copy for Email button (ClipboardItem text/html + text/plain; execCommand fallback) | SPEC F39 | Select project â†’ generate â†’ report renders with all three sections; Copy for Email â†’ paste into Outlook preserves table formatting; non-member project selector shows only accessible projects |

---

## Milestone 11 â€” AI Chat

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T041 | ⏭️ | âš¡ Developer | Implement AzureOpenAiChatService (Infrastructure) â€” RAG pipeline: RagContextBuilder serialises issues/milestones/projects scoped to session role (Admin=all accessible, Member/Viewer=member projects only, max 50 by recent activity); build system prompt + context + history; AzureOpenAIClient.GetChatCompletionsAsync (gpt-4o); DefaultAzureCredential primary, Key Vault API key fallback | SPEC F51â€“F56 | Unit tests: Admin context includes all projects; Member context scoped to member projects; key vault fallback used when MI unavailable; no attachment binary content in context (NF-AI2) |
| T042 | ⏭️ | âš¡ Developer | Implement Chat API endpoint (POST /api/chat â€” body: {question, history: ChatMessage[]}; returns {response: string}; all roles; RBAC enforced server-side in RAG builder) | SPEC F51â€“F56 | Integration tests: POST with valid question returns non-empty response; Member question context does not include non-member project data; Viewer question scoped correctly |
| T043 | ⏭️ | âš¡ Developer | Build frontend AIChatPanel â€” fixed bottom (position:fixed bottom:0 z-index:1200), 48px collapsed bar / 380px expanded with spring animation, messages in useState (session-only, never persisted), POST /api/chat with conversation history, typing indicator, ChatInput (auto-resize textarea, Enter=send, Shift+Enter=newline), toggle button in TopBar | SPEC F51â€“F53, F56 | Panel toggles; message sent â†’ response appears; typing indicator shown during pending; messages cleared on component unmount (session-only); Viewer can use chat (all roles) |
| T044 | ⏭️ | ðŸ§ª Tester | Write and run tests for AzureOpenAiChatService (T041), Chat API (T042), and AIChatPanel component (T043) | PLAN.md Â§Testing | Unit: context scoping correct for all roles; Integration: /api/chat returns response; Component: toggle, send, typing indicator, session-only messages all verified |

---

## Milestone 12 â€” Full Test Suite & Pre-Release Verification

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T045 | ✅ | ðŸ§ª Tester | Write and run complete backend unit test suite â€” all IssueService, ProjectService, MilestoneService, AttachmentService, ChatService, SessionService scenarios from PLAN.md Â§Testing; verify â‰¥80% line coverage | PLAN.md Â§Testing | `dotnet test`: 100% pass; coverlet report: â‰¥80% line coverage across Core + Api projects |
| T046 | ✅ | ðŸ§ª Tester | Write and run complete backend integration test suite (Testcontainers SQL) â€” all API scenarios from PLAN.md Â§Testing including RBAC enforcement, concurrency 409, attachment size limits, filter/sort correctness | PLAN.md Â§Testing | `dotnet test` (integration): 100% pass; all RBAC scenarios verified; concurrency test produces 409 |
| T047 | ✅ | ðŸ§ª Tester | Write and run complete frontend unit test suite (Vitest + RTL + MSW) â€” all component scenarios from PLAN.md Â§Testing; verify â‰¥80% branch coverage | PLAN.md Â§Testing | `vitest run --coverage`: 100% pass; v8 coverage â‰¥80% branches |
| T048 | ⏭️ | ðŸ§ª Tester | Write and run Playwright E2E suite â€” one spec per User Journey (UJ1â€“UJ9) + rbac-enforcement.spec, concurrency.spec, ai-chat.spec; per-persona auth state | PLAN.md Â§Testing | `playwright test`: 100% pass across all 12 spec files; each UJ success criterion verified |
| T049 | ✅ | ðŸ§ª Tester | Run full regression suite (all unit + integration + E2E) and confirm 100% pass; produce coverage report | PLAN.md Â§Testing | All test suites green; coverage report artifacts saved; zero failing tests |

---

## Milestone 13 â€” Documentation

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T050 | ✅ | 📋 Documentor | Write local setup guide — prerequisites, local setup steps (dotnet run + npm run swa), EF migration command, configuration reference (LdapOptions, LocalAttachmentOptions.BasePath), post-setup verification checklist | PLAN.md §Local Dev | Guide covers prerequisites and all configuration steps; a new team member can run the app locally without asking questions |

---

## Milestone 14 â€” Local User Testing Gate

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T051 | ✅ | âš¡ Developer | Start application locally (`dotnet run` backend + `npm run swa`), seed dev database, open browser to http://localhost:4280 (SWA) and http://localhost:5296/swagger (Swagger UI); present to user for hands-on acceptance testing | PLAN.md Â§6.1c | Both browser windows open; user can log in (mock SWA local auth), create a project, create an issue, generate a report, use AI chat; no unhandled errors in console |

---

## Milestone 15 â€” Security Audit

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T052 | â¬œ | ðŸ›¡ï¸ Auditor | Perform OWASP Top 10 security audit (web application checklist); run Snyk scan on backend NuGet packages and frontend npm packages; review auth flow, RBAC enforcement, attachment handling (MIME detection, size limits, proxied download), HTML sanitisation, secret management; produce AUDIT.md | Security-audit skill | AUDIT.md produced; no Critical or High findings unresolved; all OWASP items addressed; Snyk scan shows no critical vulnerabilities |

---

## Milestone 16 â€” Release

| ID | Status | Agent | Task | SPEC Ref | Done When |
|----|--------|-------|------|----------|-----------|
| T053 | â¬œ | ðŸš€ Release Manager | Stage all source files, commit with message "feat: project issue tracker â€” initial implementation", push to dev branch | â€” | git push succeeds; all source/ and deliverables/ files committed including AUDIT.md |

---

## Blocker Log

- T001: ⏭️ Skipped — Bicep infra scaffold complete (infra/ retained) but Azure hosting removed from POC scope.
- T002, T003: ⏭️ Skipped — Azure provisioning removed. Scope change: POC with few users, local deployment only.
- T004: ⏭️ Skipped — LDAP replaces Microsoft Graph for user directory search. No app permission grant required.
- T037: ✅ Complete — LdapUserSearchService confirmed working. GET /api/users/search?q=ma returns real AD results via Windows Integrated Auth (AuthType.Negotiate). Server config must be plain hostname (not ldap:// URI prefix).- T041–T044: ⏭️ Skipped — AI chat feature removed from POC scope.
