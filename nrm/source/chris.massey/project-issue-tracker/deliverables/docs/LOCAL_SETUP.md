# Project Issue Tracker — Local Developer Setup Guide

> **T050** · Last updated: 2026-04-08

---

## Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| .NET SDK | 8.x | `dotnet --version` must show `8.*` |
| Node.js | 20+ | `node --version` must show `v20.*` or higher |
| Azure Static Web Apps CLI | latest | `npm install -g @azure/static-web-apps-cli` |
| Visual Studio Code | any recent | Optional but recommended |
| Windows domain membership | — | Required for the AD/LDAP user-search feature |

---

## Repository Layout

All application code lives under `source/project-issue-tracker/`:

```
source/project-issue-tracker/
├── backend/      # .NET 8 Web API + EF Core (SQLite in dev)
├── frontend/     # React 19 + Vite SPA
└── infra/        # Bicep templates — NOT used in the POC / local dev
```

---

## Backend Setup

```powershell
cd source/project-issue-tracker/backend
dotnet restore
dotnet build ProjectIssueTracker.sln
```

Start the API (EF Core migrations and seed data are applied automatically on startup):

```powershell
cd src/ProjectIssueTracker.Api
dotnet run
```

| Endpoint | URL |
|---|---|
| API base | http://localhost:5296 |
| Swagger UI | http://localhost:5296/swagger |

---

## Frontend Setup

```powershell
cd source/project-issue-tracker/frontend
npm install
```

---

## Running the Full Stack (SWA CLI)

The Azure Static Web Apps CLI proxies the Vite dev server and the .NET API together, and provides mock Entra ID authentication — replicating the production hosting environment locally.

**Step 1 — Start the API** (in one terminal):

```powershell
cd source/project-issue-tracker/backend/src/ProjectIssueTracker.Api
dotnet run
```

**Step 2 — Start the SWA emulator** (in a second terminal):

```powershell
cd source/project-issue-tracker/frontend
npm run swa
```

This script expands to:

```
swa start http://localhost:5173 --api-devserver-url http://localhost:5296
```

Which starts:

| Process | URL |
|---|---|
| Vite dev server | http://localhost:5173 (internal) |
| .NET API | http://localhost:5296 (internal) |
| **SWA emulator** | **http://localhost:4280** ← use this URL |

Always open **http://localhost:4280** in your browser. Navigating directly to the Vite port (5173) bypasses authentication middleware.

---

## Configuration Reference

Configuration file: `source/project-issue-tracker/backend/src/ProjectIssueTracker.Api/appsettings.Development.json`

| Key | Default value | Description |
|---|---|---|
| `ConnectionStrings:DefaultConnection` | `Data Source=pit_dev.db` | SQLite database file; relative to the API working directory |
| `LocalAttachment:BasePath` | `attachments` | Folder where uploaded files are stored; relative to the API working directory |
| `Ldap:Server` | `entkcprddom1a.sbdentapps.com` | AD domain controller hostname — plain hostname, **no** `ldap://` prefix |
| `Ldap:SearchBase` | `OU=SEABOARD,DC=SBDENTAPPS,DC=com` | LDAP search base DN |
| `Ldap:SearchAttribute` | `sAMAccountName` | Attribute used for user search queries |
| `Ldap:DefaultDomain` | `SBDENTAPPS.COM` | UPN domain suffix — used as a fallback when constructing user principal names |

All LDAP settings are bound from the `Ldap` section (`LdapOptions.SectionName = "Ldap"`).  
Attachment settings are bound from the `LocalAttachment` section (`LocalAttachmentOptions.SectionName = "LocalAttachment"`).

---

## Database Operations

### Reset and re-seed

```powershell
cd source/project-issue-tracker/backend/src/ProjectIssueTracker.Api
del pit_dev.db          # Windows — or: rm pit_dev.db on *nix
dotnet run              # migrations + seed data auto-apply on next startup
```

### Add a new migration

```powershell
cd source/project-issue-tracker/backend
dotnet ef migrations add <MigrationName> `
  --project src/ProjectIssueTracker.Infrastructure `
  --startup-project src/ProjectIssueTracker.Api
```

---

## Running Tests

### Backend

```powershell
cd source/project-issue-tracker/backend
dotnet test ProjectIssueTracker.sln
```

### Frontend

```powershell
cd source/project-issue-tracker/frontend
npm run test             # single run (Vitest)
npm run test:watch       # watch mode
npm run test:coverage    # coverage report → coverage/
```

---

## Post-Setup Verification Checklist

- [ ] `dotnet build` exits with code 0
- [ ] `dotnet run` starts without errors; no migration failures in the console
- [ ] http://localhost:5296/swagger shows Swagger UI with all API groups
- [ ] http://localhost:4280 loads the dashboard (mock SWA login may appear — see Troubleshooting)
- [ ] Creating a project at `/projects/new` succeeds
- [ ] Creating an issue within a project succeeds
- [ ] AD user search (Assignee field on new issue) returns results when on the corporate network or VPN
- [ ] File upload on an issue detail page stores the file and displays a download link

---

## Troubleshooting

### API won't start
Verify the .NET 8 SDK is installed:
```powershell
dotnet --version   # must show 8.*
```

### LDAP search returns no results
- Confirm you are on the corporate network or connected to VPN.
- The LDAP server (`entkcprddom1a.sbdentapps.com`) uses Windows Integrated Authentication — your Windows session must be authenticated with a domain account.
- The `Ldap:Server` value must be a plain hostname (no `ldap://` prefix).

### SQLite locked / database in use error
Only one `dotnet run` process may hold the SQLite file at a time. Check for orphaned processes:
```powershell
Get-Process -Name dotnet
Stop-Process -Name dotnet   # stop all if needed
```

### SWA auth not working / redirect loop
SWA CLI local auth is served at `/.auth/login/aad`. When you navigate to http://localhost:4280 you will see a mock login form — enter any display name and click **Login**. If the page does not appear, ensure the SWA CLI version matches the one in `package.json` (`@azure/static-web-apps-cli ^2.0.8`):
```powershell
swa --version
```

### Frontend changes not reflecting
The Vite dev server supports HMR. If changes are stale, hard-refresh the browser (`Ctrl+Shift+R`) or restart `npm run swa`.
