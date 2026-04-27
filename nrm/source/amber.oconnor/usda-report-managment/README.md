# USDA Report Management

A web application for managing USDA MPR (Market Price Reports) data, enabling users to trigger Fabric notebooks for data ingestion and track report statuses.

## Project Structure

```
usda-report-managment/
├── api/                    # .NET 10 Backend API
│   ├── Auth/              # SWA authentication utilities
│   ├── Data/              # EF Core DbContext & migrations
│   ├── Endpoints/         # Minimal API endpoints
│   ├── Models/            # Domain models
│   ├── Services/          # Business logic & Fabric integration
│   └── Tests/             # xUnit tests
├── web/                    # React 18 + TypeScript Frontend
│   ├── src/
│   │   ├── api/           # API client (Axios)
│   │   ├── auth/          # Authentication context
│   │   ├── components/    # Shared UI components
│   │   ├── features/      # Feature-specific components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── pages/         # Route pages
│   │   └── theme/         # MUI theme customization
│   └── public/            # Static assets
├── infra/                  # Azure Bicep templates
│   ├── modules/           # Reusable Bicep modules
│   └── parameters/        # Environment parameter files
├── fabric/                 # Microsoft Fabric notebooks
├── e2e/                    # Playwright E2E tests
└── UsdaReportManagement.sln
```

## Prerequisites

- .NET SDK 10.0+
- Node.js 18+
- SQL Server LocalDB (included with Visual Studio)
- Azure CLI (for deployment)

## Local Development

### Backend API

```bash
cd api
$env:ASPNETCORE_ENVIRONMENT="Development"
dotnet restore
dotnet run
```

The API runs on http://localhost:5000 with Swagger UI at /swagger.

In Development mode, the API uses:
- SQL Server LocalDB (`(localdb)\MSSQLLocalDB`, database `usda_reports_dev`)
- 13 seeded MPR reports (see `api/Data/Seeds/seed_initial_reports.sql`)

### Database Setup (first time)

```powershell
cd api
$env:ASPNETCORE_ENVIRONMENT="Development"
dotnet ef database update
sqlcmd -S "(localdb)\MSSQLLocalDB" -d usda_reports_dev -E -i "Data\Seeds\seed_initial_reports.sql"
```

### Frontend

```bash
cd web
npm install
cmd /c "npm run dev"
```

The frontend runs on http://localhost:5173.

In Development mode, authentication is mocked with a test user.

### Running Tests

**Backend (xUnit):**
```bash
cd api
dotnet test
```

**Frontend (Vitest):**
```bash
cd web
cmd /c "npm test"
```

## Deployment

See [infra/README.md](infra/README.md) for Azure deployment instructions.

## Architecture

- **Frontend**: React 18, TypeScript, MUI v6, Vite
- **Backend**: .NET 10 Minimal APIs, EF Core 9, FluentValidation
- **Database**: Azure SQL Server (LocalDB for local dev)
- **Hosting**: Azure Static Web Apps + API backend
- **Integration**: Microsoft Fabric for data ingestion

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/reports | List all reports |
| GET | /api/reports/{id} | Get report by ID |
| POST | /api/reports | Create report |
| PUT | /api/reports/{id} | Update report |
| DELETE | /api/reports/{id} | Delete report |
| POST | /api/reports/{id}/trigger | Trigger Fabric notebook |
| POST | /api/reports/batch-trigger | Trigger multiple reports |

## Starting the Application Locally

### Step 1: Start the Backend API

```powershell
cd source/usda-report-managment/api
$env:ASPNETCORE_ENVIRONMENT="Development"
dotnet run
```

This will:
- Build and start the .NET 10 API on **http://localhost:5000**
- Connect to LocalDB (`usda_reports_dev`) with 13 seeded MPR reports
- Enable Swagger UI at **http://localhost:5000/swagger**
- Use the `FabricService` (real Fabric integration) or `FabricServiceStub` depending on configuration

### Step 2: Start the Frontend

Open a **second terminal**:

```powershell
cd source/usda-report-managment/web
npm install        # first time only
cmd /c "npm run dev"
```

> **Note:** We use `cmd /c` to run npm scripts because PowerShell's execution policy blocks unsigned scripts. This is the recommended approach on Seaboard Foods workstations.

Vite will start on **http://localhost:5173** (or next available port). The Vite proxy forwards `/api` requests to `http://localhost:5000`.

### Step 3: Open the App

Navigate to **http://localhost:5173** in your browser. Authentication is mocked automatically in Development mode.

### Troubleshooting

| Issue | Fix |
|-------|-----|
| API exe locked by another process | `Stop-Process -Name UsdaReportManagement.Api -Force` then re-run `dotnet run` |
| Port 5173 in use | Vite auto-picks the next port -- check terminal output for the URL |
| Database not found | Run `dotnet ef database update` in the `api/` folder with `ASPNETCORE_ENVIRONMENT=Development` |

## Additional Documentation

- **[TECHNICAL-README.md](TECHNICAL-README.md)** -- Control data reference: database connection, table schemas, column definitions, and seed data details.
