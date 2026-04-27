# Approval Hub — Technical Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Date:** 2026-04-09
> **Contributors:** ⚡ Developer (architecture, tech stack, components, data model, security, deployment), 🎨 Designer (design system, layouts, accessibility), 🏗️ Platform Engineer (infrastructure, networking, Bicep), 🧪 Tester (testing strategy)

---

## 1. Architecture Overview

> ⚡ Developer

### 1.1 System Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                        Internal Network Only                             │
│                                                                          │
│  ┌────────────────────────┐         ┌──────────────────────────────────┐ │
│  │  Azure Static Web App  │         │  Azure App Service (.NET 8)     │ │
│  │  ───────────────────── │  HTTPS  │  ────────────────────────────── │ │
│  │  React + TypeScript    │────────▶│  REST API                       │ │
│  │  Vite build output     │  /api/* │                                 │ │
│  │                        │◀────────│  Controllers                    │ │
│  │  Screens S1–S9         │  JSON   │    ↓                            │ │
│  │  Components C1–C24     │         │  Services                       │ │
│  │                        │         │    ↓                            │ │
│  │  staticwebapp.config   │         │  Repositories                   │ │
│  │  .json proxies /api/*  │         │    ↓                            │ │
│  │  to App Service        │         │  ┌────────────┐ ┌────────────┐ │ │
│  │                        │         │  │  MySQL 8.0 │ │ File Store │ │ │
│  │                        │         │  │  (App Svc) │ │ (local fs) │ │ │
│  └────────────────────────┘         │  └────────────┘ └────────────┘ │ │
│                                     └──────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Layered Architecture

Clean layered architecture — no DDD (per PLATFORM.md). Each layer depends only on the layer directly below it.

```
┌─────────────────────────────────────────────────┐
│  Controllers          (HTTP boundary)           │
│  Thin routers — validate input, call services,  │
│  return DTOs. No business logic.                │
├─────────────────────────────────────────────────┤
│  Services             (Business logic)          │
│  Orchestrate operations, enforce rules          │
│  (workflow progression, immutability,           │
│  notification generation, audit logging).       │
├─────────────────────────────────────────────────┤
│  Repositories         (Data access)             │
│  EF Core DbContext + LINQ queries.              │
│  Single DbContext with DbSet per entity.        │
├─────────────────────────────────────────────────┤
│  MySQL 8.0            (Persistence)             │
│  Managed via EF Core migrations.                │
└─────────────────────────────────────────────────┘
```

### 1.3 Data Flow — Key Operations

#### Submit Request (F1, F4–F6)

```
React (S3 Wizard)
  → POST /api/requests  { title, description, docTypeId, fieldValues[], steps[{ order, approverIds[] }], attachments[] }
    → RequestsController.Create()
      → RequestService.CreateAsync()
        → Validate doc type exists and is active
        → Validate approver IDs exist
        → Validate no self-approval on step 1 (F15)
        → Save Request + RequestFieldValues + ApprovalSteps + ApproverAssignments
        → Activate step 1 (set activated_at)
        → FileService.SaveAttachmentsAsync() — persist files to disk
        → AuditService.LogAsync("request_created", ...)
        → NotificationService.NotifyAsync(step1ApproverIds, "assignment")
      ← Return RequestDto with status "Pending"
    ← 201 Created + Location header
```

#### Approve / Reject (F14, F16, F22–F23)

```
React (S5 Modal)
  → POST /api/requests/{id}/steps/{stepId}/decisions  { decision: "approved"|"rejected", reasoning }
    → RequestsController.SubmitDecision()
      → ApprovalService.SubmitDecisionAsync()
        → Validate current user is assigned to this step
        → Validate step is active (status = "pending")
        → Validate reasoning is non-empty (F14)
        → Save ApproverAssignment decision + reasoning + decided_at
        → AuditService.LogAsync("decision_made", ...)
        → IF rejected:
            → Set request status = "Rejected"
            → NotificationService.NotifyAsync(submitterId, "rejected")
        → IF approved AND all approvers on step approved (F13):
            → Complete current step
            → IF next step exists:
                → Activate next step, notify next step approvers
            → ELSE:
                → Set request status = "Approved"
                → NotificationService.NotifyAsync(submitterId, "approved")
      ← Return updated RequestDto
    ← 200 OK
```

#### Post Comment (F26–F30)

```
React (S4 Comments tab)
  → POST /api/requests/{id}/comments  { content, attachment? }
    → RequestsController.AddComment()
      → RequestService.AddCommentAsync()
        → Validate user is participant (submitter or approver)
        → Save Comment (IMMUTABLE — no update/delete)
        → IF attachment: FileService.SaveAttachmentAsync()
        → AuditService.LogAsync("comment_posted", ...)
        → NotificationService.NotifyAsync(otherParticipantIds, "comment")
      ← Return CommentDto
    ← 201 Created
```

### 1.4 Identity Abstraction Layer

PLATFORM.md specifies no authentication for MVP (Exception E1). Users self-identify via display name (F7). The architecture must support future Entra ID integration without major refactoring.

**Strategy:** Implement an `ICurrentUserProvider` interface that all services consume. MVP implementation returns the user based on a request header or session value. Future implementation reads from SWA `X-MS-CLIENT-PRINCIPAL` header.

```
Interface: ICurrentUserProvider
  - GetCurrentUserAsync() → UserDto { id, displayName }

MVP Implementation: HeaderUserProvider
  - Reads X-User-Id header (set by frontend)
  - Looks up user in Users table
  - Returns UserDto

Future Implementation: SwaUserProvider
  - Reads X-MS-CLIENT-PRINCIPAL header (set by SWA)
  - Decodes claims, maps to Users table
  - Returns UserDto
```

Frontend counterpart: a `UserContext` React context that provides the current user to all components. MVP populates from a login/select screen (S1). Future populates from `/.auth/me`.

---

## 2. Tech Stack

> ⚡ Developer

### 2.1 Frontend

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Framework | React | 18.x | Default frontend per PLATFORM.md. Functional components + hooks. |
| Language | TypeScript | 5.x | Mandatory per platform constraints. Strict mode. Zero `any` types. |
| Build | Vite | 5.x | Fast dev server with HMR, optimized production builds. |
| Routing | React Router | 6.x | Client-side routing for 9 screens (S1–S9). |
| HTTP Client | Axios | 1.x | Request/response interceptors, typed responses, cleaner API than fetch. |
| Icons | Material Icons | latest | Design system standard (PROTOTYPE.md). Via `@mui/icons-material` or Google Fonts CDN. |
| Font | Lato | — | Design system primary font. Loaded via Google Fonts CDN. |
| Testing | Vitest + React Testing Library | latest | Unit and component tests. Fast, Vite-native. |
| Hosting | Azure Static Web Apps | — | Internal-only static hosting with API proxy to App Service. |

### 2.2 Backend

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Runtime | .NET | 8.0 (LTS) | Default backend per PLATFORM.md. Long-term support. |
| API Style | ASP.NET Core Controllers | — | Clean layered architecture with explicit routing. Controllers as thin routers. |
| ORM | Entity Framework Core | 8.x | Parameterized queries by default (SC15). Code-first migrations. |
| MySQL Provider | Pomelo.EntityFrameworkCore.MySql | 8.x | Community standard EF Core provider for MySQL. |
| API Docs | Swashbuckle.AspNetCore | 6.9.x | Mandatory per dotnet-standards. OpenAPI/Swagger. |
| Logging | Serilog | 4.x | Structured logging. Sinks: Console + File. Mandatory per dotnet-standards. |
| Serialization | System.Text.Json | built-in | Default .NET JSON serializer. camelCase for API responses. |
| Testing | xUnit + NSubstitute | latest | Unit tests for services. Integration tests for controllers. |
| Hosting | Azure App Service | — | Internal-only. Linux plan. |

### 2.3 Persistence

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Database | MySQL | 8.0 | Departmental tier per PLATFORM.md. Built into App Service. |
| Migrations | EF Core Migrations | — | Schema versioning. `dotnet ef migrations add` / `dotnet ef database update`. |
| File Storage | App Service local filesystem | — | Attachments stored under `/app/uploads/`. Upgrade path: Azure Blob Storage. |

### 2.4 Source Organization

```
source/approval-hub/
├── client/                          # React frontend (SWA)
│   ├── public/
│   │   └── staticwebapp.config.json
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── routes.tsx
│   │   ├── theme.ts                 # Seaboard Foods design tokens
│   │   ├── auth/
│   │   │   ├── UserContext.tsx       # Current user context provider
│   │   │   └── useCurrentUser.ts    # Hook for consuming user context
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── GradientHeader.tsx       # C1
│   │   │   │   ├── SidebarNav.tsx           # C2
│   │   │   │   └── TabBar.tsx               # C20
│   │   │   ├── shared/
│   │   │   │   ├── StatusChip.tsx           # C3
│   │   │   │   ├── FilterChipBar.tsx        # C16
│   │   │   │   ├── ToastNotification.tsx    # C17
│   │   │   │   ├── EmptyState.tsx           # C18
│   │   │   │   └── UserSelect.tsx           # C19
│   │   │   ├── requests/
│   │   │   │   ├── RequestCard.tsx          # C4
│   │   │   │   ├── StepProgressTracker.tsx  # C5
│   │   │   │   ├── ApprovalStepTree.tsx     # C6
│   │   │   │   └── DecisionModal.tsx        # C10
│   │   │   ├── comments/
│   │   │   │   ├── CommentThread.tsx        # C7
│   │   │   │   └── CommentInput.tsx         # C8
│   │   │   ├── audit/
│   │   │   │   └── AuditTimeline.tsx        # C9
│   │   │   ├── notifications/
│   │   │   │   └── NotificationPanel.tsx    # C11
│   │   │   ├── files/
│   │   │   │   ├── FileUploadZone.tsx       # C12
│   │   │   │   └── FileAttachmentRow.tsx    # C13
│   │   │   ├── admin/
│   │   │   │   ├── DocTypeTable.tsx         # C14
│   │   │   │   └── DocTypeFormModal.tsx     # C15
│   │   │   └── tracking/
│   │   │       ├── TrackingMatrix.tsx       # C21
│   │   │       ├── StatusDots.tsx           # C22
│   │   │       ├── CellExpansionPanel.tsx   # C23
│   │   │       └── ProgressCounter.tsx      # C24
│   │   ├── hooks/
│   │   │   ├── useRequests.ts
│   │   │   ├── useNotifications.ts
│   │   │   ├── useDocumentTypes.ts
│   │   │   ├── useTracking.ts
│   │   │   └── useElapsedTime.ts
│   │   ├── services/
│   │   │   ├── apiClient.ts
│   │   │   ├── requestService.ts
│   │   │   ├── notificationService.ts
│   │   │   ├── documentTypeService.ts
│   │   │   ├── trackingService.ts
│   │   │   └── userService.ts
│   │   └── types/
│   │       ├── request.ts
│   │       ├── approval.ts
│   │       ├── comment.ts
│   │       ├── notification.ts
│   │       ├── documentType.ts
│   │       ├── tracking.ts
│   │       ├── audit.ts
│   │       └── user.ts
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
│
└── api/                             # .NET backend (App Service)
    ├── ApprovalHub.Api/
    │   ├── Program.cs
    │   ├── appsettings.json
    │   ├── appsettings.Development.json
    │   ├── Controllers/
    │   │   ├── RequestsController.cs
    │   │   ├── DocumentTypesController.cs
    │   │   ├── NotificationsController.cs
    │   │   ├── TrackingController.cs
    │   │   └── UsersController.cs
    │   ├── Services/
    │   │   ├── IRequestService.cs
    │   │   ├── RequestService.cs
    │   │   ├── IApprovalService.cs
    │   │   ├── ApprovalService.cs
    │   │   ├── INotificationService.cs
    │   │   ├── NotificationService.cs
    │   │   ├── ITrackingService.cs
    │   │   ├── TrackingService.cs
    │   │   ├── IAuditService.cs
    │   │   ├── AuditService.cs
    │   │   ├── IFileService.cs
    │   │   └── FileService.cs
    │   ├── Repositories/
    │   │   └── AppDbContext.cs
    │   ├── Models/
    │   │   ├── User.cs
    │   │   ├── Request.cs
    │   │   ├── ApprovalStep.cs
    │   │   ├── ApproverAssignment.cs
    │   │   ├── Comment.cs
    │   │   ├── Attachment.cs
    │   │   ├── AuditEvent.cs
    │   │   ├── Notification.cs
    │   │   ├── DocumentType.cs
    │   │   ├── DocumentTypeField.cs
    │   │   ├── RequestFieldValue.cs
    │   │   ├── TrackingRow.cs
    │   │   ├── TrackingCell.cs
    │   │   └── TrackingNote.cs
    │   ├── Dtos/
    │   │   ├── RequestDto.cs
    │   │   ├── CreateRequestDto.cs
    │   │   ├── DecisionDto.cs
    │   │   ├── CommentDto.cs
    │   │   ├── NotificationDto.cs
    │   │   ├── DocumentTypeDto.cs
    │   │   ├── TrackingCellDto.cs
    │   │   └── UserDto.cs
    │   ├── Auth/
    │   │   ├── ICurrentUserProvider.cs
    │   │   └── HeaderUserProvider.cs
    │   └── Middleware/
    │       └── ExceptionHandlingMiddleware.cs
    ├── ApprovalHub.Api.csproj
    └── ApprovalHub.sln
```

---

## 3. Component Design

> ⚡ Developer

### 3.1 Frontend Components

#### 3.1.1 Layout Components

| Component | PROTO | Purpose | Props | Key Decisions |
|-----------|-------|---------|-------|---------------|
| **GradientHeader** | C1 | App header with gradient background (#02519B→lighter), logo, user display, notification bell with badge | `userName`, `unreadCount`, `onNotificationClick` | Fixed position. Gradient uses design system primary blue. Bell triggers S6 slide-out. |
| **SidebarNav** | C2 | Left navigation: Dashboard, Delivery Tracking, Admin (conditional). Collapsible. | `activeRoute`, `isAdmin` | Material Icons for nav items. Admin section visible to all users in MVP (no role gating). |
| **TabBar** | C20 | Horizontal tab strip for S4 detail view (Overview, Comments, History) | `tabs[]`, `activeTab`, `onChange` | Accessible — tabs use `role="tablist"`, panels use `role="tabpanel"`. Keyboard arrow navigation. |

#### 3.1.2 Request Components

| Component | PROTO | Purpose | Props | Key Decisions |
|-----------|-------|---------|-------|---------------|
| **RequestCard** | C4 | Card on dashboard showing request title, doc type, status chip, elapsed time, assignee count | `request: RequestSummary` | Elapsed time computed client-side from `createdAt` via `useElapsedTime` hook. Click navigates to S4. |
| **StepProgressTracker** | C5 | Horizontal stepper showing approval steps and their status | `steps: ApprovalStepDto[]`, `currentStep` | Green check for approved, orange clock for active, gray circle for pending. Accessible step labels. |
| **ApprovalStepTree** | C6 | Tree view of approval steps with assigned approvers and their decisions | `steps: ApprovalStepDto[]` | Shows approver name, decision, reasoning (if decided), elapsed time per assignment. |
| **DecisionModal** | C10 | Spring-animated modal for approve/reject with mandatory reasoning textarea | `requestId`, `stepId`, `action: 'approve'|'reject'`, `onConfirm`, `onCancel` | Confirm button disabled until `reasoning.trim().length > 0` (F14). Backdrop blur. Focus trap for accessibility. |

#### 3.1.3 Comment Components

| Component | PROTO | Purpose | Props | Key Decisions |
|-----------|-------|---------|-------|---------------|
| **CommentThread** | C7 | Chronological list of comments with author, timestamp, content, attachments | `comments: CommentDto[]` | Immutable display — no edit/delete buttons (F30). Newest at bottom. Auto-scroll to latest. |
| **CommentInput** | C8 | Text input with optional file attachment and post button | `onSubmit: (content, file?) => void` | File attachment optional (F28). Button disabled when empty. |

#### 3.1.4 Audit Component

| Component | PROTO | Purpose | Props | Key Decisions |
|-----------|-------|---------|-------|---------------|
| **AuditTimeline** | C9 | Vertical timeline of audit events with icons, actors, timestamps, elapsed deltas | `events: AuditEventDto[]`, `filter?: EventType` | Filter by event type (F43). Material Icons per event type. Elapsed delta between consecutive events. |

#### 3.1.5 Notification Component

| Component | PROTO | Purpose | Props | Key Decisions |
|-----------|-------|---------|-------|---------------|
| **NotificationPanel** | C11 | Slide-out panel from right. Shows notification list. Mark read/mark all read. | `notifications: NotificationDto[]`, `onMarkRead`, `onMarkAllRead`, `onClose` | Click notification → navigate to S4 and mark as read (F33–F34). Slide animation. Polling at 30s interval for new notifications. |

#### 3.1.6 File Components

| Component | PROTO | Purpose | Props | Key Decisions |
|-----------|-------|---------|-------|---------------|
| **FileUploadZone** | C12 | Drag-and-drop + click-to-browse file upload area | `acceptedTypes`, `maxSizeMB`, `onFilesSelected` | Validates MIME type whitelist (PDF/PNG/JPG/DOCX/XLSX/PPTX) and 25MB limit client-side before upload. |
| **FileAttachmentRow** | C13 | Row showing filename, size, uploader, download link | `attachment: AttachmentDto` | Download via `GET /api/attachments/{id}/download`. Display file size in human-readable format. |

#### 3.1.7 Admin Components

| Component | PROTO | Purpose | Props | Key Decisions |
|-----------|-------|---------|-------|---------------|
| **DocTypeTable** | C14 | Table of document types with name, status, field count, actions | `docTypes: DocumentTypeDto[]`, `onEdit`, `onToggleActive` | Deactivated types show muted styling. No delete — only deactivate (F11). |
| **DocTypeFormModal** | C15 | Modal to create/edit a document type and its structured form fields | `docType?: DocumentTypeDto`, `onSave`, `onCancel` | Dynamic field list: add/remove/reorder fields. Field types: text, date, dropdown. Required toggle. |

#### 3.1.8 Tracking Components

| Component | PROTO | Purpose | Props | Key Decisions |
|-----------|-------|---------|-------|---------------|
| **TrackingMatrix** | C21 | Grid view: rows = HPE items, columns = BRD/Figma/Testing. Column headers show aggregate progress. | `rows: TrackingRowDto[]`, `cells: TrackingCellDto[]` | Click cell to expand (C23). Add/remove row buttons. |
| **StatusDots** | C22 | Three-dot indicator per cell: Reviewed (green), Ready (orange), Approved (blue) | `reviewed`, `ready`, `approved` | Progressive visual — filled dot for completed flags, hollow for pending. |
| **CellExpansionPanel** | C23 | Expanded cell detail: checkboxes for progressive flags + notes thread | `cell: TrackingCellDto`, `notes: TrackingNoteDto[]`, `onUpdate`, `onAddNote` | Progressive enable: Ready disabled until Reviewed checked, Approved disabled until Ready checked (F47). Notes are immutable. |
| **ProgressCounter** | C24 | "6/8 Reviewed" style counter per column header | `current`, `total`, `label` | Updates reactively when cells change. |

#### 3.1.9 Shared Components

| Component | PROTO | Purpose | Props | Key Decisions |
|-----------|-------|---------|-------|---------------|
| **StatusChip** | C3 | Color-coded status badge: Pending (orange), Approved (green), Rejected (red) | `status: RequestStatus` | Color + icon (never color alone per NF6, A2). |
| **FilterChipBar** | C16 | Horizontal chip row for filtering by status | `filters[]`, `activeFilters[]`, `onChange` | Multi-select. Clear all button. |
| **ToastNotification** | C17 | Transient toast for success/error messages | `message`, `type: 'success'|'error'|'info'`, `duration` | Auto-dismiss after 4 seconds. Role="alert" for screen readers. |
| **EmptyState** | C18 | Illustrated empty state with message and CTA | `message`, `actionLabel?`, `onAction?` | Used in dashboard, comments, notifications when lists are empty. |
| **UserSelect** | C19 | Searchable user dropdown for assigning approvers | `users: UserDto[]`, `selectedIds`, `onChange` | Multi-select with chips. Used in S3 wizard step 4. |

### 3.2 Frontend Routes

| Path | Screen | Component Tree |
|------|--------|---------------|
| `/` | S1 – Login/User Select | `UserSelectPage` |
| `/dashboard` | S2 – Dashboard | `GradientHeader` + `SidebarNav` + `FilterChipBar` + `RequestCard[]` |
| `/requests/new` | S3 – New Request Wizard | 5-step wizard with `StepProgressTracker` |
| `/requests/:id` | S4 – Request Detail | `TabBar` + Overview/Comments(`CommentThread`+`CommentInput`)/History(`AuditTimeline`) |
| `/admin/document-types` | S7 – Admin Doc Types | `DocTypeTable` + `DocTypeFormModal` (modal overlay) |
| `/tracking` | S9 – Delivery Tracking | `TrackingMatrix` + `CellExpansionPanel` |

S5 (Approve/Reject Modal), S6 (Notification Panel), S8 (Doc Type Form) are modal/overlay components, not separate routes.

### 3.3 Backend Controllers

| Controller | Route Prefix | Endpoints | Key Responsibilities |
|------------|-------------|-----------|---------------------|
| **RequestsController** | `/api/requests` | `GET /` — List (filterable by status, user role), `GET /{id}` — Detail, `POST /` — Create, `POST /{id}/steps/{stepId}/decisions` — Submit decision, `POST /{id}/comments` — Add comment, `GET /{id}/comments` — List comments, `GET /{id}/history` — Audit trail | CRUD + workflow actions. Delegates to `RequestService` and `ApprovalService`. |
| **DocumentTypesController** | `/api/document-types` | `GET /` — List (active only or all), `GET /{id}` — Detail with fields, `POST /` — Create, `PUT /{id}` — Update, `PATCH /{id}/status` — Activate/deactivate | Admin configuration. Delegates to a dedicated document type service method set within `RequestService` or standalone. |
| **NotificationsController** | `/api/notifications` | `GET /` — List for current user, `GET /unread-count` — Badge count, `PATCH /{id}/read` — Mark read, `POST /mark-all-read` — Mark all read | User-scoped. All queries filtered by `ICurrentUserProvider.GetCurrentUserAsync()`. |
| **TrackingController** | `/api/tracking` | `GET /rows` — All active rows, `POST /rows` — Add row, `PATCH /rows/{id}` — Update/deactivate row, `GET /cells` — All cells with status, `PATCH /cells/{id}` — Update flags, `POST /cells/{id}/notes` — Add note, `GET /cells/{id}/notes` — List notes | Delivery tracking matrix operations. Progressive flag validation in service layer. |
| **UsersController** | `/api/users` | `GET /` — List all users, `GET /{id}` — Detail, `POST /` — Register (MVP self-registration), `GET /me` — Current user | User management. MVP: simple name registration. Future: Entra ID profile lookup. |
| **AttachmentsController** | `/api/attachments` | `GET /{id}/download` — Download file | File download only. Uploads handled via `RequestsController` (multipart form). |

### 3.4 Backend Services

| Service | Interface | Purpose | Key Logic |
|---------|-----------|---------|-----------|
| **RequestService** | `IRequestService` | Request CRUD and field value management | Create request with field values, validate doc type exists and is active, validate step assignments, coordinate with `ApprovalService` for step activation. |
| **ApprovalService** | `IApprovalService` | Approval workflow engine | Submit decision, enforce mandatory reasoning, check all-approvers-approved logic (F13), advance steps or complete/reject request (F16, F22–F23), no self-approval validation (F15). |
| **NotificationService** | `INotificationService` | Notification generation and retrieval | Create notifications on workflow events (assignment, decision, comment). User-scoped queries. Mark read/mark all read. |
| **TrackingService** | `ITrackingService` | Delivery tracking matrix operations | CRUD rows, update cell flags with progressive validation (F47), add immutable notes (F57). |
| **AuditService** | `IAuditService` | Immutable audit trail | Log all events: request_created, step_activated, decision_made, comment_posted, attachment_added, status_changed, tracking_updated. Never update or delete. JSON detail column for flexible event data. |
| **FileService** | `IFileService` | File storage abstraction | Save file to disk, validate MIME type whitelist + size limit, generate unique file paths, serve file for download. Abstracts storage backend for future Blob Storage migration. |

### 3.5 Backend Data Access

Single `AppDbContext` with `DbSet<T>` for each entity. EF Core conventions:

- Fluent API configuration in `OnModelCreating` for indexes, constraints, and enum mappings
- No stored procedures — all queries via LINQ
- Parameterized by default (EF Core guarantee)
- Migrations managed via CLI: `dotnet ef migrations add <Name>` / `dotnet ef database update`

---

## 4. Data Model (MySQL Schema)

> ⚡ Developer

### 4.1 Entity-Relationship Diagram

```
┌──────────┐     ┌──────────────┐     ┌───────────────────┐
│  Users   │────▶│   Requests   │────▶│  ApprovalSteps    │
│          │     │              │     │                   │
│  id (PK) │     │  id (PK)     │     │  id (PK)          │
│  display_│     │  submitter_id│     │  request_id (FK)   │
│  name    │     │  doc_type_id │     │  step_order        │
│  created_│     │  status enum │     │  status enum       │
│  at      │     │              │     │                   │
└──────────┘     └──────┬───────┘     └────────┬──────────┘
      │                 │                      │
      │                 │              ┌───────▼──────────┐
      │                 │              │ ApproverAssign-  │
      │                 │              │ ments            │
      │                 │              │  id (PK)         │
      │                 │              │  step_id (FK)    │
      │                 │              │  user_id (FK)    │
      │                 │              │  decision enum   │
      │                 │              │  reasoning       │
      │                 │              └──────────────────┘
      │                 │
      │          ┌──────▼───────┐     ┌───────────────────┐
      │          │  Comments    │     │  AuditEvents      │
      │          │  (IMMUTABLE) │     │  (IMMUTABLE)      │
      │          │  id (PK)     │     │  id (PK)          │
      │          │  request_id  │     │  request_id (FK?) │
      │          │  user_id     │     │  user_id (FK)     │
      │          │  content     │     │  event_type enum  │
      │          │  created_at  │     │  detail (JSON)    │
      │          └──────────────┘     └───────────────────┘
      │
      │     ┌──────────────────┐     ┌───────────────────┐
      │     │  DocumentTypes   │────▶│ DocumentTypeFields │
      │     │  id (PK)         │     │  id (PK)          │
      │     │  name            │     │  doc_type_id (FK)  │
      │     │  is_active       │     │  field_name        │
      │     └──────────────────┘     │  field_type enum   │
      │                              └───────────────────┘
      │
      │     ┌──────────────────┐     ┌───────────────────┐
      └────▶│ Notifications    │     │  Attachments      │
            │  id (PK)         │     │  id (PK)          │
            │  user_id (FK)    │     │  request_id (FK)   │
            │  request_id (FK) │     │  comment_id (FK?)  │
            │  type enum       │     │  user_id (FK)      │
            │  is_read         │     │  filename          │
            └──────────────────┘     │  file_path         │
                                     └───────────────────┘

┌──────────────┐     ┌──────────────┐     ┌──────────────────┐
│ TrackingRows │────▶│ TrackingCells│────▶│  TrackingNotes   │
│  id (PK)     │     │  id (PK)     │     │  (IMMUTABLE)     │
│  name        │     │  row_id (FK) │     │  id (PK)         │
│  sort_order  │     │  column_name │     │  cell_id (FK)    │
│  is_active   │     │  reviewed    │     │  user_id (FK)    │
└──────────────┘     │  ready_for_  │     │  content         │
                     │  approval    │     │  created_at      │
                     │  approved    │     └──────────────────┘
                     │  updated_by  │
                     └──────────────┘
```

### 4.2 Table Definitions

#### Users

```sql
CREATE TABLE users (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    display_name    VARCHAR(100) NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX uq_users_display_name (display_name)
);
```

#### DocumentTypes

```sql
CREATE TABLE document_types (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX uq_document_types_name (name)
);
```

#### DocumentTypeFields

```sql
CREATE TABLE document_type_fields (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    document_type_id INT NOT NULL,
    field_name      VARCHAR(100) NOT NULL,
    field_type      ENUM('text', 'date', 'dropdown') NOT NULL DEFAULT 'text',
    is_required     BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order      INT NOT NULL DEFAULT 0,

    CONSTRAINT fk_dtf_document_type FOREIGN KEY (document_type_id)
        REFERENCES document_types(id) ON DELETE CASCADE,

    INDEX idx_dtf_document_type_id (document_type_id)
);
```

#### Requests

```sql
CREATE TABLE requests (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    title           VARCHAR(200) NOT NULL,
    description     TEXT NULL,
    document_type_id INT NOT NULL,
    submitter_id    INT NOT NULL,
    status          ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_requests_document_type FOREIGN KEY (document_type_id)
        REFERENCES document_types(id),
    CONSTRAINT fk_requests_submitter FOREIGN KEY (submitter_id)
        REFERENCES users(id),

    INDEX idx_requests_submitter_id (submitter_id),
    INDEX idx_requests_document_type_id (document_type_id),
    INDEX idx_requests_status (status),
    INDEX idx_requests_created_at (created_at)
);
```

#### RequestFieldValues

```sql
CREATE TABLE request_field_values (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    request_id      INT NOT NULL,
    field_id        INT NOT NULL,
    value           TEXT NULL,

    CONSTRAINT fk_rfv_request FOREIGN KEY (request_id)
        REFERENCES requests(id) ON DELETE CASCADE,
    CONSTRAINT fk_rfv_field FOREIGN KEY (field_id)
        REFERENCES document_type_fields(id),

    INDEX idx_rfv_request_id (request_id),
    UNIQUE INDEX uq_rfv_request_field (request_id, field_id)
);
```

#### ApprovalSteps

```sql
CREATE TABLE approval_steps (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    request_id      INT NOT NULL,
    step_order      INT NOT NULL,
    status          ENUM('pending', 'active', 'approved', 'rejected', 'skipped') NOT NULL DEFAULT 'pending',
    activated_at    DATETIME NULL,
    completed_at    DATETIME NULL,

    CONSTRAINT fk_steps_request FOREIGN KEY (request_id)
        REFERENCES requests(id) ON DELETE CASCADE,

    INDEX idx_steps_request_id (request_id),
    UNIQUE INDEX uq_steps_request_order (request_id, step_order)
);
```

#### ApproverAssignments

```sql
CREATE TABLE approver_assignments (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    step_id         INT NOT NULL,
    user_id         INT NOT NULL,
    decision        ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    reasoning       TEXT NULL,
    decided_at      DATETIME NULL,

    CONSTRAINT fk_assignments_step FOREIGN KEY (step_id)
        REFERENCES approval_steps(id) ON DELETE CASCADE,
    CONSTRAINT fk_assignments_user FOREIGN KEY (user_id)
        REFERENCES users(id),

    INDEX idx_assignments_step_id (step_id),
    INDEX idx_assignments_user_id (user_id),
    UNIQUE INDEX uq_assignments_step_user (step_id, user_id)
);
```

#### Comments (IMMUTABLE)

```sql
CREATE TABLE comments (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    request_id      INT NOT NULL,
    user_id         INT NOT NULL,
    content         TEXT NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_comments_request FOREIGN KEY (request_id)
        REFERENCES requests(id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_user FOREIGN KEY (user_id)
        REFERENCES users(id),

    INDEX idx_comments_request_id (request_id),
    INDEX idx_comments_created_at (created_at)
);

-- Immutability enforcement: prevent UPDATE and DELETE
DELIMITER //
CREATE TRIGGER trg_comments_no_update
    BEFORE UPDATE ON comments
    FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Comments are immutable — UPDATE is not allowed';
END //

CREATE TRIGGER trg_comments_no_delete
    BEFORE DELETE ON comments
    FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Comments are immutable — DELETE is not allowed';
END //
DELIMITER ;
```

#### Attachments

```sql
CREATE TABLE attachments (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    request_id      INT NOT NULL,
    comment_id      INT NULL,
    user_id         INT NOT NULL,
    filename        VARCHAR(255) NOT NULL,
    file_path       VARCHAR(500) NOT NULL,
    file_size       BIGINT NOT NULL,
    mime_type       VARCHAR(100) NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_attachments_request FOREIGN KEY (request_id)
        REFERENCES requests(id) ON DELETE CASCADE,
    CONSTRAINT fk_attachments_comment FOREIGN KEY (comment_id)
        REFERENCES comments(id),
    CONSTRAINT fk_attachments_user FOREIGN KEY (user_id)
        REFERENCES users(id),

    INDEX idx_attachments_request_id (request_id),
    INDEX idx_attachments_comment_id (comment_id)
);
```

#### AuditEvents (IMMUTABLE)

```sql
CREATE TABLE audit_events (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    request_id      INT NULL,
    user_id         INT NOT NULL,
    event_type      ENUM(
                        'request_created',
                        'step_activated',
                        'decision_made',
                        'comment_posted',
                        'attachment_added',
                        'status_changed',
                        'tracking_updated',
                        'tracking_row_added',
                        'tracking_row_deactivated',
                        'tracking_note_added'
                    ) NOT NULL,
    detail          JSON NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_request FOREIGN KEY (request_id)
        REFERENCES requests(id) ON DELETE SET NULL,
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id)
        REFERENCES users(id),

    INDEX idx_audit_request_id (request_id),
    INDEX idx_audit_user_id (user_id),
    INDEX idx_audit_event_type (event_type),
    INDEX idx_audit_created_at (created_at)
);

-- Immutability enforcement: prevent UPDATE and DELETE
DELIMITER //
CREATE TRIGGER trg_audit_no_update
    BEFORE UPDATE ON audit_events
    FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Audit events are immutable — UPDATE is not allowed';
END //

CREATE TRIGGER trg_audit_no_delete
    BEFORE DELETE ON audit_events
    FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Audit events are immutable — DELETE is not allowed';
END //
DELIMITER ;
```

#### Notifications

```sql
CREATE TABLE notifications (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT NOT NULL,
    request_id      INT NOT NULL,
    type            ENUM('assignment', 'approved', 'rejected', 'comment') NOT NULL,
    message         VARCHAR(500) NOT NULL,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id)
        REFERENCES users(id),
    CONSTRAINT fk_notifications_request FOREIGN KEY (request_id)
        REFERENCES requests(id) ON DELETE CASCADE,

    INDEX idx_notifications_user_id (user_id),
    INDEX idx_notifications_user_read (user_id, is_read),
    INDEX idx_notifications_created_at (created_at)
);
```

#### TrackingRows

```sql
CREATE TABLE tracking_rows (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    sort_order      INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX uq_tracking_rows_name (name)
);
```

#### TrackingCells

```sql
CREATE TABLE tracking_cells (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    row_id              INT NOT NULL,
    column_name         ENUM('brd', 'figma_wireframes', 'testing') NOT NULL,
    reviewed            BOOLEAN NOT NULL DEFAULT FALSE,
    ready_for_approval  BOOLEAN NOT NULL DEFAULT FALSE,
    approved            BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by          INT NULL,

    CONSTRAINT fk_cells_row FOREIGN KEY (row_id)
        REFERENCES tracking_rows(id) ON DELETE CASCADE,
    CONSTRAINT fk_cells_updated_by FOREIGN KEY (updated_by)
        REFERENCES users(id),

    UNIQUE INDEX uq_cells_row_column (row_id, column_name),
    INDEX idx_cells_row_id (row_id)
);
```

#### TrackingNotes (IMMUTABLE)

```sql
CREATE TABLE tracking_notes (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    cell_id         INT NOT NULL,
    user_id         INT NOT NULL,
    content         TEXT NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notes_cell FOREIGN KEY (cell_id)
        REFERENCES tracking_cells(id) ON DELETE CASCADE,
    CONSTRAINT fk_notes_user FOREIGN KEY (user_id)
        REFERENCES users(id),

    INDEX idx_notes_cell_id (cell_id),
    INDEX idx_notes_created_at (created_at)
);

-- Immutability enforcement: prevent UPDATE and DELETE
DELIMITER //
CREATE TRIGGER trg_notes_no_update
    BEFORE UPDATE ON tracking_notes
    FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Tracking notes are immutable — UPDATE is not allowed';
END //

CREATE TRIGGER trg_notes_no_delete
    BEFORE DELETE ON tracking_notes
    FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Tracking notes are immutable — DELETE is not allowed';
END //
DELIMITER ;
```

### 4.3 Seed Data

Default tracking rows (F49):

```sql
INSERT INTO tracking_rows (name, sort_order) VALUES
    ('Source Generics', 1),
    ('Deductions', 2),
    ('Producers', 3),
    ('Carcass Merit Program', 4),
    ('Contract', 5),
    ('Pricing Option', 6),
    ('Freight Zone', 7),
    ('Employees', 8);
```

Default document types (F8):

```sql
INSERT INTO document_types (name) VALUES
    ('BRD'),
    ('Wireframe'),
    ('UAT Test Cases');
```

Seed tracking cells — one cell per row × column combination (auto-created when rows are seeded):

```sql
INSERT INTO tracking_cells (row_id, column_name)
SELECT r.id, c.column_name
FROM tracking_rows r
CROSS JOIN (
    SELECT 'brd' AS column_name
    UNION ALL SELECT 'figma_wireframes'
    UNION ALL SELECT 'testing'
) c;
```

### 4.4 Immutability Strategy

Three tables are immutable: `comments`, `audit_events`, `tracking_notes`.

**Dual enforcement:**

1. **Database layer** — MySQL `BEFORE UPDATE` and `BEFORE DELETE` triggers that `SIGNAL SQLSTATE '45000'` to reject any modification attempt. This is the hard boundary.
2. **Application layer** — EF Core entity configurations mark these entities as read-only by not exposing update/delete methods in the repository. Services never call `SaveChanges()` after modifying these entities.

The database triggers are the authoritative enforcement — they catch any bypass of the application layer (e.g., direct SQL access, migration scripts).

### 4.5 Index Strategy

| Purpose | Index | Rationale |
|---------|-------|-----------|
| Dashboard queries | `idx_requests_submitter_id`, `idx_requests_status` | Filter "My Submissions" by submitter and status |
| Approval queue | `idx_assignments_user_id` | Filter "Awaiting My Approval" by approver |
| Notification badge | `idx_notifications_user_read` | Composite index for unread count query: `WHERE user_id = ? AND is_read = FALSE` |
| Audit timeline | `idx_audit_request_id`, `idx_audit_created_at` | Chronological event listing per request |
| Comment thread | `idx_comments_request_id`, `idx_comments_created_at` | Chronological comment listing per request |
| Tracking notes | `idx_notes_cell_id` | Notes per cell lookup |
| Request ordering | `idx_requests_created_at` | Sort by submission date |

---

## 5. Security

> ⚡ Developer

### SC1 — Security First

Security is a primary design requirement embedded from the start, not deferred.

- **Parameterized queries** — All database access via EF Core, which generates parameterized SQL by default. No raw SQL concatenation.
- **Output encoding** — React JSX auto-escapes all interpolated values. No use of `dangerouslySetInnerHTML`.
- **File upload validation** — MIME type whitelist (`application/pdf`, `image/png`, `image/jpeg`, `application/vnd.openxmlformats-officedocument.*`) + 25MB size limit enforced at both client and server.
- **Internal-only network** — No public internet exposure per NF9. Azure infrastructure configured for internal access only.

### SC2 — Observability

- **Structured logging** — Serilog with JSON console sink (development) and file sink (production). Log template includes `{Timestamp}`, `{Level}`, `{Message}`, `{RequestId}` correlation ID.
- **Health check** — `GET /api/health` endpoint returning MySQL connectivity status. Used by App Service health probe.
- **Request logging** — Serilog `RequestLoggingMiddleware` logs HTTP method, path, status code, and duration for every API call.
- **Error tracking** — `ExceptionHandlingMiddleware` catches unhandled exceptions, logs full details server-side, returns generic 500 response to client (never stack traces).

### SC3 — Separation of Duties

- **Frontend ↔ Backend boundary** — React SWA never touches the database. All data access is mediated through the REST API.
- **Controller ↔ Service boundary** — Controllers contain no business logic. Workflow rules (approval progression, immutability enforcement, notification generation) live in services.
- **Service ↔ Data boundary** — Services never construct SQL. All persistence is via EF Core `AppDbContext`.

### SC4 — Least Privilege

- **MVP scope** — No RBAC in MVP (Exception E1). All authenticated users have equal access.
- **Future readiness** — `ICurrentUserProvider` abstraction is the seam for future role-based access. When Entra ID is added, app roles can gate Admin screens (S7, S8) and limit approval actions.
- **Database credentials** — Connection string uses a dedicated MySQL user with only the grants required (SELECT, INSERT, UPDATE, DELETE on the application database — no DDL in production). Migrations run under a separate elevated credential.

### SC5 — Zero Trust

- **MVP exception** — No external identity provider in MVP. Users self-identify via display name (F7). The `ICurrentUserProvider` + `X-User-Id` header approach is acknowledged as trust-the-client, which is acceptable for an internal ~10-user MVP.
- **Future state** — SWA built-in authentication (`X-MS-CLIENT-PRINCIPAL` header) will replace the header-based identification. The `ICurrentUserProvider` interface remains unchanged; only the implementation swaps.
- **API boundary validation** — All input validated at the controller level regardless of client trust. Never trust client-sent user IDs for authorization decisions (even in MVP, server verifies user exists in the database).

### SC6 — Ownership

Ownership documented in Section 3 (Component Design). ⚡ Developer owns all frontend components, backend services, and data model.

### SC7 — Defense in Depth

| Layer | Control |
|-------|---------|
| **Network** | Internal-only deployment. SWA proxies API calls — App Service not directly exposed. |
| **Identity** | MVP: name-based. Future: Entra ID via SWA built-in auth. |
| **Application** | Input validation at API boundary (DTOs with data annotations). EF Core parameterization. React JSX output encoding. |
| **Data** | Immutable audit trail via DB triggers + app-level enforcement. File type validation. MySQL encryption at rest (App Service managed). HTTPS enforced for all traffic. |

### SC8 — Secure by Design

- **Identity abstraction** — `ICurrentUserProvider` interface scaffolded in the first implementation milestone. Not deferred.
- **File type validation** — Server-side MIME type + magic byte verification. Client-side validation is a UX convenience, not a security boundary.
- **Immutable audit trail** — Enforced at database level via triggers from day 1. The triggers are created in the initial migration.

### SC9 — Least Exposure

- **Internal-only** — No public endpoints. Azure SWA and App Service configured for internal network access only.
- **Minimal API surface** — Only the endpoints listed in Section 3.3 are exposed. No wildcard routes. No catch-all controllers.
- **Swagger UI** — Development only. Gated behind `IsDevelopment()` check per dotnet-standards.

### SC10 — Identity

- **MVP** — No IdP. Name-based identification per F7 / Exception E1.
- **Future** — Entra ID via SWA built-in authentication. Templates from `identity-auth/SKILL.md` (`SwaAuthHandler.cs`, `swaAuth.ts`, `UserProvider.tsx`) will be adopted when auth is enabled.
- **Abstraction layer** — `ICurrentUserProvider` (backend) + `UserContext` (frontend) provide the seam. Consuming code references the interface, never the implementation.

### SC11 — Auditability

- **What gets logged** — Every request lifecycle event: creation, step activation, decision (with reasoning), comment, attachment upload, status change, tracking updates. Stored in `audit_events` table with JSON detail column.
- **Structured request logging** — Serilog logs every HTTP request with correlation ID, method, path, status, duration.
- **Retention** — No formal retention policy in MVP (Q5 open question). Audit events are append-only and never purged.

### SC12 — Fail Securely

- **Error responses** — `ExceptionHandlingMiddleware` catches all unhandled exceptions. Returns `{ "error": "An unexpected error occurred" }` with HTTP 500. Never exposes stack traces, SQL errors, or internal state to the client.
- **Validation errors** — Return structured `{ "errors": { "field": ["message"] } }` with HTTP 400. Clear, actionable, non-leaking.
- **Default deny** — For future auth: unauthenticated requests receive 401. Unauthorized requests receive 403. No fallback to anonymous access.

### SC13 — Data Protection

- **Encryption at rest** — MySQL on App Service uses platform-managed encryption. No additional configuration needed.
- **Encryption in transit** — HTTPS enforced for SWA and App Service. No HTTP fallback.
- **No PII exposure** — Display names are the only user identifier. No emails, phone numbers, or sensitive personal data in MVP.
- **File storage** — Attachments stored outside the web root. Served via authenticated API endpoint (`GET /api/attachments/{id}/download`), not static file serving.

### SC14 — Automation

- **IaC** — Azure infrastructure defined in Bicep (owned by 🏗️ Platform Engineer).
- **Schema migrations** — EF Core migrations applied as part of the deployment pipeline. No manual DDL.
- **Immutability triggers** — Created via EF Core migration SQL, not manually. Versioned in source control.

### SC15 — Application Security

| Threat | Mitigation |
|--------|-----------|
| **SQL Injection** | EF Core parameterized queries. No raw SQL string concatenation. |
| **XSS** | React JSX auto-escaping. No `dangerouslySetInnerHTML`. Comment and note content rendered as text, never as HTML. |
| **CSRF** | SameSite=Strict cookie policy. API uses JSON content type (not form-encoded). Future: anti-forgery tokens when Entra ID cookies are in play. |
| **File Upload Attacks** | Server-side MIME whitelist + magic byte check. File size limit (25MB). Files stored outside web root. Filenames sanitized (UUID-based paths, not user-supplied names). File served with `Content-Disposition: attachment`. |
| **Mass Assignment** | Explicit DTOs for all write endpoints. EF Core entities are never bound directly from request bodies. |
| **Insecure Direct Object Reference** | All resource access verified against current user context. Users can only see their own notifications. Request participants validated before allowing comments or decisions. |

---

## 6. Deployment

> ⚡ Developer

### 6.1 Local Development Setup

Three processes run concurrently during local development:

| Process | Command | Port | Purpose |
|---------|---------|------|---------|
| .NET API | `cd source/approval-hub/api && dotnet run` | 5296 | Backend REST API + Swagger UI |
| React (Vite) | `cd source/approval-hub/client && npm run dev` | 5173 | Frontend with HMR |
| MySQL | App Service local or Docker container | 3306 | Database |

**Pre-requisites:**
- .NET 8 SDK
- Node.js 20 LTS
- MySQL 8.0 (local install or `docker run -e MYSQL_ROOT_PASSWORD=dev -p 3306:3306 mysql:8.0`)

**First-time setup:**
```bash
# Backend
cd source/approval-hub/api
dotnet restore
dotnet ef database update           # Apply migrations

# Frontend
cd source/approval-hub/client
npm install
```

**Vite proxy configuration** (`vite.config.ts`):
```typescript
server: {
  port: 5173,
  proxy: {
    '/api': 'http://localhost:5296'
  }
}
```

**Future (with Entra ID auth):** Add SWA CLI as third process on port 4280 per `identity-auth/SKILL.md` three-process stack pattern. Not needed for MVP.

### 6.2 Build Process

#### Frontend

```bash
cd source/approval-hub/client
npm run build
# Output: dist/  (Vite default)
```

Produces static assets in `dist/` — HTML, JS bundles, CSS, and `staticwebapp.config.json` (copied from `public/`).

#### Backend

```bash
cd source/approval-hub/api
dotnet publish -c Release -o ./publish
# Output: publish/  (ready for App Service deployment)
```

### 6.3 SWA Configuration

`source/approval-hub/client/public/staticwebapp.config.json`:

```json
{
  "routes": [
    {
      "route": "/api/*",
      "allowedRoles": ["anonymous"]
    }
  ],
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/api/*", "/assets/*", "/*.ico", "/*.svg", "/*.png"]
  },
  "forwardingGateway": {
    "requiredHeaders": {},
    "allowedForwardedHosts": []
  }
}
```

**Key decisions:**
- `/api/*` proxied to App Service backend (configured in SWA linked backend settings, not in this file).
- Navigation fallback rewrites all non-asset routes to `index.html` for React Router client-side routing.
- No auth routes in MVP. When Entra ID is added, the `routes` array gets auth rules per `identity-auth/SKILL.md` template.

### 6.4 App Service Configuration

**Environment variables** (App Service Application Settings):

| Setting | Value | Purpose |
|---------|-------|---------|
| `ConnectionStrings__DefaultConnection` | `Server=localhost;Database=approval_hub;Uid=app_user;Pwd=***;` | MySQL connection string |
| `FileStorage__BasePath` | `/home/uploads` | Attachment storage directory |
| `FileStorage__MaxFileSizeMB` | `25` | Per-file upload limit |
| `ASPNETCORE_ENVIRONMENT` | `Production` | Disables Swagger UI, enables production logging |

**`appsettings.json`** (committed, non-sensitive defaults):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=approval_hub;Uid=root;Pwd=dev;"
  },
  "FileStorage": {
    "BasePath": "./uploads",
    "MaxFileSizeMB": 25
  },
  "Serilog": {
    "MinimumLevel": {
      "Default": "Information",
      "Override": {
        "Microsoft.AspNetCore": "Warning",
        "Microsoft.EntityFrameworkCore": "Warning"
      }
    }
  }
}
```

**`appsettings.Development.json`** (local dev overrides):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=approval_hub;Uid=root;Pwd=dev;"
  },
  "Serilog": {
    "MinimumLevel": {
      "Default": "Debug"
    }
  }
}
```

### 6.5 Database Migration Strategy

EF Core code-first migrations manage all schema changes:

```bash
# Create a new migration
dotnet ef migrations add <MigrationName> --project ApprovalHub.Api

# Apply to local database
dotnet ef database update --project ApprovalHub.Api

# Generate SQL script for production deployment
dotnet ef migrations script --idempotent --project ApprovalHub.Api -o migrations.sql
```

**Initial migration includes:**
1. All 14 tables defined in Section 4
2. All indexes and constraints
3. Immutability triggers on `comments`, `audit_events`, `tracking_notes` (applied via `migrationBuilder.Sql()`)
4. Seed data: default document types, default tracking rows, and initial tracking cells

**Production deployment flow:**
1. Generate idempotent SQL script from migrations
2. Review script for correctness
3. Execute against production MySQL (via deployment pipeline or manual approval gate)
4. Deploy .NET API to App Service
5. Deploy React build to SWA

**Migration rules:**
- Never modify a published migration — always add a new one
- Immutability triggers are re-applied in migration `Up()` to ensure they survive migration rollbacks
- Seed data uses `HasData()` in EF Core model configuration for reproducibility

### 6.6 Deployment Pipeline (Overview)

> Detailed pipeline configuration is owned by 🏗️ Platform Engineer. This section documents the developer-relevant deployment contract.

```
┌──────────┐    ┌──────────┐    ┌───────────┐    ┌──────────────┐
│  Build   │───▶│  Test    │───▶│  Publish  │───▶│   Deploy     │
│          │    │          │    │           │    │              │
│ npm build│    │ npm test │    │ SWA: dist/│    │ SWA deploy   │
│ dotnet   │    │ dotnet   │    │ API:      │    │ App Service  │
│ build    │    │ test     │    │ publish/  │    │ deploy       │
│          │    │          │    │ SQL script│    │ SQL migration│
└──────────┘    └──────────┘    └───────────┘    └──────────────┘
```

**Gate:** All tests must pass (100% pass rate per testing-standards) before deployment proceeds.

---

## 7. Design

> 🎨 Designer

### 7.1 Design System Implementation

#### 7.1.1 Design Token Architecture

All visual tokens live in `client/src/theme.ts` as a typed TypeScript object. Components consume tokens via this import — never hardcode hex values, pixel sizes, or timing curves.

**Token categories:**
- **Colors:** Primary `#02519B`, Primary Dark `#013D75`, Accent `#F0682E`. Semantic status: Pending `#F59E0B` (amber), Approved `#22C55E` (green), Rejected `#EF4444` (red), Active `#02519B` (blue), Inactive `#9CA3AF` (gray). Status tinted backgrounds for chips. Alert colors for toasts.
- **Spacing scale:** xs `4px`, sm `8px`, md `16px`, lg `24px`, xl `32px`, xxl `48px`
- **Typography:** Lato font family. Title 22px/900, Subheading 18px/700, Group Label 14px/700 uppercase, Body 14px/400, Caption 12px/400, Button 14px/700
- **Shadows:** xs through xl elevation scale, plus `cardHover` special (`0 10px 20px rgba(2,81,155,0.15)`)
- **Radius:** sm `4px`, md `8px`, lg `12px`, xl `16px`, pill `9999px`
- **Transitions:** fast `150ms ease`, normal `200ms cubic-bezier(0.4, 0, 0.2, 1)`, spring `300ms cubic-bezier(0.34, 1.56, 0.64, 1)`, slideIn `250ms`
- **Layout:** sidebar expanded `240px`, collapsed `64px`, content max-width `1200px`, header height `64px`
- **Breakpoints:** tablet `768px`, desktop `1024px`

#### 7.1.2 Token Consumption

- CSS custom properties injected via a `<GlobalStyles>` component at app root (`:root` variables)
- Component-level styles via CSS Modules (`.module.css`)
- Reduced-motion override: global `@media (prefers-reduced-motion: reduce)` replaces all transitions/animations (A11)
- Custom scrollbars: single global rule (6px wide, rounded thumb, transparent track)

#### 7.1.3 Status Color Mapping

Every status indicator combines color + icon + text label (never color alone — A1, NF6).

| Status | Text Color | Background | Border | Icon | Usage |
|--------|-----------|-----------|--------|------|-------|
| Pending | `#92400E` | `#FEF3C7` | `#F59E0B` | `hourglass_empty` | Request awaiting approval |
| Approved | `#166534` | `#DCFCE7` | `#22C55E` | `check_circle` | Request fully approved |
| Rejected | `#991B1B` | `#FEE2E2` | `#EF4444` | `cancel` | Request rejected |
| Active | `#02519B` | `#DBEAFE` | `#02519B` | `circle` (filled) | Active doc type / step |
| Inactive | `#4B5563` | `#F3F4F6` | `#9CA3AF` | `circle` (outlined) | Deactivated doc type |

### 7.2 Component Layout Guidelines

#### 7.2.1 Global Layout Shell

All authenticated screens (S2–S9) share a common layout: fixed `GradientHeader` (64px, gradient `#013D75` → `#02519B`), fixed `SidebarNav` (240px/64px toggle), scrollable content area (flex-grow, max-width 1200px centered, 24px padding).

#### 7.2.2 Responsive Breakpoints

| Breakpoint | Behavior |
|-----------|----------|
| Desktop ≥ 1024px | Full sidebar + content side-by-side. Multi-column card grids. |
| Tablet 768px–1023px | Sidebar collapses to hamburger overlay. Cards single-column. Modals 95% width. |

#### 7.2.3 Per-Screen Layouts

| Screen | Layout Pattern | Responsive |
|--------|---------------|------------|
| S1 Login | Centered card (max-width 440px) on gradient bg. No sidebar/header. | Card 90% width on tablet. |
| S2 Dashboard | Grid (`repeat(auto-fill, minmax(340px, 1fr))`). Two sections: My Submissions + Awaiting Approval. FilterChipBar above. | Single column below 768px. |
| S3 Wizard | Horizontal StepProgressTracker top. Single content panel (max-width 640px centered). Nav buttons bottom-right. | Stepper scrolls horizontally (numbers only) on tablet. |
| S4 Detail | Header + TabBar. Overview: 2-column grid (1fr 1fr) desktop, single column tablet. Comments: thread + input. History: timeline + filter. | Tabs scroll horizontally. |
| S5 Modal | Centered overlay. Backdrop blur 4px. Card max-width 520px. | Modal 95% width on tablet. |
| S6 Notifications | Slide-out from right. 380px wide, fixed. | Full-width overlay on tablet, max-height 60vh. |
| S7 Admin | Table view. Row height 52px. | Table → card list below 768px. |
| S8 Doc Type Form | Modal (same chrome as S5). Max-width 600px. Dynamic fields. | Modal 95% width. Fields → stacked cards. |
| S9 Tracking | Grid with sticky first column. Expansion panel below clicked row. | Horizontal scroll. Sticky first column + header. |

### 7.3 Interaction Timing Specifications

| # | Interaction | Animation | Duration / Easing |
|---|-------------|-----------|-------------------|
| I1 | Sidebar collapse | Width 240px↔64px, labels fade | 200ms ease |
| I2 | Wizard navigation | Step fade out/in, dot fill | 150ms ease |
| I3 | File drag-drop | Border/bg change on dragover | 150ms ease |
| I4 | Modal open | scale(0.95→1) + opacity(0→1) + translateY(8→0) | 300ms spring |
| I5 | Reasoning validation | Button opacity 0.5→1 on input | 150ms ease |
| I6 | Badge pulse | scale(1→1.2→1) on new notification | 300ms spring |
| I7 | Notification navigate | Panel slides out, route change | 250ms ease |
| I8 | Filter chips | Cards fade in + translateY(8→0), staggered 30ms | 150ms ease |
| I9 | Card hover | translateY(-2px) + shadow elevation | 200ms ease |
| I10 | Tab switch | Indicator slides horizontal, panel crossfade | 200ms ease |
| I11 | Comment post | New comment fade+rise, toast, auto-scroll | 200ms ease |
| I12 | Audit filter | Non-matching items collapse | 200ms ease |
| I13 | Doc type deactivate | Confirm dialog, status chip fade | 200ms ease |
| I14 | Toast notification | Slide in from right, auto-dismiss 4s | 300ms spring |
| I15 | Elapsed time | Text update (no animation) | N/A |
| I16 | Cell expand | height(0→auto) + opacity(0→1) | 200ms spring |
| I17 | Progressive checkbox | Dot fill/empty, dependent enable/disable | 200ms ease |
| I18 | Add/remove row | Row expand/collapse | 200ms ease |

### 7.4 Accessibility Implementation

| # | WCAG | Implementation |
|---|------|---------------|
| A1 | 1.4.1 | StatusChip: icon + text + color. StatusDots: `aria-label` per cell. |
| A2 | 1.4.3 | All combos ≥ 4.5:1. White on primary blue = 7.2:1. Status chip text darkened on tinted bg. |
| A3 | 2.1.1 | Natural tab order. Arrow keys for sidebar, tabs, chips, matrix. Esc closes modals/panels. |
| A4 | 2.4.7 | `*:focus-visible` 2px outline in primary blue. No `outline: none` overrides. |
| A5 | 1.3.1 | Every input has `<label htmlFor>` or `aria-label`. Required: `*` + `aria-required`. Errors via `aria-describedby`. |
| A6 | 1.3.1 | ARIA landmarks: `banner`, `navigation`, `main`, `complementary`. TabBar: `tablist`/`tab`/`tabpanel`. |
| A7 | 2.4.3 | Modals: `role="dialog"` + `aria-modal` + focus trap via `useFocusTrap` hook. Esc closes. Focus returns to trigger. |
| A8 | 4.1.3 | `aria-live="polite"` region for notifications. Toasts: `role="alert"`. Badge: `aria-label="Notifications, {n} unread"`. |
| A9 | 2.5.5 | All targets min 44×44px. Chips 32px height but 44px touch via padding. |
| A10 | 1.3.1 | `<ul>`/`<ol>` for lists. `<table>` for grids with `<th scope>`. `<time datetime>`. |
| A11 | 2.3.3 | `@media (prefers-reduced-motion: reduce)` global override. `usePrefersReducedMotion()` hook for JS animations. |

### 7.5 Design Principles Compliance

| # | Principle | Implementation |
|---|-----------|---------------|
| DC1 | Policy over Preference | All tokens from Seaboard design system. MUI icons only. Premium visual quality standard. |
| DC2 | Build for Change | All values in `theme.ts`. CSS custom properties on `:root`. One-file theme changes. |
| DC3 | DRY | StatusChip resolves all 5 variants. Modal wrapper shared by C10+C15. `.card-interactive` shared class. |
| DC4 | KISS | Flat prop interfaces. StatusChip takes `status` only. RequestCard takes single DTO. |
| DC5 | YAGNI | Exactly 24 components per PROTOTYPE.md. No dark mode, i18n, or extra utilities. |
| DC6 | SoC | CSS Modules per component. Globals only for tokens, scrollbar, focus, reduced-motion, font. |
| DC7 | Encapsulation | Components own styles. No parent CSS overrides via descendant selectors. |
| DC8 | Loose Coupling | Props + callbacks only. DecisionModal receives `onConfirm(reasoning)`. No direct API calls from components. |
| DC9 | Source of Truth | Tokens: `theme.ts`. Status config: `statusConfig` object. User: UserContext. Routes: `routes.tsx`. |

---

## 8. Infrastructure

> 🏗️ Platform Engineer

### 8.1 Resource Topology

```
┌─ Resource Group: rg-approval-hub-{env} ──────────────────────────────────────┐
│                                                                               │
│  ┌──────────────────────┐         ┌────────────────────────────────────────┐  │
│  │ Azure Static Web App │ Linked  │ App Service Plan (B1 Linux)           │  │
│  │ swa-approval-hub-    │ Backend │ plan-approval-hub-{env}               │  │
│  │ {env}  (Free tier)   │────────▶│                                        │  │
│  └──────────────────────┘         │  ┌──────────────────────────────────┐  │  │
│                                   │  │ App Service (.NET 8)             │  │  │
│                                   │  │ app-approval-hub-{env}           │  │  │
│                                   │  │ IP restricted to corp network    │  │  │
│                                   │  └──────────┬───────────────────────┘  │  │
│                                   └─────────────┼──────────────────────────┘  │
│                                                 │ VNet integration            │
│  ┌──────────────────────────────────────────────▼──────────────────────────┐  │
│  │ Azure Database for MySQL Flexible Server                                │  │
│  │ mysql-approval-hub-{env}                                                │  │
│  │ SKU: Burstable B1ms (1 vCore, 2 GiB RAM, 20 GiB storage)             │  │
│  │ Private access — VNet only, no public endpoint                         │  │
│  └─────────────────────────────────────────────────────────────────────────┘  │
│                                                                               │
│  VNet: vnet-approval-hub-{env} (10.0.0.0/16)                                │
│  ├── snet-app   10.0.1.0/24  (App Service VNet integration)                 │
│  └── snet-mysql 10.0.2.0/24  (MySQL delegation)                             │
└───────────────────────────────────────────────────────────────────────────────┘
```

**Why MySQL Flexible Server (not in-app MySQL):** In-app MySQL is a legacy preview feature unavailable on Linux App Service plans. Flexible Server provides managed backups, point-in-time restore, TLS enforcement, and VNet integration at ~$13.56/month.

### 8.2 Bicep Module Structure

```
source/approval-hub/infra/
├── main.bicep
├── bicepconfig.json
├── parameters/
│   ├── dev.bicepparam
│   └── prod.bicepparam
└── modules/
    ├── staticWebApp.bicep
    ├── appServicePlan.bicep
    ├── appService.bicep
    ├── mysql.bicep
    └── vnet.bicep
```

### 8.3 Resource Specifications

| Resource | SKU / Tier | Monthly Cost | Rationale |
|----------|-----------|-------------|-----------|
| SWA | Free | $0 | Static SPA hosting. No auth, staging, or SLA needed for MVP. |
| App Service Plan | B1 (Basic) Linux | ~$13.14 | 1 core, 1.75 GB RAM. Supports IP restrictions and always-on. |
| MySQL Flexible Server | Burstable B1ms | ~$12.41 | 1 vCore, 2 GiB RAM. Burstable for intermittent usage. |
| MySQL Storage | 20 GiB | ~$1.15 | Auto-grow enabled. |
| **Total** | | **~$26.70/mo** | Departmental MVP footprint. |

### 8.4 Networking — Internal Only (NF9)

| Layer | Enforcement |
|-------|------------|
| App Service | IP restrictions: Allow corp CIDR + SWA outbound IPs. Deny all else. SCM restricted to CI/CD agent IPs. |
| MySQL | Private access via VNet integration. No public endpoint. Delegated subnet + private DNS zone. |
| SWA (Free tier) | No native IP restrictions. Static assets only (no data). Data access protected by App Service. Upgrade to Standard ($9/mo) for Private Endpoint if needed. |

### 8.5 Key Bicep Configuration

**App Service IP restrictions:**
- AllowCorpNetwork: `{corpCidrBlock}` param, priority 100
- AllowSwaInbound: SWA outbound IPs, priority 200
- DenyAll: `Any`, priority 2147483647

**App Service settings (via Bicep):** `ConnectionStrings__DefaultConnection` (`@secure()`), `FileStorage__BasePath` (`/home/uploads`), `FileStorage__MaxFileSizeMB` (`25`), `ASPNETCORE_ENVIRONMENT` (`Production`)

**MySQL:** version `8.0.21`, `require_secure_transport=ON`, backup retention 7 days, HA disabled, charset `utf8mb4`, collation `utf8mb4_unicode_ci`

### 8.6 Deployment Pipeline

```
┌─────────────┐   ┌──────────────┐   ┌─────────────┐   ┌──────────────┐
│ 1. Validate │──▶│ 2. Provision │──▶│ 3. Build    │──▶│ 4. Deploy    │
│ Bicep lint  │   │ Bicep deploy │   │ npm + dotnet│   │ SWA + App    │
│ + what-if   │   │ (main only)  │   │ + SQL script│   │ Svc + SQL    │
└─────────────┘   └──────────────┘   └─────────────┘   └──────────────┘
```

PRs run Stage 1 only (validate). Main branch merges run all 4 stages.

---

## 9. Testing Strategy

> 🧪 Tester — All tests mandatory; 100% pass required before any task is marked complete.

### 9.1 Test Levels

| Level | Framework | Scope | Run When |
|-------|-----------|-------|----------|
| Unit — Frontend | Vitest + React Testing Library (jsdom) | Components, hooks, utilities, form validation | Every code change |
| Unit — Backend | xUnit + NSubstitute | Services, controllers (isolated), validators | Every code change |
| Integration — Backend | xUnit + WebApplicationFactory + MySQL test container | Full API pipeline with real MySQL | CI + on demand |
| E2E — Cross-stack | Playwright (Chromium) | Full user journeys J1–J7 through running stack | Milestones + pre-release |

### 9.2 Test Structure

| Location | Pattern |
|----------|---------|
| `client/src/__tests__/components/` | `{Component}.test.tsx` |
| `client/src/__tests__/hooks/` | `{hook}.test.ts` |
| `client/src/__tests__/pages/` | `{Page}.test.tsx` |
| `api/tests/ApprovalHub.Api.Tests/Unit/Services/` | `{Service}Tests.cs` |
| `api/tests/ApprovalHub.Api.Tests/Unit/Controllers/` | `{Controller}Tests.cs` |
| `api/tests/ApprovalHub.Api.Tests/Integration/` | `{Endpoint}IntegrationTests.cs` |
| `e2e/` | `{journey}.spec.ts` |

Frontend uses MSW (Mock Service Worker) for API mocking. Backend integration uses Testcontainers for MySQL.

### 9.3 Coverage Targets

| Target | Priority |
|--------|----------|
| Every functional requirement (F1–F58) | Must — at least one test per requirement |
| Every API endpoint — happy path + error cases | Must |
| Every user journey (J1–J7) — E2E | Must |
| Business logic services — full branch coverage | Must |
| Immutability constraints (audit, comments, notes) | Must |
| Progressive flag validation (F47) | Must |
| Input validation / XSS sanitization (NF11) | Must |
| Accessibility (keyboard nav, labels, contrast) | Should |

### 9.4 Spec Requirement Traceability

| Req | Test Approach | Level |
|-----|--------------|-------|
| F1 | Wizard renders fields, validates inputs; API returns 201 | Unit + Integration |
| F6 | Status set to Pending, step-1 notified, timer starts | Unit + Integration |
| F13 | Step stays active until all approvers approve | Unit |
| F14 | Confirm disabled when reasoning empty; API rejects 400 | Unit + Integration |
| F15 | Cross-step self-approval allowed; same-step rejected | Unit + Integration |
| F16 | Single rejection → request Rejected | Unit + Integration |
| F22 | Step N approval activates step N+1, notifies approvers | Unit |
| F30 | PUT/DELETE on comments return 405; DB trigger blocks | Integration |
| F36 | Unread notifications persist across sessions | Unit + Integration |
| F40 | Files > 25MB rejected with 400 | Unit + Integration |
| F41 | Audit events: no UPDATE/DELETE possible | Integration |
| F47 | Ready disabled until Reviewed; Approved until Ready | Unit + Integration |
| F53 | Column aggregates reflect all row states | Unit |
| F57 | Notes saved with timestamp + user name | Unit + Integration |
| F58 | Tracking changes produce audit events | Integration |
| NF11 | XSS payloads rejected/escaped | Integration |

### 9.5 Test Data Strategy

| Context | Approach |
|---------|----------|
| Backend Unit | In-memory objects. NSubstitute mocks for repositories. |
| Backend Integration | Testcontainers MySQL. EF Core migrations applied. Transaction rollback per test. `TestDataSeeder` for baseline. |
| Frontend Unit | Hard-coded fixtures. MSW handlers for API responses. |
| E2E | API-driven seed scripts. `/api/test/reset` endpoint (test env only) or clean-and-reseed. |

### 9.6 E2E User Journey Tests

| Test File | Journey | Key Assertions |
|-----------|---------|----------------|
| `j1-submit-request.spec.ts` | Submit request | Wizard flow, file attach, step assignment, dashboard shows pending |
| `j2-approve-reject.spec.ts` | Approve/reject | Notification, reasoning modal, confirm disabled→enabled, status change |
| `j3-comments.spec.ts` | Comments | Post, chronological display, notifications, immutability (no edit/delete UI) |
| `j4-audit-trail.spec.ts` | Audit trail | Timeline events, filtering, elapsed deltas |
| `j5-admin-doc-types.spec.ts` | Admin doc types | Add, edit, deactivate, new type in dropdown, historical preservation |
| `j6-notifications.spec.ts` | Notifications | Badge count, click-to-navigate, mark read, mark all read |
| `j7-delivery-tracking.spec.ts` | Delivery tracking | Matrix display, progressive flags, notes, add/remove rows, progress counters |

### 9.7 Pass Gate

| Gate | Condition |
|------|-----------|
| Task completion | All unit + integration tests pass 100%. |
| Milestone boundary | Full suite (unit + integration + E2E) green. Zero regressions. |
| Pre-release | Final full suite — all levels, all journeys, 100% pass. |
| Regression | Any previously passing test that fails blocks all progress until fixed. |

---

## 10. Risks & Mitigations

> ⚡ Developer + 🏗️ Platform Engineer

| # | Risk | Impact | Likelihood | Mitigation |
|---|------|--------|-----------|-----------|
| R1 | No authentication in MVP — any user can impersonate anyone via display name | Low (internal ~10 users on corporate network) | High (by design — E1) | `ICurrentUserProvider` abstraction ensures Entra ID can be added without refactoring. Internal-only network limits exposure. |
| R2 | SWA Free tier has no IP restrictions — static assets publicly accessible | Low (no sensitive data in static bundle) | Medium | All data access protected by IP-restricted App Service. Upgrade to SWA Standard ($9/mo) if needed. |
| R3 | App Service local file storage — attachments lost on App Service rebuild | Medium (attachments integral to approval workflow) | Low (rare event) | MVP acceptable for ~10 users. Azure Blob Storage is the documented upgrade path — `IFileService` abstracts storage backend. |
| R4 | MySQL schema changes could break running app during migration | Medium | Low | EF Core idempotent migrations. Deploy API after SQL migration. Blue-green via deployment slots if needed. |
| R5 | Concurrent approval decisions on same step could cause race conditions | Medium (incorrect workflow state) | Low (~10 users, unlikely) | Database-level enforcement: unique constraint on `(step_id, user_id)`. Optimistic concurrency on step status. |
| R6 | Large file uploads (25MB) may timeout or fail | Low | Medium | Client-side progress indicator. Server-side streaming upload. Retry logic in Axios interceptor. |
| R7 | Notification polling (30s) increases API load | Low (minimal with ~10 users) | Low | Polling is appropriate for MVP. WebSocket upgrade path for real-time if user count grows. |

---

## 11. Decision Log

> 📌 Project Manager

| # | Decision | Options Considered | Chosen | Rationale |
|---|----------|-------------------|--------|-----------|
| D1 | Frontend framework | React, Vue, Angular | React + TypeScript | PLATFORM.md mandate. Default frontend per technology landscape. |
| D2 | Backend framework | .NET, Node.js | .NET 8 | PLATFORM.md mandate. Default backend per technology landscape. |
| D3 | Database | MySQL, PostgreSQL, SQLite, CosmosDB | MySQL (Flexible Server) | PLATFORM.md mandate. Departmental tier signals all point to MySQL. |
| D4 | ORM | EF Core, Dapper, raw SQL | EF Core (Pomelo) | Parameterized queries by default (SC15). Code-first migrations. Standard .NET ORM. |
| D5 | Architecture style | DDD, Clean Architecture, Minimal API | Layered (Controllers→Services→Repos) | PLATFORM.md: DDD = No. KISS — simple CRUD workflow doesn't warrant DDD ceremony. |
| D6 | Authentication approach | Entra ID, none, basic auth | None (MVP) + identity abstraction | Exception E1. `ICurrentUserProvider` enables seamless future Entra ID integration via SWA built-in auth. |
| D7 | File storage | Blob Storage, App Service local, DB | App Service local | Simplest for MVP. `IFileService` abstraction enables Blob Storage migration without API changes. |
| D8 | Immutability enforcement | App-level only, DB triggers only, both | Both (DB triggers + app-level) | Defense in depth. Triggers are the hard boundary. App-level is convenience. |
| D9 | Notification delivery | WebSocket, polling, SSE | Polling (30s) | KISS. ~10 users, polling is sufficient. WebSocket is documented upgrade path. |
| D10 | Component styling | CSS Modules, Tailwind, styled-components | CSS Modules | Standard React approach. Scoped by default. No runtime overhead. Design tokens via CSS custom properties. |
| D11 | API documentation | Swagger, none | Swashbuckle (mandatory) | dotnet-standards: every .NET API ships with Swagger. Non-negotiable. |
| D12 | MySQL hosting | In-app MySQL, Flexible Server | Flexible Server (B1ms) | In-app not available on Linux. Flexible Server provides managed backups, TLS, VNet. ~$13.56/mo. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-09 | ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester | Initial plan — 12 sections covering architecture, tech stack, component design, data model, security, deployment, design, infrastructure, testing, risks, and decisions |
