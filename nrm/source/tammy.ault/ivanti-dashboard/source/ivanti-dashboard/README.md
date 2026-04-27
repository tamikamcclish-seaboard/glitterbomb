# Ivanti IT Leadership Dashboard

The Ivanti IT Leadership Dashboard is a standalone application that provides IT leadership with a consolidated, at-a-glance view of **Severity 1 incidents** and **problem management tickets** from Ivanti. Data is refreshed daily and presented as a Monday morning snapshot — leadership reviews the dashboard each Monday to assess the current state of critical incidents and open problems. The dashboard displays key fields (title, description, status, owner) for each ticket and is designed for rapid consumption without requiring Ivanti login or report navigation.

---

## Architecture Overview

```
┌──────────────────────────────────────────────────┐
│           Azure Static Web App (SWA)             │
│  React frontend + Entra ID auth + reverse proxy  │
│              port 4280 (local)                   │
└────────────────────┬─────────────────────────────┘
                     │  /api/*
┌────────────────────▼─────────────────────────────┐
│         Azure Functions (.NET 8 Isolated)         │
│  GetDashboardData · RefreshNow · RefreshStatus    │
│  RefreshTimer (CRON: weekdays 6 AM CDT)           │
│              port 7071 (local)                    │
└──────┬───────────────────┬───────────────────────┘
       │                   │
┌──────▼──────┐    ┌───────▼────────┐    ┌─────────────────┐
│ Azure Blob  │    │  Azure Key     │    │  Ivanti Neurons  │
│  Storage    │    │   Vault        │    │   REST API       │
│ (JSON cache)│    │ (API creds)    │    │  (OData)         │
└─────────────┘    └────────────────┘    └─────────────────┘
```

---

## Repository Structure

```
source/ivanti-dashboard/
├── start-dev.ps1                          # launches all local services
├── frontend/                              # React SPA (Vite + MUI + TypeScript)
│   ├── src/
│   │   ├── App.tsx                        # single-route dashboard
│   │   ├── components/                    # SummaryCard, DataTable, StatusBadge, etc.
│   │   ├── hooks/                         # useDashboardData, useRefresh, useRefreshStatus
│   │   ├── services/                      # API client layer
│   │   └── types/                         # TypeScript interfaces
│   ├── package.json
│   ├── vite.config.ts
│   └── staticwebapp.config.json           # SWA route rules + Entra ID auth
├── backend/
│   ├── IvantiDashboard.Functions/         # Azure Functions v4 (.NET 8 Isolated)
│   │   ├── Functions/                     # HTTP + Timer trigger functions
│   │   ├── Services/                      # IvantiApiClient, BlobCacheService, CredentialService
│   │   ├── Models/                        # Incident, Problem, DashboardData DTOs
│   │   ├── Auth/                          # SWA auth handler + dev auth handler
│   │   └── local.settings.json            # local dev configuration
│   └── IvantiDashboard.Functions.Tests/   # xUnit tests
├── infra/                                 # Bicep IaC templates
│   ├── main.bicep                         # orchestrator
│   ├── main.bicepparam                    # production parameters
│   └── modules/                           # SWA, Functions, Storage, Key Vault, App Insights
```

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | ≥ 20 | [nodejs.org](https://nodejs.org/) |
| .NET SDK | 8.0 | [dot.net](https://dot.net/download) |
| Azure Functions Core Tools | v4 | `npm i -g azure-functions-core-tools@4` |
| SWA CLI | ≥ 2.0 | included as devDependency; or `npm i -g @azure/static-web-apps-cli` |
| Azure CLI | latest | [aka.ms/installazurecli](https://aka.ms/installazurecli) |

---

## Setup

**Backend:**

```powershell
cd source/ivanti-dashboard/backend
dotnet restore
dotnet build
```

**Frontend:**

```powershell
cd source/ivanti-dashboard/frontend
npm install
```

---

## Running Locally

The easiest way to start all services is the launcher script:

```powershell
cd source/ivanti-dashboard
.\start-dev.ps1
```

This starts three processes:

| Process | Port | Purpose |
|---------|------|---------|
| Azure Functions (`func start`) | 7071 | Backend API |
| Vite Dev Server | 5173 | Frontend with HMR |
| SWA CLI | 4280 | Auth emulation + reverse proxy |

Access the dashboard at **http://localhost:4280**.

Press `Ctrl+C` to stop all services.

> **Note:** Always access the app through port 4280 (SWA CLI). Port 5173 serves the frontend directly but does not proxy API calls or emulate auth.

---

## Testing

**Backend tests** (xUnit):

```powershell
cd source/ivanti-dashboard/backend
dotnet test
```

**Frontend tests** (Vitest + React Testing Library):

```powershell
cd source/ivanti-dashboard/frontend
npm run test
```

All tests must pass before pushing changes.

---

## Environment Configuration

### local.settings.json

Located at `backend/IvantiDashboard.Functions/local.settings.json`:

| Key | Purpose |
|-----|---------|
| `AzureWebJobsStorage` | Storage connection for Functions runtime and blob cache. Set to `UseDevelopmentStorage=true` for local Azurite. |
| `FUNCTIONS_WORKER_RUNTIME` | Must be `dotnet-isolated` |
| `Ivanti:BaseUrl` | Base URL of the Ivanti Neurons API instance |
| `KeyVault:VaultUri` | URI of the Azure Key Vault containing Ivanti API credentials |

### Azure Key Vault Secrets (Production)

| Secret Name | Purpose |
|-------------|---------|
| `ivanti-base-url` | Ivanti Neurons API base URL |
| `ivanti-api-key` | Ivanti API key or token |
| `ivanti-auth-type` | Authentication type: `apikey`, `oauth`, or `basic` |

These are populated manually by the System Administrator after infrastructure deployment. The Bicep templates create the Key Vault but do not populate secret values.

---

## Deployment

Infrastructure is defined as Bicep templates in `infra/`.

**Deploy all Azure resources:**

```powershell
az deployment group create `
  --resource-group rg-ivanti-dashboard-prod `
  --template-file infra/main.bicep `
  --parameters infra/main.bicepparam
```

**Post-deploy manual steps:**

1. Populate Key Vault secrets (`ivanti-api-key`, `ivanti-base-url`, `ivanti-api-secret`)
2. Create Entra ID app registration for SWA authentication
3. Create Entra ID security group `SG-IvantiDashboard-Users` and add IT Leadership members
4. Map security group to SWA custom role `it-leadership` in the app registration
5. Deploy frontend code to SWA and backend code to Function App

See [DEPLOYMENT.md](../../deliverables/docs/DEPLOYMENT.md) for detailed step-by-step instructions.

---

## Contributing

- Create a feature branch from `main`
- Run both backend and frontend tests before pushing
- Documentation updates should accompany any structural or configuration changes
- Release and deployment are managed by the Release Manager

---

## Troubleshooting

| Issue | Resolution |
|-------|------------|
| `func start` fails with "Azure Functions Core Tools not found" | Install via `npm i -g azure-functions-core-tools@4` |
| Port 7071 already in use | Stop any running Functions host or change the port in `start-dev.ps1` |
| SWA CLI fails to start | Ensure both Functions (7071) and Vite (5173) are running before SWA CLI starts. The launcher script handles this automatically. |
| 503 on first load | Expected — no cached data exists until the first refresh runs. Use the Refresh button or wait for the scheduled timer. |
| Key Vault errors locally | Ensure you are signed in to Azure CLI (`az login`) — `DefaultAzureCredential` uses your CLI session for local Key Vault access. |

---

## Related Documentation

- [SPEC.md](../../deliverables/SPEC.md) — requirements and domain context
- [PLAN.md](../../deliverables/PLAN.md) — architecture and implementation plan
- [PLATFORM.md](../../deliverables/PLATFORM.md) — platform classification
- [DEPLOYMENT.md](../../deliverables/docs/DEPLOYMENT.md) — detailed deployment guide
