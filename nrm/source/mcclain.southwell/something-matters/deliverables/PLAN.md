# Guymon Visitor Sign-In Kiosk — Technical Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Contributors:** ⚡ Developer, 🏗️ Platform Engineer
> **Date:** 2026-04-09
> **Approved by:** _Pending_

---

## Architecture Overview

The system is a two-tier web application: a React SPA hosted on Azure Static Web Apps (SWA) and a .NET 8 REST API hosted on Azure App Service backed by MySQL.

Two distinct user contexts access the same API:
1. **Kiosk (public)** — iPad running Safari, no authentication, rate-limited POST
2. **Admin/Receptionist (authenticated)** — Desktop browser, Entra ID via SWA built-in auth

```
┌──────────────────────────────────────────────────────────────────────┐
│                          CLIENTS                                     │
│                                                                      │
│   ┌──────────────┐           ┌──────────────────────┐               │
│   │  iPad Kiosk   │           │  Desktop Browser     │               │
│   │  (Safari)     │           │  (Chrome/Edge)       │               │
│   │  No Auth      │           │  Entra ID Auth       │               │
│   └──────┬───────┘           └──────────┬───────────┘               │
└──────────┼──────────────────────────────┼────────────────────────────┘
           │                              │
           ▼                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   Azure Static Web Apps (SWA)                        │
│                                                                      │
│   ┌──────────────────────────────────────────────────────────┐      │
│   │  React SPA (TypeScript + Vite)                           │      │
│   │  Routes: /, /sign-in, /confirmation (public)             │      │
│   │  Routes: /dashboard, /log, /contacts (authenticated)     │      │
│   └──────────────────────────────────────────────────────────┘      │
│                                                                      │
│   staticwebapp.config.json — route rules, auth, fallback            │
│   /.auth/login/aad — Entra ID login (SWA built-in)                  │
│   /.auth/me — current user identity                                  │
│                                                                      │
│   Linked Backend ──────────────────────────────────────┐            │
└────────────────────────────────────────────────────────┼────────────┘
                                                         │
                                                         ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   Azure App Service (.NET 8 API)                     │
│                                                                      │
│   ┌────────────────┐  ┌──────────────┐  ┌──────────────────┐       │
│   │  Controllers   │→ │   Services   │→ │  EF Core DbContext│       │
│   │  (REST API)    │  │  (Business)  │  │  (Data Access)    │       │
│   └────────────────┘  └──────┬───────┘  └────────┬─────────┘       │
│                              │                    │                   │
│   ┌──────────────────┐       │                    │                   │
│   │  Rate Limiter    │       │                    │                   │
│   │  (Kiosk POST)    │       │                    │                   │
│   └──────────────────┘       │                    │                   │
│                              ▼                    ▼                   │
│   ┌──────────────────┐  ┌──────────────────────────────────┐        │
│   │  Email Service   │  │  Application Insights             │        │
│   │  (Graph / SMTP)  │  │  (Logging + Monitoring)           │        │
│   └──────────────────┘  └──────────────────────────────────┘        │
└──────────────────────────────┼───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│          Azure Database for MySQL Flexible Server                     │
│                                                                      │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐                         │
│   │ Visitors │  │ Contacts │  │ Purposes │                         │
│   └──────────┘  └──────────┘  └──────────┘                         │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Frontend Framework | React + TypeScript | React 19, TS 5.x | Default pro-code frontend per PLATFORM.md C1 |
| Build Tool | Vite | 6.x | Fast HMR, ESM-native, SWA-compatible |
| Component Library | Material UI (MUI) | 6.x | Seaboard design system compliant, accessible, themeable |
| Frontend Hosting | Azure Static Web Apps | Free (dev) / Standard (prod) | Built-in auth, CDN, linked backend |
| Backend Runtime | .NET 8 (C#) | 8.0 LTS | Default backend per PLATFORM.md C2 |
| API Framework | ASP.NET Core Minimal API | 8.0 | Lightweight, convention-based, Swagger-friendly |
| ORM | Entity Framework Core | 8.x | Code-first migrations, MySQL provider |
| Database | Azure Database for MySQL Flexible Server | 8.0 | Departmental tier per PLATFORM.md C3 |
| Authentication | Entra ID via SWA Built-in Auth | — | Cookie-based, no MSAL per PLATFORM.md C5 |
| Email | Microsoft Graph API (or SMTP fallback) | — | Host notification dispatch |
| Observability | Application Insights | — | Structured logging, health checks |
| Infrastructure | Bicep | — | IaC per PLATFORM.md C8 |
| Frontend Testing | Vitest + React Testing Library | — | Unit + component tests |
| Backend Testing | xUnit + NSubstitute | — | Unit + integration tests |
| E2E Testing | Playwright | — | Critical user journeys |
| Local Dev Auth | SWA CLI | 2.x | Three-process stack per PLATFORM.md C13 |

---

## Component Design

### Frontend — React SPA

#### Project Structure

```
src/
├── auth/
│   ├── swaAuth.ts              # SWA identity helpers (getSwaUser, toCurrentUser, logout)
│   └── UserProvider.tsx         # React context — wraps authenticated routes
├── components/
│   ├── layout/
│   │   ├── BrandHeader.tsx      # Seaboard logo + gradient header bar
│   │   ├── SidebarNav.tsx       # Collapsible left nav for admin views
│   │   └── AdminLayout.tsx      # Sidebar + content wrapper
│   ├── common/
│   │   ├── PrimaryButton.tsx    # Blue CTA, orange hover, 44px+ target
│   │   ├── SecondaryButton.tsx  # Outlined, blue border
│   │   ├── TextInput.tsx        # Lato 14px, validation states
│   │   ├── DropdownSelect.tsx   # Standard select (Purpose)
│   │   ├── SearchableDropdown.tsx # Type-ahead search (Host Contact)
│   │   ├── DataTable.tsx        # Sortable, striped, responsive
│   │   ├── DateRangePicker.tsx  # From/To filter controls
│   │   ├── ModalDialog.tsx      # Centered overlay, focus trap
│   │   ├── StatusBadge.tsx      # Color-coded pill (Active, Sent, Failed)
│   │   ├── SearchBar.tsx        # Full-width search input with icon
│   │   ├── ExportButton.tsx     # CSV download trigger
│   │   └── ToastNotification.tsx # Slide-down, auto-dismiss
│   └── kiosk/
│       ├── SuccessIcon.tsx      # Large green checkmark
│       └── CountdownText.tsx    # "Returning in 5... 4... 3..."
├── pages/
│   ├── kiosk/
│   │   ├── WelcomePage.tsx      # Screen 1 — branded splash + Sign In CTA
│   │   ├── SignInPage.tsx       # Screen 2 — visitor form
│   │   └── ConfirmationPage.tsx # Screen 3 — success + countdown
│   └── admin/
│       ├── DashboardPage.tsx    # Screen 4 — today's visitors
│       ├── HistoricalLogPage.tsx # Screen 5 — filtered, paginated log
│       └── ContactsPage.tsx     # Screen 6 — contact CRUD
├── services/
│   ├── apiClient.ts             # Axios instance (baseURL: '', no auth interceptor)
│   ├── visitorService.ts        # POST /api/visitors, GET today/historical/export
│   ├── contactService.ts        # CRUD /api/contacts
│   └── purposeService.ts        # GET /api/purposes
├── hooks/
│   ├── useVisitors.ts           # Data fetching + caching for visitor lists
│   ├── useContacts.ts           # Data fetching + caching for contacts
│   └── usePurposes.ts           # Data fetching + caching for purposes
├── types/
│   ├── visitor.ts               # Visitor, VisitorCreateRequest, VisitorListItem
│   ├── contact.ts               # Contact, ContactCreateRequest, ContactUpdateRequest
│   └── purpose.ts               # Purpose
├── theme/
│   └── seaboardTheme.ts         # MUI theme with Seaboard design tokens
├── App.tsx                      # Router setup — kiosk routes + admin routes
├── main.tsx                     # Entry point — ThemeProvider wraps everything
└── vite-env.d.ts
public/
├── staticwebapp.config.json     # SWA route rules, auth, fallback
└── favicon.ico
```

#### Routing Strategy

| Route | Page | Auth | Layout |
|-------|------|------|--------|
| `/` | WelcomePage | Anonymous | Kiosk (no nav) |
| `/sign-in` | SignInPage | Anonymous | Kiosk (no nav) |
| `/confirmation` | ConfirmationPage | Anonymous | Kiosk (no nav) |
| `/dashboard` | DashboardPage | Entra ID (Receptionist, Admin) | AdminLayout (sidebar) |
| `/log` | HistoricalLogPage | Entra ID (Admin) | AdminLayout (sidebar) |
| `/contacts` | ContactsPage | Entra ID (Admin) | AdminLayout (sidebar) |

Kiosk routes render without `UserProvider` — no auth check. Admin routes are wrapped in `<UserProvider>` which redirects to `/.auth/login/aad` if unauthenticated.

#### `staticwebapp.config.json`

```json
{
  "routes": [
    { "route": "/.auth/*", "allowedRoles": ["anonymous"] },
    { "route": "/api/*", "allowedRoles": ["anonymous"] },
    { "route": "/", "allowedRoles": ["anonymous"] },
    { "route": "/sign-in", "allowedRoles": ["anonymous"] },
    { "route": "/confirmation", "allowedRoles": ["anonymous"] },
    { "route": "/dashboard", "allowedRoles": ["authenticated"] },
    { "route": "/log", "allowedRoles": ["authenticated"] },
    { "route": "/contacts", "allowedRoles": ["authenticated"] }
  ],
  "responseOverrides": {
    "401": { "redirect": "/.auth/login/aad", "statusCode": 302 }
  },
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/api/*", "/assets/*", "/*.ico", "/*.svg", "/*.png"]
  }
}
```

#### MUI Theme (`seaboardTheme.ts`)

Based on `design-system/SKILL.md` tokens:

| Token | Value |
|-------|-------|
| `palette.primary.main` | `#02519B` |
| `palette.secondary.main` | `#F0682E` |
| `palette.background.default` | `#F6F6F6` |
| `palette.background.paper` | `#F3F9FF` |
| `palette.text.primary` | `#35353A` |
| `palette.text.secondary` | `#000000` (headings) |
| `palette.divider` | `#E3E3E3` |
| `palette.success.main` | `#4CAF50` |
| `palette.error.main` | `#F44336` |
| `palette.warning.main` | `#FF9800` |
| `palette.info.main` | `#2196F3` |
| `typography.fontFamily` | `'Lato', sans-serif` |
| `components.MuiButton` | 14px bold, 44px min-height (kiosk touch target) |

---

### Backend — .NET 8 REST API

#### Project Structure

```
GuymonVisitorApi/
├── GuymonVisitorApi.csproj
├── Program.cs                    # DI, middleware, auth, Swagger, rate limiting
├── appsettings.json              # Configuration (non-secret)
├── appsettings.Development.json  # Local dev overrides
├── Controllers/
│   ├── VisitorsController.cs     # POST (anon), GET today/historical/export
│   ├── ContactsController.cs     # CRUD + status toggle
│   └── PurposesController.cs     # GET list
├── Services/
│   ├── IVisitorService.cs        # Interface
│   ├── VisitorService.cs         # Business logic — create, query, export
│   ├── IContactService.cs        # Interface
│   ├── ContactService.cs         # Business logic — CRUD, activate/deactivate
│   ├── INotificationService.cs   # Interface
│   └── NotificationService.cs    # Email dispatch via Graph/SMTP
├── Data/
│   ├── AppDbContext.cs            # EF Core DbContext
│   ├── Entities/
│   │   ├── Visitor.cs            # Entity
│   │   ├── Contact.cs            # Entity
│   │   └── Purpose.cs            # Entity
│   └── Migrations/               # EF Core code-first migrations
├── Auth/
│   ├── SwaAuthHandler.cs         # Production — decodes X-MS-CLIENT-PRINCIPAL
│   └── DevAuthHandler.cs         # Development — auto-authenticates for Swagger
├── Models/
│   ├── VisitorCreateRequest.cs   # POST body DTO
│   ├── VisitorListResponse.cs    # GET response DTO
│   ├── ContactCreateRequest.cs   # POST body DTO
│   ├── ContactUpdateRequest.cs   # PUT body DTO
│   └── ExportRow.cs              # CSV row shape
└── Properties/
    └── launchSettings.json       # Port 5296 (http profile)
```

#### Layered Architecture

```
┌──────────────────────────────┐
│  Controllers (thin routers)  │  ← HTTP concerns only: routing, model binding, status codes
├──────────────────────────────┤
│  Services (business logic)   │  ← Validation, query composition, notification dispatch
├──────────────────────────────┤
│  EF Core DbContext (data)    │  ← Entity mapping, migrations, queries
└──────────────────────────────┘
```

Controllers do NOT contain business logic — they delegate to services and return appropriate HTTP status codes. Services own validation, data transformation, and cross-cutting concerns like notification dispatch.

#### API Endpoints

| Method | Path | Auth | Description | Req. |
|--------|------|------|-------------|------|
| `POST` | `/api/visitors` | Anonymous + rate-limited | Create sign-in record, trigger notification | F6, F7 |
| `GET` | `/api/visitors/today` | Receptionist, Admin | Today's visitor log | F11 |
| `GET` | `/api/visitors` | Admin | Historical search (query params: from, to, search, company, purposeId, hostContactId, page, pageSize) | F13 |
| `GET` | `/api/visitors/export` | Admin | CSV export (same query params as historical) | F14 |
| `GET` | `/api/contacts` | Admin | List all contacts (including inactive) | F15 |
| `POST` | `/api/contacts` | Admin | Create contact | F15 |
| `PUT` | `/api/contacts/{id}` | Admin | Update contact | F15 |
| `PATCH` | `/api/contacts/{id}/status` | Admin | Toggle active/inactive | F15, F17 |
| `GET` | `/api/contacts/active` | Anonymous | Active contacts for kiosk dropdown | F4 |
| `GET` | `/api/purposes` | Anonymous | Purpose list for kiosk dropdown | F2 |

#### Rate Limiting (Kiosk POST)

.NET 8 built-in rate limiting middleware (`Microsoft.AspNetCore.RateLimiting`):
- **Policy:** Fixed window, 10 requests per minute per IP
- **Applied to:** `POST /api/visitors` only
- **Response on exceed:** 429 Too Many Requests

#### Email Notification Service

On successful `POST /api/visitors`:
1. Service looks up the host contact's email from the Contacts table
2. Sends an email via Microsoft Graph API (preferred) or SMTP relay
3. Updates the visitor record's `NotificationStatus` (Sent, Failed)
4. Failure is non-blocking — visitor sign-in succeeds regardless of notification outcome

Email template (F20):
```
Subject: Visitor Arrival — {FirstName} {LastName}

{HostContactName},

{FirstName} {LastName} from {Company} has arrived at the Guymon plant
for a {Purpose}.

Sign-in time: {Date} at {Time}

— Guymon Visitor Kiosk
```

---

### Data Access — EF Core + MySQL

#### DbContext Configuration

```csharp
public class AppDbContext : DbContext
{
    public DbSet<Visitor> Visitors => Set<Visitor>();
    public DbSet<Contact> Contacts => Set<Contact>();
    public DbSet<Purpose> Purposes => Set<Purpose>();
}
```

- Provider: `Pomelo.EntityFrameworkCore.MySql` (community MySQL provider for EF Core)
- Connection string stored in App Service configuration (Key Vault reference in production)
- Code-first migrations committed to source control

---

### Infrastructure — Bicep (🏗️ Platform Engineer)

*This section is authored by 🏗️ Platform Engineer. Placeholder for infrastructure design.*

#### Resources

| Resource | SKU | Purpose |
|----------|-----|---------|
| Azure Static Web Apps | Free (dev) / Standard (prod) | Frontend hosting, built-in auth, CDN |
| Azure App Service Plan | B1 Linux | Backend compute |
| Azure App Service | .NET 8 on Linux | REST API hosting |
| Azure Database for MySQL Flexible Server | Burstable B1ms | Relational persistence |
| Application Insights | — | Monitoring, logging, diagnostics |
| Key Vault | Standard | Connection strings, email credentials |

#### Bicep Module Structure

```
infra/
├── main.bicep              # Orchestrator — composes modules
├── main.bicepparam         # Parameter file (per environment)
├── modules/
│   ├── swa.bicep           # Static Web App
│   ├── appservice.bicep    # App Service Plan + App Service
│   ├── mysql.bicep         # MySQL Flexible Server + database
│   ├── insights.bicep      # Application Insights + Log Analytics
│   └── keyvault.bicep      # Key Vault + secrets
```

#### Key Configuration

- App Service HTTPS-only, TLS 1.2 minimum
- MySQL SSL enforced
- SWA linked backend pointing to App Service
- App Service app settings sourced from Key Vault references
- Diagnostic settings enabled on all resources (logs → Log Analytics)

---

## Design

### DC1 — Policy over Preference

All components follow approved standards. See [Applicable Standards & Skills](#applicable-standards--skills) table. No ad-hoc library choices.

### DC2 — Build for Change

- **Configuration:** Connection strings, email settings, and rate-limit thresholds are externalized in `appsettings.json` / App Service configuration — not hardcoded
- **API versioning:** Not implemented initially (YAGNI). URL-prefix versioning (`/api/v2/...`) can be introduced if the API surface changes. Current design keeps routes clean.
- **Extension points:** Notification service behind `INotificationService` interface — can be swapped from SMTP to Graph to Teams without changing the controller or visitor service

### DC3 — DRY

- **Frontend:** Shared component library (`components/common/`) reused across all 6 screens. `DataTable`, `SearchBar`, `StatusBadge` used in screens 4, 5, and 6.
- **Backend:** Service interfaces prevent duplication of query logic. EF Core expressions composed in services, not repeated per controller action.
- **API client:** Single `apiClient.ts` instance — all service files use it.

### DC4 — KISS

- Standard layered architecture (Controllers → Services → EF Core). No DDD, no CQRS, no event sourcing — per PLATFORM.md C7.
- MUI components used as-is with theme customization. Custom components only where MUI lacks the pattern (SearchableDropdown, CountdownText).
- No state management library (no Redux, no Zustand). React Query or SWR for server state; component state for UI state. Sufficient for this app's complexity.

### DC5 — YAGNI

Every planned component traces to a SPEC.md requirement:

| Component | Requirement(s) |
|-----------|---------------|
| WelcomePage | F1 |
| SignInPage | F2, F3, F4, F5, F19 |
| ConfirmationPage | F9 |
| DashboardPage | F11 |
| HistoricalLogPage | F13, F14 |
| ContactsPage | F15, F16, F17 |
| NotificationService | F7, F20 |
| Rate Limiter | F10, F6 (security) |
| Auth handlers | F10, F18 |

No components are planned that don't map to a spec requirement.

### DC6 — Separation of Concerns

| Layer | Responsibility | Does NOT do |
|-------|---------------|-------------|
| React pages | Presentation, user interaction, routing | Business logic, direct data access |
| API controllers | HTTP routing, model binding, status codes | Business logic, database queries |
| Services | Business logic, validation, notification dispatch | HTTP concerns, direct DB queries (uses DbContext) |
| EF Core DbContext | Data access, entity mapping, migrations | Business logic, HTTP concerns |
| Bicep modules | Infrastructure provisioning | Application code, data logic |

### DC7 — Encapsulation

- Controllers depend on `IVisitorService`, `IContactService` — not `AppDbContext` directly
- React services (`visitorService.ts`, etc.) encapsulate API calls. Pages don't use `apiClient` directly.
- `INotificationService` hides email implementation details from the visitor service

### DC8 — Loose Coupling

- Frontend and backend communicate only via REST API contract — no shared code
- Email notification behind interface — swappable without changing consumers
- Each React page is independently renderable; no cross-page state dependencies
- SWA auth is handled by infrastructure (SWA + config), not application code

### DC9 — Single Source of Truth

| Data/Config | Authority |
|-------------|-----------|
| Visitor records | MySQL `Visitors` table |
| Contact records | MySQL `Contacts` table |
| Purpose list | MySQL `Purposes` table (seeded) |
| User identity | SWA `/.auth/me` (frontend), `X-MS-CLIENT-PRINCIPAL` header (backend) |
| Auth roles | `staticwebapp.config.json` route rules + controller `[Authorize]` attributes |
| App configuration | `appsettings.json` + App Service configuration (Key Vault) |
| Design tokens | `seaboardTheme.ts` — single file, all components reference it |

---

## Data Model

### Entity Relationship Diagram

```
┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│     Purposes     │       │     Visitors      │       │     Contacts     │
├──────────────────┤       ├──────────────────┤       ├──────────────────┤
│ Id (PK, int)     │◄──────│ PurposeId (FK)   │       │ Id (PK, int)     │
│ Name (varchar50) │       │ HostContactId(FK)│──────►│ FullName         │
└──────────────────┘       │ Id (PK, int)     │       │ Email            │
                           │ FirstName        │       │ Phone            │
                           │ LastName         │       │ Department       │
                           │ Company          │       │ IsActive (bool)  │
                           │ SignInDate (date) │       │ CreatedAt        │
                           │ SignInTime (time) │       │ UpdatedAt        │
                           │ NotificationStatus│       └──────────────────┘
                           │ CreatedAt         │
                           └──────────────────┘
```

### Entity Definitions

#### Visitors

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `Id` | `int` | PK, auto-increment | |
| `FirstName` | `varchar(100)` | NOT NULL | F2 |
| `LastName` | `varchar(100)` | NOT NULL | F2 |
| `Company` | `varchar(200)` | NOT NULL | F2 |
| `PurposeId` | `int` | FK → Purposes.Id, NOT NULL | F2 |
| `HostContactId` | `int` | FK → Contacts.Id, NOT NULL | F2, F4 |
| `SignInDate` | `date` | NOT NULL | F3 — auto-populated server-side |
| `SignInTime` | `time` | NOT NULL | F3 — auto-populated server-side |
| `NotificationStatus` | `varchar(20)` | NOT NULL, DEFAULT 'Pending' | Values: Pending, Sent, Failed |
| `CreatedAt` | `datetime` | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Audit |

**Indexes:**
- `IX_Visitors_SignInDate` on `SignInDate` — optimizes today's log and date-range queries
- `IX_Visitors_HostContactId` on `HostContactId` — optimizes joins for host lookup

#### Contacts

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `Id` | `int` | PK, auto-increment | |
| `FullName` | `varchar(200)` | NOT NULL | F16 |
| `Email` | `varchar(254)` | NOT NULL, UNIQUE | F16 — used for notifications |
| `Phone` | `varchar(20)` | NOT NULL | F16 |
| `Department` | `varchar(100)` | NULL | F16 — optional |
| `IsActive` | `tinyint(1)` | NOT NULL, DEFAULT 1 | F17 — inactive hidden from kiosk |
| `CreatedAt` | `datetime` | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Audit |
| `UpdatedAt` | `datetime` | NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE | Audit |

**Indexes:**
- `IX_Contacts_IsActive` on `IsActive` — optimizes kiosk active-only query
- `UQ_Contacts_Email` unique on `Email` — prevents duplicates

#### Purposes

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `Id` | `int` | PK, auto-increment | |
| `Name` | `varchar(50)` | NOT NULL, UNIQUE | F2 |

**Reference data (seeded):**

| Id | Name |
|----|------|
| 1 | Meeting |
| 2 | Delivery |
| 3 | Contractor |
| 4 | Audit / Inspection |
| 5 | Tour |
| 6 | Other |

---

## Seed Data Strategy

Seed data is loaded via EF Core's `HasData()` method in the `OnModelCreating` override. This ensures seed data is part of the code-first migration and applied automatically on `dotnet ef database update`.

**What is seeded:**
1. **Purposes table** — all 6 purpose values (Meeting, Delivery, Contractor, Audit/Inspection, Tour, Other)
2. **Contacts table** — 4 sample contacts for development/testing (matching PROTOTYPE.md sample data: S. Martinez, M. Chen, T. Wilson, B. Adams)

**Production behavior:** Seed data is idempotent. The initial migration creates the rows. Subsequent migrations do not duplicate them. Production admins manage contacts via the Contact Repository UI (Screen 6).

---

## Infrastructure

> *Section authored by 🏗️ Platform Engineer*

### Azure Resources

| Resource | Name Pattern | SKU / Tier | Purpose |
|----------|-------------|------------|---------|
| Resource Group | `rg-guymon-visitor-{env}` | — | Container for all resources |
| Static Web App | `swa-guymon-visitor-{env}` | Free (dev) / Standard (prod) | React SPA + built-in auth |
| App Service Plan | `plan-guymon-visitor-{env}` | B1 Linux | Compute for API |
| App Service | `app-guymon-visitor-{env}` | .NET 8, Linux | REST API |
| MySQL Flexible Server | `mysql-guymon-visitor-{env}` | Burstable B1ms (1 vCore, 2 GB) | Data persistence |
| MySQL Database | `guymon_visitor` | — | Application database |
| Application Insights | `appi-guymon-visitor-{env}` | — | Monitoring + logging |
| Log Analytics Workspace | `log-guymon-visitor-{env}` | PerGB2018 | Log storage |
| Key Vault | `kv-guymon-visitor-{env}` | Standard | Secrets (connection string, email creds) |

### Environment Matrix

| Environment | Trigger | Purpose |
|-------------|---------|---------|
| `dev` | Push to `main` | Development and integration testing |
| `prod` | Manual approval | Production deployment |

### Key Bicep Settings

- All resources in `South Central US` region (closest to Guymon, OK)
- HTTPS enforced on App Service (`httpsOnly: true`)
- TLS 1.2 minimum on App Service and MySQL
- MySQL SSL enforcement enabled
- App Service managed identity for Key Vault access
- Diagnostic settings on App Service, MySQL, and SWA → Log Analytics

---

## Security

### SC1 — Security First

Security was a primary driver in architecture decisions:
- Kiosk flow is explicitly anonymous with rate limiting — not an afterthought
- Auth handlers (`SwaAuthHandler`/`DevAuthHandler`) are scaffolded in the first implementation milestone
- Input validation on all endpoints from the start

### SC2 — Observability

- **Structured logging:** Application Insights SDK in .NET API. Correlation IDs on all requests.
- **Health check:** `GET /api/health` endpoint returning `200 OK` with DB connectivity check.
- **Frontend:** Browser errors reported to Application Insights via JavaScript SDK.
- **Monitoring:** Log Analytics workspace collects all resource diagnostics.
- **Alerts:** Configurable alert rules for 5xx error rate and response latency.

### SC3 — Separation of Duties

- Frontend (SWA) and backend (App Service) are separate Azure resources with independent deployment
- Database accessed only by App Service managed identity — frontend never connects to MySQL
- SWA handles authentication — backend validates the identity header but doesn't issue tokens

### SC4 — Least Privilege

- App Service managed identity has Key Vault `Secret Get` permission only — not `Set` or `Delete`
- MySQL user for the application has `SELECT, INSERT, UPDATE` on the application database — no `DROP`, `ALTER`, or administrative privileges (migrations run as a separate admin connection)
- SWA route rules restrict authenticated routes — defense at the infrastructure layer before application code

### SC5 — Zero Trust

- Authentication via SWA built-in auth (Entra ID). Backend validates `X-MS-CLIENT-PRINCIPAL` header on every request to authenticated endpoints — per `identity-auth/SKILL.md` `SwaAuthHandler` template.
- Kiosk endpoints are explicitly marked anonymous with rate limiting — not implicitly open.
- Local dev uses `DevAuthHandler` for Swagger access; SWA CLI emulates full auth for the frontend.

### SC6 — Ownership

See Component Design section above. Each component has a clear owner:
- Frontend: ⚡ Developer
- Backend API: ⚡ Developer
- Infrastructure: 🏗️ Platform Engineer
- Tests: 🧪 Tester

### SC7 — Defense in Depth

| Layer | Control |
|-------|---------|
| Network | SWA CDN → App Service linked backend (SWA proxy). MySQL private access. |
| Identity | Entra ID authentication via SWA. Role-based authorization on controllers. |
| Application | Input validation, rate limiting, parameterized queries (EF Core). |
| Data | MySQL SSL in transit. Encrypted at rest (Azure platform default). Connection string in Key Vault. |
| Operations | Application Insights logging. Diagnostic settings on all resources. |

### SC8 — Secure by Design

Security tasks are sequenced early in implementation:
- **Milestone 1:** Project scaffold includes auth handlers, rate limiting middleware, and `staticwebapp.config.json`
- **Milestone 2:** Data access layer with parameterized queries (EF Core) — never raw SQL
- Security is not a "polish" phase — it's built into the foundation

### SC9 — Least Exposure

- Only SWA has a public endpoint. App Service is accessed only via SWA linked backend — not directly exposed.
- MySQL is not publicly accessible — App Service connects via Azure internal networking.
- API endpoints are explicit — no wildcard routes. Only 10 defined endpoints exist.
- Swagger UI is development-only (`IsDevelopment()` gate).

### SC10 — Identity

- **Identity provider:** Entra ID (Azure AD) — per PLATFORM.md
- **Auth flow:** SWA built-in authentication (`/.auth/login/aad`)
- **Backend validation:** `SwaAuthHandler` decodes `X-MS-CLIENT-PRINCIPAL` header → `ClaimsPrincipal`
- **Managed identities:** App Service managed identity for Key Vault and MySQL access
- **Templates:** Per `identity-auth/SKILL.md` — `SwaAuthHandler.cs`, `DevAuthHandler.cs`, `swaAuth.ts`, `UserProvider.tsx`

### SC11 — Auditability

- **Visitor sign-ins:** Every record includes `CreatedAt` timestamp and `NotificationStatus`
- **Contact changes:** `CreatedAt` and `UpdatedAt` timestamps on all contact records
- **API logging:** Application Insights captures all HTTP requests with status codes, duration, and user identity (for authenticated requests)
- **Retention:** Application Insights default 90-day retention. MySQL data retained per 3-year policy (PLATFORM.md C11).

### SC12 — Fail Securely

- Auth failures return 401 (SWA redirect to login) — never a partial view of protected data
- API errors return structured JSON responses with generic messages — no stack traces or internal details in production
- Notification failures are logged but don't fail the visitor sign-in — degraded but functional
- Rate limit exceeded returns 429 with a `Retry-After` header

### SC13 — Data Protection

- **In transit:** TLS 1.2 minimum on all connections (SWA, App Service, MySQL)
- **At rest:** MySQL encrypted at rest (Azure platform default)
- **Secrets:** Connection strings and email credentials stored in Key Vault — referenced via App Service configuration, not in code
- **PII handling:** Visitor names and contact emails are business-required. No SSNs or financial data. Application Insights configured to exclude request bodies from logging.

### SC14 — Automation

- **IaC:** Bicep templates for all infrastructure — no portal click-ops
- **Migrations:** EF Core code-first migrations applied via CI/CD pipeline
- **Tests:** Automated test suite includes auth validation tests (authenticated endpoint returns 401 without identity)
- **Deployment:** Git-based deployment only — SWA auto-deploys from GitHub, App Service deploys via GitHub Actions

### SC15 — App Security

- **Input validation:** All `POST`/`PUT` request DTOs validated with data annotations (`[Required]`, `[MaxLength]`, `[EmailAddress]`). Frontend validates before submit (F19). Backend re-validates — never trusts client.
- **Parameterized queries:** EF Core exclusively — never raw SQL string concatenation
- **CSRF:** SWA cookie-based auth includes SameSite cookie attributes. API is REST (JSON) — no form-based CSRF vector.
- **Auth per endpoint:** Every controller action explicitly annotated — `[AllowAnonymous]` for kiosk, `[Authorize(Roles = "Admin")]` for admin, `[Authorize(Roles = "Receptionist,Admin")]` for dashboard.

---

## Testing Strategy

### Framework Selection

| Stack | Level | Framework | Purpose |
|-------|-------|-----------|---------|
| React | Unit/Component | Vitest + React Testing Library | Component rendering, hooks, user interactions |
| .NET | Unit | xUnit + NSubstitute | Service logic, controller behavior (isolated) |
| .NET | Integration | xUnit + WebApplicationFactory | API endpoints with MySQL test database |
| Cross-stack | E2E | Playwright | Critical user journeys |

### Coverage Targets

| Scope | Target |
|-------|--------|
| Functional requirements (F1–F20) | ≥ 1 test per requirement |
| API endpoints | Happy path + primary error case per endpoint |
| Service business logic | All branching paths |
| React components | Render + key interaction per component |
| User journeys (E2E) | UJ1 (kiosk sign-in), UJ3 (receptionist view), UJ5 (contact management) |

### Requirement Traceability

| Requirement | Test Type | Test Description |
|-------------|-----------|------------------|
| F1 | Component | WelcomePage renders logo and Sign In button |
| F2 | Component + API | SignInPage renders all fields; POST validates required |
| F3 | Component | Date/time display is read-only and auto-populated |
| F4 | API | GET /api/contacts/active returns only active contacts |
| F5 | Component | SearchableDropdown filters on keystroke |
| F6 | Integration | POST /api/visitors persists record to DB |
| F7 | Unit | NotificationService sends email on sign-in |
| F9 | Component | ConfirmationPage shows countdown and auto-navigates |
| F10 | Integration | POST /api/visitors succeeds without auth header |
| F11 | Integration + Component | GET /api/visitors/today returns today's records; DashboardPage renders table |
| F13 | Integration | GET /api/visitors with date filters returns correct subset |
| F14 | Integration | GET /api/visitors/export returns CSV content |
| F15 | Integration | Contacts CRUD endpoints work correctly |
| F17 | Integration | Deactivated contact excluded from GET /api/contacts/active |
| F18 | Integration | Authenticated endpoints return 401 without identity |
| F19 | Component + Integration | Validation errors shown on empty submit; API rejects invalid payload |
| F20 | Unit | Notification email uses correct template |

### Test Structure

```
# Frontend
src/
├── __tests__/
│   ├── pages/
│   │   ├── WelcomePage.test.tsx
│   │   ├── SignInPage.test.tsx
│   │   ├── ConfirmationPage.test.tsx
│   │   ├── DashboardPage.test.tsx
│   │   ├── HistoricalLogPage.test.tsx
│   │   └── ContactsPage.test.tsx
│   └── components/
│       ├── SearchableDropdown.test.tsx
│       ├── DataTable.test.tsx
│       └── CountdownText.test.tsx

# Backend
tests/
└── GuymonVisitorApi.Tests/
    ├── Services/
    │   ├── VisitorServiceTests.cs
    │   ├── ContactServiceTests.cs
    │   └── NotificationServiceTests.cs
    ├── Controllers/
    │   ├── VisitorsControllerTests.cs
    │   ├── ContactsControllerTests.cs
    │   └── PurposesControllerTests.cs
    └── Integration/
        ├── VisitorEndpointTests.cs
        ├── ContactEndpointTests.cs
        └── AuthTests.cs

# E2E
e2e/
├── kiosk-signin.spec.ts          # UJ1: Welcome → Sign-In → Confirmation → auto-return
├── receptionist-dashboard.spec.ts # UJ3: Login → Dashboard → view today's visitors
└── contact-management.spec.ts    # UJ5: Login → Contacts → add/edit/deactivate
```

---

## Deployment

### Pipeline Overview

| Environment | Source | Trigger | Approval |
|-------------|--------|---------|----------|
| `dev` | `main` branch | Push | Automatic |
| `prod` | `main` branch | Manual | Required |

### Deployment Steps

1. **Build frontend:** `npm run build` → produces `dist/` folder
2. **Build backend:** `dotnet publish -c Release` → produces API artifacts
3. **Run tests:** Vitest + xUnit — all must pass (gate)
4. **Deploy SWA:** GitHub Actions → Azure Static Web Apps deployment
5. **Deploy API:** GitHub Actions → Azure App Service deployment
6. **Run migrations:** `dotnet ef database update` against target MySQL
7. **Smoke test:** Health check endpoint returns 200

### Local Development

Three-process stack (PLATFORM.md C13):

| # | Process | Command | Port |
|---|---------|---------|------|
| 1 | .NET API | `dotnet run --launch-profile http` | 5296 |
| 2 | Vite Dev Server | `npm run dev` | 5173 |
| 3 | SWA CLI | `npm run swa` | 4280 |

User accesses `http://localhost:4280`. SWA CLI proxies to Vite (frontend) and .NET (API).

---

## Risks & Mitigations

| # | Risk | Probability | Impact | Mitigation |
|---|------|-------------|--------|------------|
| R1 | iPad Safari CSS compatibility issues | Medium | Medium | Use MUI components (well-tested cross-browser). Test on actual iPad during development. Avoid CSS features with poor Safari support. |
| R2 | MySQL Flexible Server cold start latency | Low | Low | B1ms tier keeps server warm. Health check probes prevent sleep. |
| R3 | Email notification delivery failure | Medium | Low | Non-blocking design — sign-in succeeds regardless. Status tracked in DB. Admin can see failed notifications in dashboard. |
| R4 | Kiosk abuse / spam submissions | Low | Medium | Rate limiting (10/min per IP). Input validation. No sensitive data exposed on kiosk. |
| R5 | SWA built-in auth role mapping | Low | Medium | Roles configured in SWA Entra ID app registration. Test role claims in dev with SWA CLI mock. |
| R6 | 3-year data volume growth | Low | Low | 220K rows over 3 years well within MySQL B1ms capacity. Add index-based pagination for historical queries. |

---

## Decision Log

| # | Decision | Alternatives Considered | Rationale |
|---|----------|------------------------|-----------|
| D1 | MUI component library | Headless UI, Chakra, custom components | MUI aligns with Seaboard design system (Material Icons, theming). Reduces custom component work. |
| D2 | Minimal API (ASP.NET Core) | Controller-based API | Lighter boilerplate for a small API surface (10 endpoints). Still supports Swagger, DI, and middleware. |
| D3 | Pomelo MySQL provider (EF Core) | Oracle MySQL provider, Dapper | Pomelo is the community-standard EF Core provider for MySQL. Full migration support. |
| D4 | Microsoft Graph for email | SMTP, SendGrid | Organization already uses Microsoft 365. Graph API integrates with existing mail infrastructure. SMTP as fallback if Graph permissions are complex. |
| D5 | No client-side state library | Redux, Zustand, Jotai | App state is server-driven (visitor lists, contacts). React hooks + service layer is sufficient. No complex client-side state transitions. |
| D6 | Server-side date/time | Client-side date/time | Prevents clock skew on kiosk iPad. Server is the single source of truth for sign-in timestamp. |
| D7 | Fixed-window rate limiting | Sliding window, token bucket | Simplest option for the requirement. .NET 8 built-in. 10 req/min per IP is sufficient for a single kiosk. |
| D8 | CSV export via streaming | Generate file + download | Streaming avoids memory pressure for large exports. Backend writes CSV directly to the response stream. |

---

## Applicable Standards & Skills

| Skill | Path | Applies To |
|-------|------|------------|
| React Standards | `react-standards/SKILL.md` | Frontend project structure, SWA config, component patterns |
| .NET Standards | `dotnet-standards/SKILL.md` | Backend structure, Swagger, API patterns |
| Azure Standards | `azure-standards/SKILL.md` | Bicep modules, App Service config, SWA provisioning |
| Testing Standards | `testing-standards/SKILL.md` | Test framework selection, coverage targets, traceability |
| Identity & Auth | `identity-auth/SKILL.md` | SWA auth, auth handlers, UserProvider, apiClient |
| Security Architecture | `security-architecture/SKILL.md` | SC1–SC15 compliance, defense in depth |
| Design Principles | `design-principles/SKILL.md` | DC1–DC9 compliance, KISS, YAGNI |
| Design System | `design-system/SKILL.md` | MUI theme, color tokens, typography, accessibility |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-09 | ⚡ Developer | Initial plan — architecture, component design, data model, security, testing strategy |
| 2026-04-09 | 🏗️ Platform Engineer | Infrastructure section — Bicep resources, SKUs, environment matrix |
