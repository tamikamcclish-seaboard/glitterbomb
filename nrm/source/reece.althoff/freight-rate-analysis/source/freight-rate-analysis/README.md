# Freight Rate Analysis

Internal tool for calculating per-customer LTL/FTL freight rates. Provides rate lookup, what-if recalculation, historical weight analysis, and admin tooling for model settings, user management, and lumper customer management.

**Stack:** React (TypeScript, Vite) + ASP.NET Core Minimal API (.NET 8) + Fabric SQL + Azure Static Web Apps

---

## Repository Structure

```
source/freight-rate-analysis/
  backend/          .NET solution (Api, Services, DataAccess, Models)
  frontend/         React SWA (Vite + TypeScript)
  fabric/           Fabric pipeline + notebook artifacts
  infra/            Bicep IaC (SWA, App Service, Key Vault, monitoring)
  persistence/      SQL schema migrations + seed scripts

deliverables/freight-rate-analysis/
  SPEC.md           Requirements specification
  PLATFORM.md       Platform classification
  PLAN.md           Technical plan
  TASKS.md          Task tracking
```

---

## Prerequisites

- Node.js ≥ 20
- .NET SDK 8
- Azure Static Web Apps CLI: `npm install -g @azure/static-web-apps-cli`
- (Optional) Azure CLI for infrastructure deployment

---

## Local Development Setup

Running the app locally requires three simultaneous processes: the .NET backend, the React dev server, and the SWA CLI proxy. Open a separate terminal for each step.

### Step 1 — Install frontend dependencies

```bash
cd source/freight-rate-analysis/frontend
npm install
```

### Step 2 — Start the .NET backend (port 5296)

```bash
cd source/freight-rate-analysis/backend
dotnet run --project src/FreightRateAnalysis.Api
```

- API: `http://localhost:5296`
- Swagger: `http://localhost:5296/swagger`

### Step 3 — Start the React dev server (port 5173)

```bash
cd source/freight-rate-analysis/frontend
npm run dev
```

### Step 4 — Start the SWA CLI proxy (port 4280)

The SWA CLI proxies the frontend and routes `/api/*` calls to the backend. Run from the `frontend/` directory:

```bash
swa start http://localhost:5173 --api-location http://localhost:5296
```

The application is available at `http://localhost:4280`.

> **Phase 1 note:** The app uses in-memory mock data. No database connection is required.

---

## Environment Variables

### Phase 1 — Mock Data (no variables required)

The app runs entirely on in-memory seed data. No environment variables are needed.

### Phase 2 / Production

| Variable | Location | Description |
|---|---|---|
| `EIA_API_KEY` | Key Vault → App Service config | EIA diesel price API key |
| `FabricSqlConnectionString` | Key Vault → `FabricSqlConnectionString` secret | Connection string for SQL Database in Fabric |
| `Graph__TenantId` | App Service config | Entra ID tenant ID for Graph API |
| `Graph__ClientId` | App Service config | App registration client ID |
| `Graph__ClientSecret` | Key Vault → App Service config | App registration client secret |
| `Graph__AdminGroupObjectId` | App Service config | Object ID of the Admin Entra security group |

---

## Testing

### Backend (.NET)

```bash
cd source/freight-rate-analysis/backend
dotnet test
```

### Frontend — Unit (Vitest)

```bash
cd source/freight-rate-analysis/frontend
npm test
```

### Frontend — E2E (Playwright)

```bash
cd source/freight-rate-analysis/frontend
npm run test:e2e
```

---

## Seed Data Scenarios

Phase 1 uses in-memory mock data from `SeedData.cs`. The following customer numbers are available for testing:

| Customer # | Scenario | Expected Behavior |
|---|---|---|
| `10001` | FTL Customer | M = 0.00, SOC = $0.00; rate card for all 3 origins |
| `10002` | LTL Low Weight (< 5,000 lbs) | M = 1.00 |
| `10003` | LTL Mid Weight (~12,000 lbs) | M = 0.40 |
| `10004` | LTL Upper Band (~27,000 lbs) | M = 0.15 |
| `10005` | Accessorial Customer | ACC > 0, LUM = $0.00 |
| `10006` | No History | No-data message; no rate card |
| `10007` | Lane Fallback | Z3→Z2 fallback used for all 3 origins |
| `10008` | LUM Ship-To | LUM charges included in ACC |
| `10009-P` | LUM Parent | Parent on LUM list; ship-tos: 10009-A, 10009-B, 10009-C |

---

## API Documentation

Swagger UI is available at `http://localhost:5296/swagger` when running in Development mode.

---

## Fabric Artifacts

The Fabric pipeline and notebook are defined in `source/freight-rate-analysis/fabric/`. These are deployed to a Fabric workspace and are **not run locally**:

- `fabric/pipelines/pl-freight-rate-model-run.json` — Pipeline definition. After deployment, replace `{{workspace-id}}` and `{{nb-freight-rate-calculation-id}}` with actual Fabric IDs.
- `fabric/notebooks/nb-freight-rate-calculation.ipynb` — PySpark bulk rate calculation notebook.
