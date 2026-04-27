# PLAN ΓÇö Farm Purchase Request System

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Contributors:** ΓÜí Developer, ≡ƒÅù∩╕Å Platform Engineer, ≡ƒÄ¿ Designer, ≡ƒº¬ Tester

---

## Architecture Overview

A standard three-tier web application with a React SPA frontend, .NET 8 REST API backend, and SQL Server database (LocalDB for development, Azure SQL for production).

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé                    Azure SWA                         Γöé
Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  Γöé
Γöé  Γöé  React + TypeScript (Vite)                     Γöé  Γöé
Γöé  Γöé  /.auth/* ΓåÆ SWA built-in auth (Entra ID)       Γöé  Γöé
Γöé  Γöé  /api/*  ΓåÆ proxied to App Service              Γöé  Γöé
Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
                       Γöé HTTPS /api/*
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé              Azure App Service (.NET 8)              Γöé
Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  Γöé
Γöé  Γöé  REST API (Minimal API)                        Γöé  Γöé
Γöé  Γöé  SwaAuthHandler (X-MS-CLIENT-PRINCIPAL)        Γöé  Γöé
Γöé  Γöé  Role-based authorization                      Γöé  Γöé
Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
                         Γöé SqlClient
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé          SQL Server (LocalDB dev / Azure SQL prod)   Γöé
Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  Γöé
Γöé  Γöé  catalog_items, categories, purchase_requests,  Γöé  Γöé
Γöé  Γöé  request_line_items                             Γöé  Γöé
Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

### Data Flow

1. **Browse/Search**: React ΓåÆ `GET /api/items?category=X&search=Y` ΓåÆ .NET reads MySQL ΓåÆ JSON response
2. **Add to Cart**: Client-side state only (React state) ΓÇö no API call
3. **Submit Request**: React ΓåÆ `POST /api/requests` with line items ΓåÆ .NET inserts into MySQL ΓåÆ 201 Created
4. **Catalog Management**: React ΓåÆ `POST/PUT /api/admin/items` ΓåÆ .NET validates role + writes MySQL
5. **View Requests**: React ΓåÆ `GET /api/admin/requests` ΓåÆ .NET validates role + reads MySQL

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| **Frontend** | React + TypeScript | React 18, TS 5.x | Default pro-code frontend per technology landscape |
| **Build** | Vite | 5.x | Fast dev server, HMR, standard React scaffold |
| **UI Components** | Material UI (MUI) | 5.x | Design system mandates MUI, reduces custom CSS effort |
| **HTTP Client** | Axios | 1.x | Standard API client, clean interceptor pattern |
| **Backend** | .NET 8 Minimal API | 8.0 | Default backend per platform classification |
| **ORM** | Dapper | 2.x | Lightweight, fits simple CRUD; avoids EF Core overhead for a departmental app |
| **Database** | SQL Server LocalDB (dev) / Azure SQL Serverless (prod) | ΓÇö | Same T-SQL dialect for dev and prod. LocalDB = zero infra locally. Azure SQL Serverless = auto-pause, low cost. |
| **Auth** | SWA Built-in Auth | ΓÇö | Entra ID via SWA, per identity-auth/SKILL.md |
| **IaC** | Bicep | ΓÇö | Azure infrastructure provisioning |
| **Testing (FE)** | Vitest + React Testing Library | ΓÇö | Per testing-standards/SKILL.md |
| **Testing (BE)** | xUnit + NSubstitute | ΓÇö | Per testing-standards/SKILL.md |
| **E2E** | Playwright | ΓÇö | Per testing-standards/SKILL.md |

---

## Component Design

### ΓÜí Frontend Components

Derived from PROTOTYPE.md Component Library and SPEC.md user journeys.

| Component | Purpose | SPEC Trace | Owner |
|-----------|---------|------------|-------|
| `AppShell` | Layout frame: header + side nav + content area | All UJs | ΓÜí Developer |
| `AppHeader` | Gradient header with logo, search bar, cart button, user avatar | All UJs | ΓÜí Developer |
| `SideNav` | Left accordion nav, role-aware (shop categories vs. admin) | All UJs | ΓÜí Developer |
| `CategoryGrid` | 7 category cards on the shop home page | UJ-1, FR-01 | ΓÜí Developer |
| `CategoryCard` | Individual category card with icon, name, count | UJ-1, FR-01 | ΓÜí Developer |
| `ProductGrid` | Grid of product cards for category/search results | UJ-1, FR-02 | ΓÜí Developer |
| `ProductCard` | Item card: image, name, desc, category chip, add-to-cart | UJ-1, FR-03 | ΓÜí Developer |
| `SearchBar` | Header search input, filters items by name/desc | UJ-1, FR-02 | ΓÜí Developer |
| `CartPanel` | Slide-out right panel with cart items, qty controls, submit | UJ-2, FR-03-05 | ΓÜí Developer |
| `CartItem` | Single cart row: icon, name, qty +/ΓêÆ, remove | UJ-2, FR-04 | ΓÜí Developer |
| `CatalogTable` | Admin table of all items with status, edit/deactivate | UJ-3, FR-06 | ΓÜí Developer |
| `ItemFormModal` | Add/Edit item modal with form fields | UJ-3, FR-06, FR-10 | ΓÜí Developer |
| `RequestList` | List of expandable request cards | UJ-4, FR-07 | ΓÜí Developer |
| `RequestCard` | Expandable card: submitter, date, status, line items | UJ-4, FR-07-08 | ΓÜí Developer |
| `StatusChip` | Semantic pill (Active/Inactive, Pending/Received) | UJ-3, UJ-4 | ΓÜí Developer |
| `Toast` | Slide-in notification from top-right | All UJs | ΓÜí Developer |

### ΓÜí Frontend Services & Hooks

| Module | Purpose |
|--------|---------|
| `src/auth/swaAuth.ts` | SWA auth helpers ΓÇö `getSwaUser()`, `toCurrentUser()`, `logout()` per identity-auth/SKILL.md |
| `src/auth/UserProvider.tsx` | React context providing `CurrentUser` to all components |
| `src/auth/AuthorizationContext.tsx` | Loads permissions from `/api/me/permissions`, provides `useAuthorization()` hook |
| `src/auth/Authorized.tsx` | Conditional render wrapper: `<Authorized action="manage" resource="catalog">` |
| `src/services/apiClient.ts` | Axios instance, `baseURL: ''`, full `/api/...` paths |
| `src/services/itemService.ts` | `getItems()`, `getItemsByCategory()`, `searchItems()`, `createItem()`, `updateItem()`, `toggleItemActive()` |
| `src/services/requestService.ts` | `submitRequest()`, `getRequests()`, `markReceived()` |
| `src/hooks/useCart.ts` | Cart state management: `addItem()`, `removeItem()`, `updateQty()`, `clearCart()`, `cartItems`, `totalItems` |
| `src/hooks/useToast.ts` | Toast notification state: `showToast(title, msg)`, auto-dismiss |

### ΓÜí Backend API Endpoints

| Method | Route | Auth | Role | Purpose | SPEC Trace |
|--------|-------|------|------|---------|------------|
| GET | `/api/items` | Γ£à | Any | List items, optional `?category=`, `?search=` | FR-01, FR-02 |
| GET | `/api/items/{id}` | Γ£à | Any | Get single item | FR-10 |
| GET | `/api/categories` | Γ£à | Any | List all categories | FR-01 |
| POST | `/api/requests` | Γ£à | Farm Manager | Submit purchase request with line items | FR-05, FR-11 |
| GET | `/api/admin/items` | Γ£à | Procurement | List all items (incl. inactive) | FR-06 |
| POST | `/api/admin/items` | Γ£à | Procurement | Create new item | FR-06, FR-10 |
| PUT | `/api/admin/items/{id}` | Γ£à | Procurement | Update item | FR-06 |
| PATCH | `/api/admin/items/{id}/active` | Γ£à | Procurement | Toggle active/inactive | FR-06 |
| GET | `/api/admin/requests` | Γ£à | Procurement | List all purchase requests | FR-07 |
| PATCH | `/api/admin/requests/{id}/received` | Γ£à | Procurement | Mark request as received | FR-08 |
| GET | `/api/me/permissions` | Γ£à | Any | Return current user's role and permissions | NFR-02 |

### ΓÜí Backend Services

Simple service layer (no DDD per PLATFORM.md):

| Service | Purpose |
|---------|---------|
| `ICatalogService` / `CatalogService` | Item CRUD, category listing, search/filter |
| `IRequestService` / `RequestService` | Submit request, list requests, mark received |
| `IAuthorizationProvider` / `StubAuthorizationProvider` | Pluggable auth per identity-auth/SKILL.md ΓÇö reads `roles.json` |

### ≡ƒÅù∩╕Å Infrastructure

| Resource | Bicep Module | Purpose |
|----------|-------------|---------|
| Azure Static Web App | `swa.bicep` | Hosts React frontend, SWA auth config |
| Azure App Service + Plan | `appservice.bicep` | Hosts .NET 8 API |
| Azure SQL (Serverless) | `sql.bicep` | Production database (auto-pause, pay-per-use) |
| Resource Group | `main.bicep` | Orchestrates all modules |

---

## Data Model

### ΓÜí SQL Server Schema

```sql
CREATE TABLE Categories (
    Id          INT IDENTITY(1,1) PRIMARY KEY,
    Name        NVARCHAR(100) NOT NULL UNIQUE,
    Icon        NVARCHAR(50) NOT NULL,
    SortOrder   INT NOT NULL DEFAULT 0
);

CREATE TABLE CatalogItems (
    Id          INT IDENTITY(1,1) PRIMARY KEY,
    Name        NVARCHAR(200) NOT NULL,
    Description NVARCHAR(MAX),
    CategoryId  INT NOT NULL,
    ImageUrl    NVARCHAR(500),
    IsActive    BIT NOT NULL DEFAULT 1,
    CreatedAt   DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt   DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    FOREIGN KEY (CategoryId) REFERENCES Categories(Id)
);

CREATE TABLE PurchaseRequests (
    Id              INT IDENTITY(1,1) PRIMARY KEY,
    SubmitterId     NVARCHAR(100) NOT NULL,
    SubmitterName   NVARCHAR(200) NOT NULL,
    SubmitterEmail  NVARCHAR(200) NOT NULL,
    Status          NVARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (Status IN ('pending','received')),
    SubmittedAt     DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    ReceivedAt      DATETIME2 NULL
);

CREATE TABLE RequestLineItems (
    Id          INT IDENTITY(1,1) PRIMARY KEY,
    RequestId   INT NOT NULL,
    ItemId      INT NOT NULL,
    ItemName    NVARCHAR(200) NOT NULL,
    Quantity    INT NOT NULL,
    FOREIGN KEY (RequestId) REFERENCES PurchaseRequests(Id),
    FOREIGN KEY (ItemId) REFERENCES CatalogItems(Id)
);
```

**Notes:**
- `item_name` is denormalized on `request_line_items` to preserve the name at time of request even if the catalog item is later edited.
- `submitter_id` stores the Entra ID object ID from the auth token.
- 7 seed rows for `Categories` matching the spec.
- ~16 seed rows for `CatalogItems` matching the prototype sample data.
- **Local dev**: connection string targets `(localdb)\MSSQLLocalDB` ΓÇö auto-created on first run.
- **Production**: connection string targets Azure SQL Serverless ΓÇö same T-SQL, no code changes.

---

## Security

Addressing each item from `security-architecture/SKILL.md` SC1ΓÇôSC15:

| # | Principle | How this project addresses it |
|---|-----------|-------------------------------|
| SC1 | Security First | Auth scaffolded in Milestone 1 (first tasks). No endpoints exist without auth. |
| SC2 | Observability | Structured logging via `ILogger`. Health check endpoint `/api/health`. App Insights on App Service. |
| SC3 | Separation of Duties | Frontend handles presentation. API handles logic + auth. Database accessed only via API. SWA proxy isolates App Service. |
| SC4 | Least Privilege | Farm Manager role can only browse + submit. Procurement role can manage catalog + view requests. MySQL connection uses a dedicated app user, not root. |
| SC5 | Zero Trust | SWA built-in auth validates Entra ID tokens. Backend validates `X-MS-CLIENT-PRINCIPAL` on every request via `SwaAuthHandler`. No implicit trust. See `identity-auth/SKILL.md`. |
| SC6 | Ownership | Component Design table above assigns every component to an agent. |
| SC7 | Defense in Depth | **Network**: SWA proxy, App Service not publicly exposed directly. **Identity**: Entra ID auth. **Application**: Input validation, parameterized queries. **Data**: SQL Server encrypted at rest, HTTPS in transit. |
| SC8 | Secure by Design | Auth handler + authorization scaffolded in Task 1ΓÇô3 (Milestone 1). Not deferred. |
| SC9 | Least Exposure | Only SWA endpoint is public. App Service behind SWA proxy. API routes are explicit ΓÇö no wildcard catch-alls. Admin endpoints gated by role. |
| SC10 | Identity | Entra ID via SWA built-in auth. No MSAL. `SwaAuthHandler.cs` + `DevAuthHandler.cs` per `identity-auth/SKILL.md`. |
| SC11 | Auditability | All API requests logged with correlation ID. Purchase request submissions logged with submitter identity and timestamp. |
| SC12 | Fail Securely | API returns generic error messages (no stack traces). Auth failures ΓåÆ 401. Permission failures ΓåÆ 403. Invalid input ΓåÆ 400 with validation details. |
| SC13 | Data Protection | HTTPS enforced (TLS 1.2+). SQL Server encrypted at rest (platform default). No PII in logs. No sensitive data in URLs. |
| SC14 | Automation | Bicep IaC for all resources. No portal click-ops. Automated tests include auth/authz checks. |
| SC15 | App Security | All SQL via Dapper parameterized queries ΓÇö no string concatenation. Input validation on all endpoints. CSRF handled by SWA. Role-based auth on every endpoint. |

---

## Design Compliance

Addressing each item from `design-principles/SKILL.md` DC1ΓÇôDC9:

| # | Principle | How this project addresses it |
|---|-----------|-------------------------------|
| DC1 | Policy over Preference | All tech choices from approved landscape. MUI for components per design-system. SWA auth per identity-auth. Dapper for data access. |
| DC2 | Build for Change | API versioned via route prefix (`/api/`). Config in `appsettings.json` + environment variables. Category list from database, not hardcoded. |
| DC3 | DRY | Shared `StatusChip` component. `apiClient.ts` singleton. `useCart` hook extracts cart logic. `roles.json` for config. Seed data in SQL script (one source). |
| DC4 | KISS | Minimal API (no controllers). Simple service layer (no DDD, no CQRS). Dapper for SQL (no EF complexity). Cart in React state (no server-side cart). |
| DC5 | YAGNI | Every component traces to SPEC.md. No notification system, no order history, no approval workflow, no pricing ΓÇö all explicitly out of scope. |
| DC6 | Separation of Concerns | React = presentation. .NET API = business logic + auth. MySQL = persistence. Three clean layers. |
| DC7 | Encapsulation | Services interface (`ICatalogService`, `IRequestService`) abstract data access. `apiClient.ts` abstracts HTTP. `useCart` abstracts cart state. |
| DC8 | Loose Coupling | Frontend depends only on API contract (HTTP + JSON). Backend depends on service interfaces (DI). DB schema changes don't cascade to frontend. |
| DC9 | Single Source of Truth | Categories defined once in MySQL (seeded). Auth config in `staticwebapp.config.json` + `roles.json`. Spec requirements in SPEC.md. |

---

## Testing Strategy

≡ƒº¬ Tester contributes this section per `testing-standards/SKILL.md`.

### Framework Selection

| Stack | Level | Framework |
|-------|-------|-----------|
| React frontend | Unit | Vitest + React Testing Library |
| React frontend | E2E | Playwright |
| .NET backend | Unit | xUnit + NSubstitute |
| .NET backend | Integration | xUnit + WebApplicationFactory |

### Coverage Targets

| What | Target | Priority |
|------|--------|----------|
| Every FR in SPEC.md (FR-01 through FR-11) | At least 1 test per requirement | Must have |
| Every API endpoint (11 endpoints) | Happy path + primary error cases | Must have |
| Service layer methods | All branching logic | Must have |
| React components (16 components) | Render + key interactions | Must have |
| User journeys (UJ-1 through UJ-4) | 1 E2E test per journey | Must have |
| Auth/authz (401, 403 scenarios) | Per identity-auth/SKILL.md | Must have |
| Edge cases (empty cart submit, empty search, etc.) | Boundary values | Should have |

### Test Organization

| Location | Content |
|----------|---------|
| `source/farm-purchase-request/frontend/src/__tests__/` | Frontend unit tests |
| `source/farm-purchase-request/backend/tests/FarmPurchaseRequest.Tests/` | Backend unit + integration tests |
| `source/farm-purchase-request/e2e/` | Playwright E2E tests |

### Pass Gate

All tests must pass 100% before any milestone is considered complete. Full suite re-run at pre-release. No regressions allowed.

---

## Deployment

### Local Development (Three-Process Stack)

Per `identity-auth/SKILL.md`:

| Process | Port | Command |
|---------|------|---------|
| .NET API | 5296 | `dotnet run --launch-profile http` |
| Vite Dev | 5173 | `npm run dev` |
| SWA CLI | 4280 | `npm run swa` |

User accesses **port 4280** only. SWA CLI proxies frontend + API + auth.

### Azure Deployment

| Step | Mechanism |
|------|-----------|
| Provision | Bicep via `az deployment group create` |
| Frontend deploy | SWA GitHub/DevOps integration (auto-build on push) |
| Backend deploy | App Service deployment from CI/CD pipeline |
| **Database** | SQL schema via migration script on first deploy; seed script for categories + sample items |
| Seed data | SQL seed script for categories + sample items |

---

## Risks & Mitigations

| # | Risk | Impact | Mitigation |
|---|------|--------|------------|
| R1 | LocalDB has no network access | Only usable in local dev, not shared environments | Migrate to Azure SQL Serverless for test/prod deployments. Same T-SQL, connection string change only. |
| R2 | No offline capability | Farm areas may have spotty connectivity | Out of scope for v1. Could add service worker + IndexedDB later. |
| R3 | Category changes require DB update | Adding a new category means SQL insert | Manageable at 7 categories. Admin UI could be added later. |

---

## Decision Log

| # | Decision | Rationale | Alternatives Considered |
|---|----------|-----------|------------------------|
| D1 | Dapper over EF Core | Simple CRUD, 4 tables, no complex migrations. Dapper is lightweight and lets us write clean SQL. | EF Core ΓÇö adds migration ceremony and abstraction overhead not warranted for this scope. |
| D2 | Cart in React state (not server-side) | Cart is per-session, no persistence needed (SPEC out of scope). Avoids extra API calls and DB table. | Server-side cart ΓÇö unnecessary complexity for a submit-only workflow. |
| D3 | Minimal API over Controllers | Fewer files, less ceremony. 11 endpoints fit cleanly in minimal API style. | MVC Controllers ΓÇö adds boilerplate without benefit at this scale. |
| D4 | MUI for component library | Design system mandates MUI. Accelerates development with pre-built accessible components. | Custom CSS only ΓÇö higher effort, less consistent, harder to maintain WCAG compliance. |
| D5 | Denormalized item_name on line items | Preserves historical accuracy when catalog items are renamed. | Join-only ΓÇö loses context if item names change after request submission. |
| D6 | SQL Server LocalDB for dev | Zero infrastructure, same T-SQL as Azure SQL prod. Migration is a connection string swap. | Docker MySQL, SQLite ΓÇö different SQL dialects create dev/prod parity issues. |

---

## Applicable Standards

| Skill | Governing |
|-------|-----------|
| `react-standards/SKILL.md` | Frontend project structure, component patterns, TypeScript conventions |
| `dotnet-standards/SKILL.md` | Backend API patterns, Swagger, DI, naming conventions |
| `persistence-standards/SKILL.md` | SQL Server data access patterns |
| `azure-standards/SKILL.md` | Bicep modules, resource naming, diagnostics |
| `design-system/SKILL.md` | Colors, typography, component styling, premium visual quality |
| `identity-auth/SKILL.md` | SWA auth, authorization stubs, banned patterns |
| `security-architecture/SKILL.md` | SC1ΓÇôSC15 security checklist |
| `design-principles/SKILL.md` | DC1ΓÇôDC9 design checklist |
| `testing-standards/SKILL.md` | Test frameworks, coverage, pass gate, batch rules |
