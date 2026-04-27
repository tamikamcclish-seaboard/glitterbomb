# StarLog — Setup, Run & Deploy Guide

## Overview

StarLog is an internal time tracking application for Seaboard Foods IT resources to log project hours weekly. Resources enter time against projects, tasks, and non-project categories (PTO, incidents, training, etc.). Managers review and approve their team's submissions. Admins manage projects, tasks, users, and system settings.

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript + Vite + MUI 5 |
| Backend | .NET 8 Web API + EF Core 8 |
| Functions | Azure Functions v4 (email reminders) |
| Hosting | Azure Static Web Apps + App Service |
| Database | Azure SQL Database |
| Auth | SWA Built-in Auth with Entra ID |
| Observability | Application Insights + Serilog |

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 20+ |
| .NET SDK | 8.0+ |
| Azure CLI | Latest |
| SWA CLI | 2.0+ (`npm i -g @azure/static-web-apps-cli`) |
| SQL Server | LocalDB or Azure SQL for local dev |

---

## Project Structure

```
source/starlog/
├── frontend/                # React 18 + TypeScript + Vite + MUI 5
│   ├── src/
│   │   ├── api/             # Axios API client modules
│   │   ├── auth/            # SWA auth helpers
│   │   ├── components/      # Reusable UI components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── pages/           # Route-level page components
│   │   ├── theme/           # MUI theme configuration
│   │   ├── types/           # TypeScript type definitions
│   │   ├── utils/           # Utility functions
│   │   └── __tests__/       # Vitest test suites
│   ├── package.json
│   ├── vite.config.ts
│   └── staticwebapp.config.json
├── backend/
│   ├── StarLog.Api/         # .NET 8 Web API + EF Core 8
│   │   ├── Controllers/     # 8 API controllers
│   │   ├── Services/        # Business logic layer
│   │   ├── Repositories/    # Data access layer
│   │   ├── Models/          # EF Core entity models
│   │   ├── DTOs/            # Request/response data transfer objects
│   │   ├── Validators/      # FluentValidation validators
│   │   ├── Mappings/        # Entity ↔ DTO mappings
│   │   ├── Auth/            # SWA auth + dev auth handler
│   │   ├── Middleware/      # Correlation ID, global error handler
│   │   ├── Migrations/      # EF Core migrations
│   │   └── Program.cs       # App startup and DI configuration
│   └── StarLog.Api.Tests/   # xUnit test project
├── functions/
│   └── StarLog.Functions/   # Azure Functions v4 (email reminders)
├── infra/                   # Bicep IaC modules
│   ├── main.bicep
│   ├── modules/             # appservice, swa, sql, keyvault, etc.
│   └── parameters/          # dev, staging, prod parameter files
├── swa-cli.config.json      # SWA CLI configuration
└── start-dev.ps1            # Full-stack dev startup script
```

---

## Local Development

### 1. Backend Only

```powershell
cd source/starlog/backend/StarLog.Api
dotnet run
```

API runs on **http://localhost:5296**. Swagger UI available at http://localhost:5296/swagger.

### 2. Frontend Only

```powershell
cd source/starlog/frontend
npm install
npm run dev
```

Vite dev server runs on **http://localhost:5173**.

### 3. Full Stack (SWA CLI)

```powershell
cd source/starlog
swa start
```

Runs the full stack on **http://localhost:4280** with:
- Frontend proxied from Vite dev server
- Backend API proxied from .NET
- SWA CLI emulated authentication

### 4. Using the Start Script

```powershell
cd source/starlog
./start-dev.ps1
```

---

## Database

StarLog uses **Azure SQL Database** with EF Core 8 (Code First migrations).

### Connection String

Set in `appsettings.json` or `appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "StarLogDb": "Server=localhost;Database=StarLog;Trusted_Connection=true;TrustServerCertificate=true;"
  }
}
```

### Run Migrations

```powershell
cd source/starlog/backend/StarLog.Api
dotnet ef database update
```

### Create a New Migration

```powershell
dotnet ef migrations add <MigrationName>
```

---

## Authentication

StarLog uses **SWA Built-in Auth** with **Microsoft Entra ID** as the identity provider.

| Environment | Mechanism |
|-------------|-----------|
| Production | SWA Built-in Auth — `X-MS-CLIENT-PRINCIPAL` header injected by Azure |
| Local Dev | SWA CLI emulated auth — fake identity via `/.auth/login/aad` |

### Roles

| Role | Access Level |
|------|-------------|
| Resource | Own time entries, personal dashboard, basic reports |
| Manager | Direct reports' entries, team dashboard, approve/reject |
| Admin | Full access — all users, projects, tasks, settings, reports |

### Authorization Policies

The API enforces three policies:
- **RequireResource** — Any authenticated user (Resource, Manager, or Admin)
- **RequireManager** — Manager or Admin role
- **RequireAdmin** — Admin role only

---

## Configuration

### appsettings.json

| Key | Description |
|-----|-------------|
| `ConnectionStrings:StarLogDb` | Azure SQL connection string |
| `GraphApi:TenantId` | Entra ID tenant for Graph API (user sync) |
| `GraphApi:ClientId` | App registration client ID |
| `GraphApi:ClientSecret` | App registration client secret |
| `Cors:AllowedOrigins` | Allowed CORS origins array |
| `ApplicationInsights:ConnectionString` | App Insights connection string |
| `Serilog` | Structured logging configuration |

### Frontend Environment

The frontend connects to the API via SWA's `/api` proxy in production. In local dev with `swa start`, the proxy is configured in `swa-cli.config.json`.

---

## Testing

### Backend Tests (xUnit)

```powershell
cd source/starlog/backend/StarLog.Api.Tests
dotnet test
```

- **163+ tests** covering services, mappings, middleware, and auth
- Test framework: xUnit + Moq + FluentAssertions

### Frontend Tests (Vitest)

```powershell
cd source/starlog/frontend
npx vitest run
```

- **171+ tests** covering components, hooks, API clients, and utilities
- Test framework: Vitest + React Testing Library + jest-dom

### Run Tests with Verbose Output

```powershell
# Backend
dotnet test --verbosity normal

# Frontend
npx vitest run --reporter=verbose
```

---

## Deployment

StarLog infrastructure is defined as **Bicep IaC** in the `infra/` folder.

### Infrastructure Modules

| Module | Resource |
|--------|----------|
| `swa.bicep` | Azure Static Web App (frontend + auth) |
| `appservice.bicep` | App Service (backend API) |
| `sql.bicep` | Azure SQL Database |
| `keyvault.bicep` | Key Vault (secrets management) |
| `functions.bicep` | Azure Functions (email reminders) |
| `appinsights.bicep` | Application Insights (observability) |

### Deploy to Azure

```powershell
# Deploy to dev environment
az deployment group create \
  --resource-group rg-starlog-dev \
  --template-file infra/main.bicep \
  --parameters infra/parameters/dev.bicepparam

# Deploy to staging
az deployment group create \
  --resource-group rg-starlog-staging \
  --template-file infra/main.bicep \
  --parameters infra/parameters/staging.bicepparam

# Deploy to production
az deployment group create \
  --resource-group rg-starlog-prod \
  --template-file infra/main.bicep \
  --parameters infra/parameters/prod.bicepparam
```

### Parameter Files

| Environment | File |
|-------------|------|
| Development | `infra/parameters/dev.bicepparam` |
| Staging | `infra/parameters/staging.bicepparam` |
| Production | `infra/parameters/prod.bicepparam` |

---

## Key Dependencies

### Backend (.NET 8)

| Package | Purpose |
|---------|---------|
| Entity Framework Core 8 | ORM + migrations |
| FluentValidation | Request validation |
| Serilog | Structured logging |
| QuestPDF | PDF export (Community license) |
| Microsoft.Graph | Entra ID user sync |
| Application Insights | Telemetry |

### Frontend (React 18)

| Package | Purpose |
|---------|---------|
| MUI 5 (`@mui/material`) | Component library |
| Axios | HTTP client |
| React Router 6 | Client-side routing |
| Recharts | Dashboard charts |
| Vite 5 | Build tool + dev server |
| Vitest 2 | Test runner |
| React Testing Library | Component testing |
