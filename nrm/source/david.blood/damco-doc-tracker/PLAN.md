# PLAN — Damco Document Tracker

> **Phase:** 4 — Plan
> **Spec:** [SPEC.md](SPEC.md) | **Prototype:** [PROTOTYPE.md](PROTOTYPE.md) | **Platform:** [PLATFORM.md](PLATFORM.md)
> **Status:** ✅ Approved (Apr 7, 2026)
> **Date:** 2026-04-07

---

## Table of Contents

1. [Architecture Overview](#1--architecture-overview)
2. [Tech Stack](#2--tech-stack)
3. [Component Design](#3--component-design)
4. [Data Model](#4--data-model)
5. [API Design](#5--api-design)
6. [Infrastructure](#6--infrastructure)
7. [Security](#7--security)
8. [Testing Strategy](#8--testing-strategy)
9. [Deployment](#9--deployment)
10. [Risks & Mitigations](#10--risks--mitigations)
11. [Decision Log](#11--decision-log)

---

## Applicable Standards

| Skill | Governs |
|-------|---------|
| `react-standards/SKILL.md` | Frontend project structure, conventions, SWA deployment |
| `dotnet-standards/SKILL.md` | Backend project structure, API patterns, Swagger |
| `persistence-standards/SKILL.md` | MySQL schema design, data access patterns |
| `identity-auth/SKILL.md` | SWA built-in auth, `X-MS-CLIENT-PRINCIPAL`, authorization stub |
| `security-architecture/SKILL.md` | OWASP, defense in depth, security-first design |
| `design-principles/SKILL.md` | DRY, KISS, YAGNI, SoC, encapsulation |
| `testing-standards/SKILL.md` | Vitest + RTL (frontend), xUnit + NSubstitute (.NET), Playwright (E2E) |
| `azure-standards/SKILL.md` | Bicep templates, App Service, SWA provisioning |
| `design-system/SKILL.md` | Seaboard Foods MUI theme, color tokens, typography, accessibility |

---

## 1 — Architecture Overview

**Owner:** ⚡ Developer

### System Diagram

```mermaid
graph LR
    subgraph User["User Browser"]
        SPA["React SPA"]
    end

    subgraph Azure["Azure Cloud"]
        SWA["Azure Static Web Apps<br/>(React + staticwebapp.config.json)"]
        AUTH["SWA Built-in Auth<br/>(Entra ID)"]
        API["Azure App Service<br/>(.NET 8 REST API)"]
        DB["Azure Database<br/>for MySQL Flexible Server"]
    end

    SPA -->|HTTPS| SWA
    SWA -->|/.auth/login/aad| AUTH
    SWA -->|/api/* proxy| API
    API -->|MySQL connection<br/>(TLS)| DB
    AUTH -->|X-MS-CLIENT-PRINCIPAL| API
```

### Data Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant S as SWA (Auth + Proxy)
    participant A as .NET API
    participant D as MySQL

    U->>S: GET / (unauthenticated)
    S->>U: 302 → /.auth/login/aad
    U->>S: Entra ID login flow
    S->>U: Auth cookie set

    U->>S: GET /api/documents
    S->>A: Forward + X-MS-CLIENT-PRINCIPAL header
    A->>A: Parse principal, authorize
    A->>D: SELECT documents
    D->>A: Result set
    A->>U: 200 JSON response
```

### Component Relationships

| Layer | Components | Communicates With |
|-------|-----------|-------------------|
| **Presentation** | React SPA (4 pages, 12 reusable components) | API via `apiClient` (axios) |
| **API** | .NET 8 Minimal API (controllers, services, repos) | MySQL via Pomelo EF Core |
| **Persistence** | MySQL Flexible Server (4 tables) | — |
| **Identity** | SWA Built-in Auth (Entra ID) | Injects claims into API |

---

## 2 — Tech Stack

**Owner:** ⚡ Developer

### Frontend

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 18.3.x | UI framework |
| TypeScript | 5.6.x | Type safety |
| Vite | 6.x | Build tool + dev server |
| React Router | 7.x | Client-side routing |
| MUI (Material UI) | 6.x | Component library (design system) |
| @mui/icons-material | 6.x | Icon library (Material Icons) |
| axios | 1.7.x | HTTP client |
| date-fns | 4.x | Date formatting/calculation |
| @azure/static-web-apps-cli | 2.x | Local auth emulation (devDependency) |
| Vitest | 3.x | Unit testing (devDependency) |
| @testing-library/react | 16.x | Component testing (devDependency) |
| Playwright | 1.49.x | E2E testing (devDependency) |

**Rationale:** React + Vite is the approved frontend stack per `react-standards`. MUI aligns with the Seaboard Foods design system which mandates Material UI components. axios is the standard HTTP client. date-fns for lightweight immutable date utilities (business day calculations). No state management library — React Context + local state is sufficient for this app's complexity.

### Backend

| Technology | Version | Purpose |
|-----------|---------|---------|
| .NET | 8 (LTS) | Runtime |
| ASP.NET Core Minimal API | 8.x | HTTP API framework |
| Pomelo.EntityFrameworkCore.MySql | 8.0.x | MySQL EF Core provider |
| Swashbuckle.AspNetCore | 6.9.0 | OpenAPI/Swagger (mandatory per dotnet-standards) |
| Serilog.AspNetCore | 8.x | Structured logging |
| Serilog.Sinks.ApplicationInsights | 4.x | Log sink to App Insights |
| xUnit | 2.9.x | Unit + integration testing |
| NSubstitute | 5.3.x | Mocking (test) |
| Microsoft.AspNetCore.Mvc.Testing | 8.x | WebApplicationFactory integration tests |

**Rationale:** .NET 8 LTS is the default backend per PLATFORM.md. Minimal API for this small surface area (9 endpoints). Pomelo is the community-standard EF Core provider for MySQL. Serilog for structured logging to Application Insights.

### Persistence

| Technology | Version | Purpose |
|-----------|---------|---------|
| Azure Database for MySQL Flexible Server | 8.0 | Relational persistence |

**Rationale:** Departmental tier per PLATFORM.md. Shared data (2–5 users), relational structure (documents, statuses, comments with foreign keys). MySQL Flexible Server is the Azure-managed MySQL offering.

---

## 3 — Component Design

### 3.1 Frontend — ⚡ Developer + 🎨 Designer

#### Project Structure

```
frontend/
├── public/
│   └── staticwebapp.config.json
├── src/
│   ├── main.tsx                          # App entry + UserProvider wrapper
│   ├── App.tsx                           # Router setup
│   ├── theme.ts                          # MUI theme (Seaboard design system)
│   ├── auth/
│   │   ├── swaAuth.ts                    # SWA auth helpers (from identity-auth template)
│   │   ├── UserProvider.tsx              # Auth context provider
│   │   ├── AuthorizationContext.tsx       # Permissions context
│   │   ├── useAuthorization.ts           # can(action, resource) hook
│   │   └── Authorized.tsx                # Conditional render wrapper
│   ├── services/
│   │   ├── apiClient.ts                  # axios instance (baseURL: '')
│   │   ├── documentService.ts            # Document CRUD API calls
│   │   ├── commentService.ts             # Comment API calls
│   │   ├── reportService.ts              # Report metrics API calls
│   │   └── notificationService.ts        # Notification/aging API calls
│   ├── types/
│   │   ├── document.ts                   # Document, StatusHistory, DocumentType
│   │   ├── comment.ts                    # Comment
│   │   ├── report.ts                     # ReportMetrics, AgingDocument, StatusBreakdown
│   │   └── auth.ts                       # CurrentUser, Permission
│   ├── pages/
│   │   ├── DashboardPage.tsx             # S1 — Document Dashboard
│   │   ├── DocumentDetailPage.tsx        # S2 — Document Detail
│   │   └── ReportsPage.tsx               # S4 — Reports View
│   ├── components/
│   │   ├── AppHeader.tsx                 # Fixed top header (all screens)
│   │   ├── TabNav.tsx                    # Dashboard / Reports tab navigation
│   │   ├── StatusPill.tsx                # Color-coded status chip
│   │   ├── NotificationBanner.tsx        # Aging docs warning banner (S1)
│   │   ├── MetricCard.tsx                # KPI card (S4)
│   │   ├── DocumentTable.tsx             # Sortable, filterable doc table (S1, S4)
│   │   ├── MilestoneTimeline.tsx         # Vertical status progress (S2)
│   │   ├── HistoryFeedItem.tsx           # Status change entry (S2)
│   │   ├── CommentItem.tsx               # Comment card (S2)
│   │   ├── CommentInput.tsx              # Textarea + Post button (S2)
│   │   ├── FilterDropdown.tsx            # Status/Type filter (S1)
│   │   ├── ModalDialog.tsx               # Reusable modal overlay
│   │   └── AddDocumentModal.tsx          # S3 — Add Document form (uses ModalDialog)
│   ├── hooks/
│   │   ├── useDocuments.ts               # Fetch + filter + sort documents
│   │   ├── useDocument.ts                # Fetch single document detail
│   │   ├── useComments.ts                # Fetch + add comments
│   │   ├── useNotifications.ts           # Fetch aging notifications
│   │   └── useReportMetrics.ts           # Fetch report data
│   └── __tests__/                        # Co-located test files
├── e2e/                                  # Playwright E2E tests
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
└── staticwebapp.config.json
```

#### Routing

| Path | Page Component | Screen |
|------|---------------|--------|
| `/` | `DashboardPage` | S1 — Document Dashboard |
| `/documents/:id` | `DocumentDetailPage` | S2 — Document Detail |
| `/reports` | `ReportsPage` | S4 — Reports View |

S3 (Add Document Modal) is rendered as an overlay from `DashboardPage` — no separate route.

#### Component Tree

```
<UserProvider>                          ← Auth context (blocks render until authenticated)
  <AuthorizationProvider>               ← Permissions context (loads from /api/me/permissions)
    <ThemeProvider theme={seaboardTheme}>
      <BrowserRouter>
        <AppHeader />                   ← Fixed header, all pages
        <TabNav />                      ← Dashboard | Reports tabs
        <Routes>
          <Route path="/" element={<DashboardPage />}>
            └── <NotificationBanner />  ← Aging docs alert
            └── <FilterDropdown /> × 2  ← Status, Type
            └── <DocumentTable />       ← Clickable rows → /documents/:id
            └── <AddDocumentModal />    ← S3 overlay (uses ModalDialog)
          <Route path="/documents/:id" element={<DocumentDetailPage />}>
            └── <StatusPill />          ← Current status
            └── <MilestoneTimeline />   ← All 5 statuses with dates
            └── <HistoryFeedItem /> × N ← Status change feed
            └── <CommentItem /> × N     ← Comment thread
            └── <CommentInput />        ← Add comment
          <Route path="/reports" element={<ReportsPage />}>
            └── <MetricCard /> × 3      ← Avg response, total docs, aging count
            └── <DocumentTable />       ← Status breakdown + aging docs table
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  </AuthorizationProvider>
</UserProvider>
```

#### Component Specifications (🎨 Designer)

| Component | Props | Design Tokens |
|-----------|-------|---------------|
| **StatusPill** | `status: DocumentStatus` | Received: `#2196F3`, Under Review: `#02519B`, Feedback Sent: `#FF9800`, Response Received: `#4CAF50`, Closed: `#9E9E9E` |
| **NotificationBanner** | `count: number`, `onView: () => void`, `onDismiss: () => void` | BG: `#FFF3E0`, border: `#FF9800`, icon: warning |
| **MetricCard** | `icon: ReactNode`, `label: string`, `value: string \| number` | BG: `#F3F9FF`, border: `#E3E3E3` |
| **DocumentTable** | `documents: Document[]`, `onRowClick: (id) => void`, `sortField`, `sortDir` | Header BG: `#F7FAFF`, row hover: `#F3F9FF` |
| **MilestoneTimeline** | `history: StatusHistory[]`, `currentStatus: DocumentStatus` | Completed: `#4CAF50` check, Pending: `#9E9E9E` circle |
| **HistoryFeedItem** | `entry: StatusHistory` | Timestamp: `--font-date`, body: `--font-form-label` |
| **CommentItem** | `comment: Comment` | Author: `--font-group-label` bold, body: `--font-input` |
| **CommentInput** | `onSubmit: (text: string) => void` | Textarea border: `#E3E3E3`, Post button: primary |
| **FilterDropdown** | `label: string`, `options: string[]`, `value: string`, `onChange` | MUI Select style |
| **ModalDialog** | `open`, `title`, `onClose`, `children`, `actions` | Max-width 480px desktop, full-width mobile |
| **AppHeader** | (reads user from context) | BG: `#F7FAFF`, title: `--font-title`, Lato 700 |
| **TabNav** | `activeTab: 'dashboard' \| 'reports'` | `role="tablist"`, active: primary blue underline |

#### State Management

- **No external state library.** React Context for auth/permissions; local `useState` + custom hooks per page.
- Each page owns its data-fetching logic via custom hooks (`useDocuments`, `useDocument`, `useReportMetrics`).
- Data refetch strategy: on-navigation (DQ-2 resolution). No polling or WebSockets.

#### Responsive Breakpoints

| Breakpoint | Behavior |
|------------|----------|
| ≥1200px (Desktop) | Full layout — side-by-side panels on S2, 3-column metrics on S4 |
| 768–1199px (Tablet) | 2-column metrics, filter bar wraps |
| <768px (Mobile) | Single column, table → card list, modal → full-width |

---

### 3.2 Backend — ⚡ Developer

#### Project Structure

```
backend/
├── DamcoDocTracker.Api/
│   ├── Program.cs                        # App config, DI, middleware pipeline
│   ├── SwaAuthHandler.cs                 # Production auth (X-MS-CLIENT-PRINCIPAL)
│   ├── DevAuthHandler.cs                 # Dev auth (auto-authenticate)
│   ├── appsettings.json                  # Base config
│   ├── appsettings.Development.json      # Dev overrides (MySQL connection)
│   ├── roles.json                        # Stub authorization config
│   ├── Controllers/
│   │   ├── DocumentsController.cs        # Document CRUD + status update
│   │   ├── CommentsController.cs         # Comment endpoints
│   │   ├── ReportsController.cs          # Report metrics
│   │   ├── NotificationsController.cs    # Aging documents
│   │   └── MeController.cs              # /api/me/permissions
│   ├── Services/
│   │   ├── IDocumentService.cs           # Document business logic interface
│   │   ├── DocumentService.cs            # Document business logic
│   │   ├── ICommentService.cs            # Comment logic interface
│   │   ├── CommentService.cs             # Comment logic
│   │   ├── IReportService.cs             # Report calculation interface
│   │   ├── ReportService.cs              # Report calculation (avg response, aging)
│   │   ├── IAuthorizationProvider.cs     # Auth abstraction interface
│   │   └── StubAuthorizationProvider.cs  # Stub (roles.json)
│   ├── Repositories/
│   │   ├── IDocumentRepository.cs        # Data access interface
│   │   ├── DocumentRepository.cs         # EF Core implementation
│   │   ├── ICommentRepository.cs
│   │   └── CommentRepository.cs
│   ├── Data/
│   │   ├── AppDbContext.cs               # EF Core DbContext
│   │   └── Migrations/                   # EF Core migrations
│   ├── Models/
│   │   ├── Document.cs                   # Entity
│   │   ├── StatusHistory.cs              # Entity
│   │   ├── Comment.cs                    # Entity
│   │   └── AppSetting.cs                 # Entity (threshold config)
│   ├── Dtos/
│   │   ├── DocumentDto.cs                # Response DTO
│   │   ├── DocumentListDto.cs            # List item DTO
│   │   ├── CreateDocumentDto.cs          # Request DTO
│   │   ├── UpdateStatusDto.cs            # Request DTO
│   │   ├── CommentDto.cs                 # Response DTO
│   │   ├── CreateCommentDto.cs           # Request DTO
│   │   ├── ReportMetricsDto.cs           # Response DTO
│   │   ├── StatusBreakdownDto.cs         # Response DTO
│   │   ├── AgingDocumentDto.cs           # Response DTO
│   │   └── NotificationDto.cs            # Response DTO
│   └── DamcoDocTracker.Api.csproj
├── tests/
│   └── DamcoDocTracker.Api.Tests/
│       ├── Controllers/                  # Controller unit tests
│       ├── Services/                     # Service unit tests
│       ├── Integration/                  # WebApplicationFactory integration tests
│       └── DamcoDocTracker.Api.Tests.csproj
└── DamcoDocTracker.sln
```

#### Layered Architecture

```
┌─────────────────────────────────────────────┐
│  Controllers (thin — validate, delegate)    │  ← HTTP concerns only
├─────────────────────────────────────────────┤
│  Services (business logic, calculations)    │  ← Status transitions, report metrics, business day calc
├─────────────────────────────────────────────┤
│  Repositories (data access via EF Core)     │  ← Query/persist via AppDbContext
├─────────────────────────────────────────────┤
│  Data (AppDbContext, entity config)         │  ← EF Core + MySQL
└─────────────────────────────────────────────┘
```

| Layer | Depends On | Never Depends On |
|-------|-----------|-----------------|
| Controllers | Services (interfaces) | Repositories, Data |
| Services | Repositories (interfaces) | Controllers, Data (direct) |
| Repositories | Data (AppDbContext) | Controllers, Services |

#### Dependency Injection Registration (Program.cs)

```csharp
// Repositories
builder.Services.AddScoped<IDocumentRepository, DocumentRepository>();
builder.Services.AddScoped<ICommentRepository, CommentRepository>();

// Services
builder.Services.AddScoped<IDocumentService, DocumentService>();
builder.Services.AddScoped<ICommentService, CommentService>();
builder.Services.AddScoped<IReportService, ReportService>();

// Authorization (stub)
builder.Services.AddSingleton<IAuthorizationProvider, StubAuthorizationProvider>();
```

---

### 3.3 Database — ⚡ Developer

See [Section 4 — Data Model](#4--data-model) for full schema.

---

## 4 — Data Model

**Owner:** ⚡ Developer

### Entity-Relationship Diagram

```mermaid
erDiagram
    documents ||--o{ status_history : "has many"
    documents ||--o{ comments : "has many"

    documents {
        int id PK
        varchar name
        varchar document_type
        date date_received
        text notes
        varchar current_status
        datetime created_at
        varchar created_by
        datetime updated_at
    }

    status_history {
        int id PK
        int document_id FK
        varchar status
        varchar changed_by
        datetime changed_at
        text comment
    }

    comments {
        int id PK
        int document_id FK
        text body
        varchar author_name
        varchar author_email
        datetime created_at
    }

    app_settings {
        varchar setting_key PK
        varchar setting_value
        datetime updated_at
        varchar updated_by
    }
```

### MySQL Schema

```sql
-- ============================================================
-- Damco Document Tracker — MySQL Schema
-- Persistence Tier: Departmental (MySQL Flexible Server)
-- ============================================================

CREATE TABLE documents (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(255)    NOT NULL,
    document_type   VARCHAR(50)     NOT NULL,
    date_received   DATE            NOT NULL,
    notes           TEXT            NULL,
    current_status  VARCHAR(50)     NOT NULL DEFAULT 'Received',
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)    NOT NULL,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_document_type CHECK (document_type IN ('Policy', 'Requirement', 'Prototype', 'Test Plan', 'Test Case')),
    CONSTRAINT chk_current_status CHECK (current_status IN ('Received', 'Under Review', 'Feedback Sent', 'Response Received', 'Closed'))
);

CREATE INDEX idx_documents_status ON documents (current_status);
CREATE INDEX idx_documents_type ON documents (document_type);
CREATE INDEX idx_documents_updated ON documents (updated_at DESC);

CREATE TABLE status_history (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    document_id     INT             NOT NULL,
    status          VARCHAR(50)     NOT NULL,
    changed_by      VARCHAR(255)    NOT NULL,
    changed_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    comment         TEXT            NULL,

    CONSTRAINT fk_status_history_document
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,

    CONSTRAINT chk_history_status CHECK (status IN ('Received', 'Under Review', 'Feedback Sent', 'Response Received', 'Closed'))
);

CREATE INDEX idx_status_history_document ON status_history (document_id, changed_at DESC);

CREATE TABLE comments (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    document_id     INT             NOT NULL,
    body            TEXT            NOT NULL,
    author_name     VARCHAR(255)    NOT NULL,
    author_email    VARCHAR(255)    NOT NULL,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_comments_document
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

CREATE INDEX idx_comments_document ON comments (document_id, created_at DESC);

CREATE TABLE app_settings (
    setting_key     VARCHAR(100)    PRIMARY KEY,
    setting_value   VARCHAR(500)    NOT NULL,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by      VARCHAR(255)    NULL
);

-- Seed default settings
INSERT INTO app_settings (setting_key, setting_value) VALUES
    ('aging_threshold_days', '2');
```

### Table Summary

| Table | Purpose | Expected Rows |
|-------|---------|---------------|
| `documents` | Core document entries | 10–50 |
| `status_history` | Timestamped status changes per document | 50–250 |
| `comments` | Free-text comments per document | 50–200 |
| `app_settings` | Global config (aging threshold) | 1–5 |

### Status Enum (Application Level)

```
Received → Under Review → Feedback Sent → Response Received → Closed
```

Status transitions are **forward-only and sequential**. The API enforces that a document can only advance to the next status in the sequence.

---

## 5 — API Design

**Owner:** ⚡ Developer

**Base path:** `/api`
**Auth:** All endpoints require authentication (SWA built-in auth). Authorization noted per endpoint.

### Endpoints

#### Documents

| # | Method | Path | Auth | Description | Request | Response |
|---|--------|------|------|-------------|---------|----------|
| 1 | `GET` | `/api/documents` | All authenticated | List documents with optional filters and sort | Query: `?status=X&type=Y&sort=date\|status&order=asc\|desc` | `DocumentListDto[]` |
| 2 | `GET` | `/api/documents/{id}` | All authenticated | Get document detail with history and comments | — | `DocumentDto` (includes `statusHistory[]`, `comments[]`) |
| 3 | `POST` | `/api/documents` | Document Manager | Create a new document | `CreateDocumentDto` | `DocumentDto` (201 Created) |
| 4 | `PUT` | `/api/documents/{id}/status` | Document Manager | Advance document to next status | `UpdateStatusDto` | `DocumentDto` (200 OK) |

#### Comments

| # | Method | Path | Auth | Description | Request | Response |
|---|--------|------|------|-------------|---------|----------|
| 5 | `POST` | `/api/documents/{id}/comments` | All authenticated | Add a comment to a document | `CreateCommentDto` | `CommentDto` (201 Created) |

#### Reports

| # | Method | Path | Auth | Description | Request | Response |
|---|--------|------|------|-------------|---------|----------|
| 6 | `GET` | `/api/reports/metrics` | All authenticated | Get report metrics (avg response time, status breakdown, aging docs) | — | `ReportMetricsDto` |

#### Notifications

| # | Method | Path | Auth | Description | Request | Response |
|---|--------|------|------|-------------|---------|----------|
| 7 | `GET` | `/api/notifications/aging` | All authenticated | Get count + list of aging documents | — | `NotificationDto` |

#### User / Auth

| # | Method | Path | Auth | Description | Request | Response |
|---|--------|------|------|-------------|---------|----------|
| 8 | `GET` | `/api/me` | All authenticated | Get current user info + role | — | `{ displayName, email, role }` |
| 9 | `GET` | `/api/me/permissions` | All authenticated | Get user permissions for authorization context | — | `{ permissions: string[] }` |

### Request/Response Shapes

#### `CreateDocumentDto` (Request)

```json
{
  "name": "Auth Flow Spec",
  "documentType": "Requirement",
  "dateReceived": "2026-04-01",
  "notes": "Initial auth flow spec from Damco team"
}
```

**Validation:**
- `name`: required, max 255 chars, trimmed
- `documentType`: required, must be one of: Policy, Requirement, Prototype, Test Plan, Test Case
- `dateReceived`: required, valid date, not in the future
- `notes`: optional, max 2000 chars

#### `UpdateStatusDto` (Request)

```json
{
  "comment": "Sent feedback notes to Damco PM"
}
```

**Validation:**
- `comment`: optional, max 2000 chars
- Status is NOT in the body — the API automatically advances to the next status in the sequence

#### `CreateCommentDto` (Request)

```json
{
  "body": "Reviewed with the security team"
}
```

**Validation:**
- `body`: required, max 2000 chars, trimmed, non-empty

#### `DocumentListDto` (Response)

```json
{
  "id": 1,
  "name": "Auth Flow Spec",
  "documentType": "Requirement",
  "currentStatus": "Feedback Sent",
  "updatedAt": "2026-04-03T14:30:00Z"
}
```

#### `DocumentDto` (Response — Detail)

```json
{
  "id": 1,
  "name": "Auth Flow Spec",
  "documentType": "Requirement",
  "dateReceived": "2026-04-01",
  "notes": "Initial auth flow spec from Damco team",
  "currentStatus": "Feedback Sent",
  "createdAt": "2026-04-01T09:00:00Z",
  "createdBy": "j.smith@seaboardfoods.com",
  "updatedAt": "2026-04-03T14:30:00Z",
  "statusHistory": [
    { "id": 3, "status": "Feedback Sent", "changedBy": "J. Smith", "changedAt": "2026-04-03T14:30:00Z", "comment": "Sent feedback notes" },
    { "id": 2, "status": "Under Review", "changedBy": "J. Smith", "changedAt": "2026-04-02T10:00:00Z", "comment": null },
    { "id": 1, "status": "Received", "changedBy": "J. Smith", "changedAt": "2026-04-01T09:00:00Z", "comment": null }
  ],
  "comments": [
    { "id": 2, "body": "Sent feedback notes to Damco PM", "authorName": "J. Smith", "authorEmail": "j.smith@seaboardfoods.com", "createdAt": "2026-04-03T14:30:00Z" },
    { "id": 1, "body": "Reviewing with the security team", "authorName": "A. Jones", "authorEmail": "a.jones@seaboardfoods.com", "createdAt": "2026-04-02T11:00:00Z" }
  ]
}
```

#### `ReportMetricsDto` (Response)

```json
{
  "avgResponseTimeDays": 3.2,
  "totalDocuments": 12,
  "agingDocumentCount": 3,
  "statusBreakdown": [
    { "status": "Received", "count": 2 },
    { "status": "Under Review", "count": 3 },
    { "status": "Feedback Sent", "count": 4 },
    { "status": "Response Received", "count": 1 },
    { "status": "Closed", "count": 2 }
  ],
  "agingDocuments": [
    { "id": 1, "name": "Auth Flow Spec", "documentType": "Requirement", "currentStatus": "Feedback Sent", "daysAging": 3 },
    { "id": 5, "name": "API Contract", "documentType": "Requirement", "currentStatus": "Feedback Sent", "daysAging": 5 }
  ]
}
```

#### `NotificationDto` (Response)

```json
{
  "agingCount": 3,
  "thresholdDays": 2,
  "agingDocuments": [
    { "id": 1, "name": "Auth Flow Spec", "documentType": "Requirement", "daysAging": 3 }
  ]
}
```

### Error Responses

All error responses use a consistent shape:

```json
{
  "error": "Validation failed",
  "details": ["Name is required", "Document type must be one of: Policy, Requirement, Prototype, Test Plan, Test Case"]
}
```

| HTTP Status | When |
|-------------|------|
| 400 | Input validation failure |
| 401 | Missing or invalid authentication |
| 403 | Authenticated but not authorized (e.g., Team Viewer trying to create a document) |
| 404 | Document not found |
| 409 | Invalid status transition (e.g., already Closed) |
| 500 | Unhandled server error (generic message, details logged server-side) |

---

## 6 — Infrastructure

**Owner:** 🏗️ Platform Engineer

### Azure Resources

| Resource | Type | SKU/Tier | Purpose |
|----------|------|----------|---------|
| `swa-damco-doctracker` | Static Web App | Standard | React SPA hosting + built-in auth |
| `app-damco-doctracker-api` | App Service | B1 | .NET 8 REST API |
| `asp-damco-doctracker` | App Service Plan | B1 (Linux) | Hosting plan for API |
| `mysql-damco-doctracker` | MySQL Flexible Server | Burstable B1ms | Relational persistence |
| `ai-damco-doctracker` | Application Insights | — | Telemetry + logging |
| `law-damco-doctracker` | Log Analytics Workspace | — | App Insights backend |
| `kv-damco-doctracker` | Key Vault | Standard | MySQL connection string storage |

### Resource Group

`rg-damco-doctracker-{env}` (one per environment: `dev`, `prod`)

### Bicep Templates

```
infra/
├── main.bicep                  # Orchestration — deploys all modules
├── main.bicepparam             # Parameters (per environment)
├── modules/
│   ├── staticWebApp.bicep      # SWA resource + linked backend
│   ├── appService.bicep        # App Service + App Service Plan
│   ├── mysql.bicep             # MySQL Flexible Server + database + firewall rules
│   ├── keyVault.bicep          # Key Vault + secrets + access policies
│   ├── monitoring.bicep        # Application Insights + Log Analytics Workspace
│   └── diagnostics.bicep       # Diagnostic settings for all resources
```

### Key Infrastructure Decisions

| Decision | Value | Rationale |
|----------|-------|-----------|
| App Service SKU | B1 (Linux) | 2–5 users, light traffic. B1 sufficient for dev. Scale to S1 if needed. |
| MySQL SKU | Burstable B1ms | 10–50 documents, ~500 rows. Minimal compute needed. |
| SWA SKU | Standard | Required for linked backend (App Service) |
| TLS | 1.2 minimum | Default enforced on all resources |
| HTTPS only | Yes | Both SWA and App Service |
| Managed Identity | Yes | App Service → Key Vault (for MySQL connection string retrieval) |
| MySQL auth | Connection string in Key Vault | App Service reads via managed identity. Not stored in app settings directly. |

### Network Topology

```
Internet → SWA (Entra ID gate) → /api/* proxy → App Service → MySQL
```

- SWA handles all public-facing traffic. No direct access to App Service or MySQL from the internet.
- App Service has a `staticwebapp.config.json` route rule that ensures all `/api/*` traffic flows through SWA.
- MySQL allows connections only from App Service (firewall rule restricted to App Service outbound IPs).

---

## 7 — Security

**Owner:** ⚡ Developer + 🏗️ Platform Engineer

### Security Compliance Checklist

| # | Principle | Implementation |
|---|-----------|---------------|
| SC1 | Security First | Auth scaffolded in Milestone 1. All controllers require authentication from the first commit. Security is not a late-phase add-on. |
| SC2 | Observability | Serilog structured logging to Application Insights. Correlation IDs on all API requests. Health check endpoint at `/api/health`. |
| SC3 | Separation of Duties | Frontend handles presentation only. API handles business logic + auth. Database accessed only through API (never directly from frontend). Managed identity separates App Service identity from user identity. |
| SC4 | Least Privilege | Two roles: Document Manager (full CRUD + status update) and Team Viewer (read + comment). MySQL user has only SELECT, INSERT, UPDATE, DELETE on the app database — no DDL. Managed identity for Key Vault has Secret Get only. |
| SC5 | Zero Trust | SWA built-in auth validates Entra ID tokens. Backend parses `X-MS-CLIENT-PRINCIPAL` header on every request via `SwaAuthHandler`. No implicit trust. See `identity-auth/SKILL.md`. |
| SC6 | Ownership | See Component Design (Section 3) for ownership per layer. |
| SC7 | Defense in Depth | **Network:** SWA gate (no direct App Service access), MySQL firewall (App Service IPs only). **Identity:** Entra ID SSO + role-based authorization. **Application:** Input validation, parameterized queries (EF Core), CORS restricted to SWA origin. **Data:** TLS in transit, encryption at rest (Azure-managed). |
| SC8 | Secure by Design | Auth + authorization scaffolded in Milestone 1 tasks. Not deferred. |
| SC9 | Least Exposure | SWA is the only public endpoint. App Service is accessible only via SWA proxy. MySQL has no public endpoint. Swagger UI is dev-only. No wildcard routes. |
| SC10 | Identity | **IdP:** Entra ID. **Auth flow:** SWA built-in auth → `/.auth/login/aad` → cookie-based session → `X-MS-CLIENT-PRINCIPAL` forwarded to API. **Managed identity:** App Service → Key Vault. See `identity-auth/SKILL.md`. |
| SC11 | Auditability | Status changes logged in `status_history` table with user attribution. Comments attributed to author. Serilog logs all API requests with correlation ID + user identity. Application Insights retains 90 days by default. |
| SC12 | Fail Securely | API returns generic error messages (no stack traces). 401 for unauthenticated, 403 for unauthorized, 500 with opaque message for server errors. Details logged server-side only. |
| SC13 | Data Protection | TLS 1.2 in transit (all connections). Encryption at rest (Azure-managed for MySQL + App Service). No PII in logs. No sensitive data in query strings or URLs. |
| SC14 | Automation | Bicep IaC for all resources. No portal click-ops. CI/CD pipeline with build + test gates. |
| SC15 | App Security | **Input validation:** All DTOs validated with data annotations. Max lengths enforced. **Parameterized queries:** EF Core (no raw SQL). **CSRF:** SWA cookie-based auth handles CSRF via SameSite cookies. **Auth per endpoint:** Every controller action has explicit `[Authorize]` + role check. |

### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant S as SWA
    participant E as Entra ID
    participant A as .NET API

    U->>S: Navigate to app
    S->>S: Check auth cookie
    alt Not authenticated
        S->>U: 302 → /.auth/login/aad
        U->>E: Entra ID login
        E->>S: Token
        S->>U: Set auth cookie
    end
    U->>S: GET /api/documents (with cookie)
    S->>A: Forward + X-MS-CLIENT-PRINCIPAL header
    A->>A: SwaAuthHandler parses principal
    A->>A: StubAuthorizationProvider checks role
    A->>U: 200 JSON response
```

### Role-Based Access Control

| Role | Permissions | Enforcement |
|------|------------|-------------|
| **Document Manager** | Create documents, update status, add comments, view all | `roles.json` maps email/group → `document-manager` role. API checks role on write endpoints. |
| **Team Viewer** | View documents, add comments | Default authenticated user. Read + comment endpoints only. |

`roles.json` (deployed with API):

```json
{
  "roles": [
    {
      "name": "document-manager",
      "members": ["manager@seaboardfoods.com"],
      "permissions": ["read", "create", "update-status", "comment"]
    },
    {
      "name": "team-viewer",
      "groups": [],
      "permissions": ["read", "comment"]
    }
  ],
  "defaultPermissions": ["read", "comment"]
}
```

### OWASP Top 10 Considerations

| OWASP | Mitigation |
|-------|-----------|
| A01 Broken Access Control | Role-based authorization on every endpoint. `StubAuthorizationProvider` enforces permissions. |
| A02 Cryptographic Failures | TLS 1.2+ everywhere. No secrets in code/config files — Key Vault only. |
| A03 Injection | EF Core parameterized queries. No string concatenation for SQL. Input validation on all DTOs. |
| A04 Insecure Design | Security-first design per this section. Auth in Milestone 1. |
| A05 Security Misconfiguration | Bicep templates enforce HTTPS-only, TLS 1.2, diagnostic settings. Swagger UI dev-only. |
| A06 Vulnerable Components | Dependabot alerts on GitHub. NuGet/npm audit in CI pipeline. |
| A07 Auth Failures | Entra ID SSO (industry standard). Cookie-based session (SameSite). No custom auth implementation. |
| A08 Data Integrity | Server-side validation on all writes. Status transitions enforced server-side (forward-only, sequential). |
| A09 Logging Failures | Serilog + Application Insights. All auth events logged. Correlation IDs on every request. |
| A10 SSRF | No outbound HTTP calls from API. No user-supplied URLs processed. N/A. |

---

## 8 — Testing Strategy

**Owner:** 🧪 Tester

### Test Levels

| Level | Stack | Framework | What Gets Tested |
|-------|-------|-----------|-----------------|
| **Unit** | React | Vitest + React Testing Library | Components (rendering, interactions), hooks, utility functions |
| **Unit** | .NET | xUnit + NSubstitute | Services (business logic, status transitions, report calculations), validators |
| **Integration** | .NET | xUnit + WebApplicationFactory | API endpoints (full HTTP pipeline, auth, DB) |
| **E2E** | Cross-stack | Playwright | User journeys UJ-1 through UJ-6 |

### Frontend Unit Tests

| Test File | Components/Hooks Tested | Key Behaviors |
|-----------|------------------------|---------------|
| `StatusPill.test.tsx` | StatusPill | Renders correct color + text per status, accessible label |
| `NotificationBanner.test.tsx` | NotificationBanner | Renders count, View/Dismiss actions, `role="alert"` |
| `MetricCard.test.tsx` | MetricCard | Renders icon, label, value |
| `DocumentTable.test.tsx` | DocumentTable | Renders rows, handles row click, sort toggle |
| `MilestoneTimeline.test.tsx` | MilestoneTimeline | Completed vs pending icons, dates, `aria-label` |
| `HistoryFeedItem.test.tsx` | HistoryFeedItem | Renders timestamp, status, user |
| `CommentItem.test.tsx` | CommentItem | Renders author, timestamp, body |
| `CommentInput.test.tsx` | CommentInput | Post disabled when empty, calls onSubmit, clears after post |
| `FilterDropdown.test.tsx` | FilterDropdown | Renders options, triggers onChange |
| `ModalDialog.test.tsx` | ModalDialog | Focus trap, Escape closes, `aria-modal`, backdrop click |
| `AddDocumentModal.test.tsx` | AddDocumentModal | Validation (required fields), Save/Cancel, form reset |
| `AppHeader.test.tsx` | AppHeader | Renders user name, logo |
| `TabNav.test.tsx` | TabNav | Active tab state, `role="tablist"`, click navigation |
| `useDocuments.test.ts` | useDocuments | Fetch, filter, sort, error state |
| `useDocument.test.ts` | useDocument | Fetch detail, loading state |
| `useReportMetrics.test.ts` | useReportMetrics | Fetch metrics, loading/error |
| `DashboardPage.test.tsx` | DashboardPage | Integrates table + filters + notification banner |
| `DocumentDetailPage.test.tsx` | DocumentDetailPage | Timeline + history + comments + Update Status button visibility per role |
| `ReportsPage.test.tsx` | ReportsPage | Metric cards + status breakdown + aging table |

### Backend Unit Tests

| Test File | Class Tested | Key Behaviors |
|-----------|-------------|---------------|
| `DocumentServiceTests.cs` | DocumentService | Create document (sets status Received), status transition (forward-only), reject invalid transitions, reject invalid document types |
| `CommentServiceTests.cs` | CommentService | Create comment, reject empty body, attribute author |
| `ReportServiceTests.cs` | ReportService | Avg response time (business days calculation), status breakdown counts, aging documents identification |
| `StubAuthorizationProviderTests.cs` | StubAuthorizationProvider | Roles config parsing, permission check for document-manager vs team-viewer |

### Backend Integration Tests

| Test File | Endpoints Tested | Key Behaviors |
|-----------|-----------------|---------------|
| `DocumentsEndpointTests.cs` | GET/POST documents, PUT status | Full HTTP pipeline — auth, validation, DB round-trip, response shapes |
| `CommentsEndpointTests.cs` | POST comments | Auth + validation + DB persistence |
| `ReportsEndpointTests.cs` | GET reports/metrics | Correct metric calculations against test data |
| `NotificationsEndpointTests.cs` | GET notifications/aging | Returns aging docs past threshold |
| `AuthorizationTests.cs` | All endpoints | 401 without auth, 403 for unauthorized actions, role-based access |

### E2E Tests (Playwright)

| Test File | User Journey | Key Behaviors |
|-----------|-------------|---------------|
| `dashboard.spec.ts` | UJ-4 | Load dashboard, see all documents, verify columns |
| `create-document.spec.ts` | UJ-1 | Open modal, fill form, save, verify in list |
| `update-status.spec.ts` | UJ-2 | Navigate to detail, click Update Status, verify timeline |
| `add-comment.spec.ts` | UJ-3 | Navigate to detail, add comment, verify in feed |
| `notifications.spec.ts` | UJ-5 | Verify banner appears for aging documents |
| `reports.spec.ts` | UJ-6 | Navigate to Reports, verify metric cards + aging table |

### Requirement Traceability

| Spec Requirement | Tests That Cover It |
|-----------------|-------------------|
| FR-1 (Create document) | `AddDocumentModal.test.tsx`, `DocumentServiceTests.cs`, `DocumentsEndpointTests.cs`, `create-document.spec.ts` |
| FR-2 (Document types) | `AddDocumentModal.test.tsx`, `DocumentServiceTests.cs` |
| FR-3 (Status milestones) | `MilestoneTimeline.test.tsx`, `DocumentServiceTests.cs`, `update-status.spec.ts` |
| FR-4 (Status history) | `HistoryFeedItem.test.tsx`, `DocumentServiceTests.cs`, `DocumentsEndpointTests.cs` |
| FR-5 (Comments) | `CommentInput.test.tsx`, `CommentItem.test.tsx`, `CommentServiceTests.cs`, `CommentsEndpointTests.cs`, `add-comment.spec.ts` |
| FR-6 (Dashboard list) | `DocumentTable.test.tsx`, `DashboardPage.test.tsx`, `DocumentsEndpointTests.cs`, `dashboard.spec.ts` |
| FR-7 (Filter by status/type) | `FilterDropdown.test.tsx`, `useDocuments.test.ts`, `DocumentsEndpointTests.cs` |
| FR-8 (Sort) | `DocumentTable.test.tsx`, `useDocuments.test.ts`, `DocumentsEndpointTests.cs` |
| FR-9 (Notifications) | `NotificationBanner.test.tsx`, `useNotifications.test.ts`, `NotificationsEndpointTests.cs`, `notifications.spec.ts` |
| FR-10 (No file upload) | No upload endpoint exists — verified by API surface review |
| FR-11 (Reports) | `MetricCard.test.tsx`, `ReportsPage.test.tsx`, `ReportServiceTests.cs`, `ReportsEndpointTests.cs`, `reports.spec.ts` |
| NFR-1 (Entra ID auth) | `AuthorizationTests.cs`, all E2E tests (run through SWA auth) |
| NFR-6 (WCAG 2.1 AA) | Component tests verify `aria-*` attributes, `role` attributes, keyboard interactions |

---

## 9 — Deployment

**Owner:** 🏗️ Platform Engineer + 🚀 Release Manager

### CI/CD Pipeline (Azure DevOps)

```mermaid
graph LR
    subgraph CI["CI — Build & Test"]
        A[Push to main/PR] --> B[Build Frontend<br/>npm ci && npm run build]
        B --> C[Lint + Type Check<br/>npm run lint && tsc --noEmit]
        C --> D[Frontend Unit Tests<br/>npm run test]
        D --> E[Build Backend<br/>dotnet build]
        E --> F[Backend Unit Tests<br/>dotnet test --filter Category=Unit]
        F --> G[Backend Integration Tests<br/>dotnet test --filter Category=Integration]
    end

    subgraph CD["CD — Deploy"]
        G --> H[Deploy Bicep<br/>az deployment group create]
        H --> I[Deploy API<br/>az webapp deploy]
        I --> J[Deploy SWA<br/>swa deploy]
        J --> K[E2E Tests<br/>npx playwright test]
    end
```

### Environments

| Environment | Trigger | MySQL | SWA | App Service |
|------------|---------|-------|-----|-------------|
| **Dev** | Push to `main` | `mysql-damco-doctracker-dev` | `swa-damco-doctracker-dev` | `app-damco-doctracker-api-dev` |
| **Prod** | Manual approval after dev passes | `mysql-damco-doctracker-prod` | `swa-damco-doctracker-prod` | `app-damco-doctracker-api-prod` |

### Deployment Steps

1. **PR to `main`** → CI runs (build + test). PR blocked until all tests pass.
2. **Merge to `main`** → CD deploys to Dev environment automatically.
3. **Dev verification** → E2E tests run against deployed Dev environment.
4. **Manual approval** → Release Manager approves promotion to Prod.
5. **Prod deploy** → Same artifacts deployed to Prod resources.

### Database Migrations

- EF Core migrations committed to source control.
- `dotnet ef database update` runs as part of API deployment.
- Migrations are forward-only. No `Down()` migrations in production.

---

## 10 — Risks & Mitigations

**Owner:** ⚡ Developer + 🏗️ Platform Engineer

| # | Risk | Impact | Probability | Mitigation |
|---|------|--------|-------------|-----------|
| R1 | MySQL Flexible Server cold-start latency on Burstable tier | First request after idle period may be slow | Medium | App Service health check ping keeps API warm. Consider B2ms if startup > 5s. |
| R2 | Business day calculation complexity (weekends, holidays) | Incorrect aging thresholds | Medium | Use `date-fns` `differenceInBusinessDays()`. Unit test with known date ranges including holidays. Note: holiday calendar is not in scope — business days = weekdays only. |
| R3 | SWA built-in auth cookie expiration during long sessions | User gets unexpected 401 during work | Low | Frontend global error handler redirects 401 to `/.auth/login/aad`. Transparent re-auth. |
| R4 | EF Core MySQL provider version mismatch | Migration or query failures | Low | Pin Pomelo version to 8.0.x matching .NET 8. Test migrations in CI. |
| R5 | Low data volume means reports may be statistically meaningless | Users distrust report numbers | Low | Display "Based on N documents" disclaimer on report metrics. |
| R6 | Single Document Manager is a single point of failure | If Document Manager is unavailable, no status updates happen | Medium | `roles.json` supports multiple members per role. Document the process to add a second Document Manager. |

---

## 11 — Decision Log

**Owner:** ⚡ Developer

| # | Decision | Options Considered | Chosen | Rationale |
|---|----------|-------------------|--------|-----------|
| ADR-1 | State management approach | Redux, Zustand, React Context + hooks | **React Context + hooks** | App has 4 pages with simple data needs. No cross-page shared mutable state beyond auth/permissions. Adding a state management library would violate YAGNI. |
| ADR-2 | API framework | .NET Minimal API, .NET Controllers | **Minimal API** | 9 endpoints, simple request/response patterns. Minimal API reduces boilerplate. Controllers add unnecessary ceremony for this scale. |
| ADR-3 | ORM approach | EF Core, Dapper, raw ADO.NET | **EF Core (Pomelo)** | Supports migrations, strongly-typed queries, MySQL via Pomelo provider. Volume too low for Dapper's micro-optimization benefits. |
| ADR-4 | CSS approach | CSS Modules, Tailwind, styled-components, MUI sx | **MUI theme + sx prop** | Design system mandates MUI components. Using `sx` prop + theme tokens keeps styling co-located with components and consistent with design system tokens. |
| ADR-5 | Document Detail navigation | Slide-in panel, Separate page | **Separate page** | DQ-1 resolution from prototype. Separate page provides more space for history + comments side-by-side on desktop. |
| ADR-6 | Data refresh strategy | Polling, WebSockets, On-navigation | **On-navigation** | DQ-2 resolution from prototype. 2–5 users, low update frequency. On-navigation refresh is sufficient and simpler. |
| ADR-7 | Aging threshold configuration | UI settings panel, Admin-only config, Database config | **Database config (`app_settings` table)** | DQ-3 resolution — admin-only. Threshold stored in `app_settings`, editable via direct DB update. No settings UI in scope. |
| ADR-8 | Frontend HTTP client | fetch API, axios | **axios** | Consistent error handling, interceptors for global 401 redirect, request/response typing. Minimal additional bundle size. |
| ADR-9 | Date library | Moment.js, Luxon, date-fns, Day.js | **date-fns** | Tree-shakeable, immutable, lightweight. Business day calculation via `differenceInBusinessDays()`. No need for timezone handling (all dates UTC). |
| ADR-10 | MySQL connection security | Connection string in App Settings, Key Vault | **Key Vault** | Follows Security First principle. App Service reads via managed identity. No secrets in app settings or source code. |

---

## Design Compliance Checklist

| # | Principle | Status |
|---|-----------|--------|
| DC1 | Policy over Preference | ✅ All decisions reference applicable skills and standards |
| DC2 | Build for Change | ✅ API endpoints versioned at path level (`/api/`). Config-driven threshold. Pluggable authorization. |
| DC3 | DRY | ✅ 12 reusable components. Service interfaces shared across controllers. Single `apiClient` instance. |
| DC4 | KISS | ✅ React Context over Redux. Minimal API over Controllers. Linear status progression (no state machine library). |
| DC5 | YAGNI | ✅ All components trace to SPEC.md. No admin panel, no email, no file upload, no WebSockets. |
| DC6 | Separation of Concerns | ✅ Frontend = presentation. API = business logic. Repository = data access. Clearly layered. |
| DC7 | Encapsulation | ✅ Controllers depend on service interfaces. Services depend on repository interfaces. No direct DB access from controllers. |
| DC8 | Loose Coupling | ✅ DI for all services/repos. Frontend communicates only via HTTP API. No shared database access. |
| DC9 | Single Source of Truth | ✅ API is authority for business rules. `roles.json` is authority for permissions. `app_settings` table for threshold. |

---

## Milestone Plan

| Milestone | Scope | Agent Focus |
|-----------|-------|------------|
| **M1 — Foundation** | Project scaffolding, auth wiring, DB schema + migrations, health check | ⚡ Developer, 🏗️ Platform Engineer |
| **M2 — Core CRUD** | Document list (S1), create (S3), detail (S2) — full stack | ⚡ Developer, 🎨 Designer |
| **M3 — Status & Comments** | Status update flow, comment thread, status history | ⚡ Developer |
| **M4 — Notifications & Reports** | Aging notification banner (S1), reports dashboard (S4) | ⚡ Developer |
| **M5 — Polish & Deploy** | Responsive layout, accessibility audit, Bicep deploy, E2E tests | 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-07 | ⚡ Developer | Initial plan |
