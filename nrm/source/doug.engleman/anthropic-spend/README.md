# Claude API Spend Dashboard

A local web dashboard for visualizing Anthropic Admin API spend by API key and group. Designed for internal use at Seaboard Foods. Runs entirely on localhost — no cloud hosting required.

## Overview

The dashboard connects to the Anthropic Admin API using an Admin API key and displays daily spend data across all keys in your organization. It supports grouping keys by team or project, time zone–correct bucketing, result caching, and a demo mode for exploration without a live API key.

Key capabilities:

- KPI summary cards (total spend, month-to-date, prior month)
- Daily spend line chart and stacked bar chart by API key
- Group assignment and group-level spend breakdowns
- Key management with inline group dropdowns
- Time zone switching (UTC / US Central) with DST-correct Luxon bucketing
- OS keyring storage for the Admin API key (Windows Credential Manager)
- Demo mode with 90 days of synthetic spend data

## Repository Structure

```
source/anthropicSpend/   # Application source
  frontend/              # React 18 + Vite app (localhost:5173)
  backend/               # Express API + cache (localhost:3001)
  package.json           # Root workspace — runs both servers via concurrently
deliverables/            # Spec-driven artifact trail (SPEC, PROTOTYPE, PLATFORM, PLAN, TASKS, AUDIT)
README.md
```

## Prerequisites

- Node.js v20 LTS or higher
- npm v9+
- Windows (keytar integrates with Windows Credential Manager for secure key storage)

## Setup

```bash
# 1. Clone the repository
git clone <repo-url>
cd anthropicSpend

# 2. Install all dependencies (frontend + backend via npm workspaces)
cd source/anthropicSpend
npm install

# 3. Create the backend environment file
copy backend\.env.example backend\.env
```

No edits to `.env` are needed for basic local use. See the Environment Variables section below if you need to change ports or cache behavior.

## Running Locally

```bash
# From source/anthropicSpend/
npm run dev
```

This starts both the frontend (port 5173) and backend (port 3001) concurrently.

Open http://localhost:5173 in your browser.

## Supplying the Admin API Key

The dashboard requires an Anthropic Admin API key (`sk-ant-admin…`) to fetch live spend data. Three options are available:

**Paste-in (default):** On first load, paste the key into the setup screen and click Validate. The key is held in memory only and is cleared on page refresh.

**Remember on this machine:** Check "Remember on this machine" before clicking Validate. The key is saved to Windows Credential Manager and loaded automatically on subsequent launches. The key is never written to a file or included in source control.

**Demo mode:** Click "Use Demo Mode" to explore the full dashboard with 90 days of synthetic spend data. No API key required.

## Environment Variables

Configure via `backend/.env`. All values have working defaults.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Backend server port |
| `DEMO_MODE` | `false` | Set to `true` to force demo/mock data (no API key needed) |
| `CACHE_DRIVER` | `sqlite` | `sqlite` (default) or `json` (file-based fallback) |
| `CACHE_TTL_SECONDS` | `3600` | Spend data cache lifetime in seconds (1 hour) |

## Testing

```bash
# Backend unit and integration tests
cd source/anthropicSpend/backend
npm test

# Frontend unit tests
cd source/anthropicSpend/frontend
npm test

# End-to-end tests (requires both servers running on default ports)
cd source/anthropicSpend/frontend
npx playwright test
```

All tests must pass before committing. The backend test suite covers auth, cache, group, keyring, spend services, route handlers, and the sanitize middleware. The frontend suite covers store logic and all major UI components.

## Deployment

This application is not deployed to cloud infrastructure. It runs locally on developer or analyst workstations. There is no CI/CD pipeline and no hosted environment.

To distribute an updated build:

1. Pull the latest from the repository
2. Run `npm install` from `source/anthropicSpend/` to pick up any new dependencies
3. Run `npm run dev` to start locally

## Contributing

- Branch from `main` and submit a pull request for review
- Run the full backend and frontend unit test suites before marking ready for review
- Run the Playwright E2E suite against local servers before merging UI changes
- The Auditor agent must approve any changes that touch auth, keyring storage, API key handling, or sanitize middleware
- Only Release Manager is authorized to push to `main`

## Security Notes

- The Admin API key is never written to disk unless "Remember on this machine" is selected (uses OS keyring only)
- The key is never logged or included in error responses — sanitize middleware redacts it from all backend log output
- `.gitignore` excludes `backend/data/`, `.env`, `node_modules/`, and `dist/`

## Troubleshooting

**Both servers fail to start:** Confirm Node.js v20+ is installed (`node --version`). Run `npm install` from `source/anthropicSpend/` again to ensure all workspace dependencies are present.

**Port already in use:** Another process is using 5173 or 3001. Stop the conflicting process or change `PORT` in `backend/.env` and update the frontend proxy config in `frontend/vite.config.ts`.

**Key validation fails:** Confirm the key begins with `sk-ant-admin`. Organization-scoped keys and user keys are not accepted by the Admin API spend endpoint.

**Keyring read error on startup:** The Windows Credential Manager entry may be corrupt. Open Credential Manager, remove the entry named `anthropic-spend-dashboard`, and re-enter the key through the setup screen.

**Demo mode shows no data:** Confirm `DEMO_MODE` is not explicitly set to `false` in `.env` when using the in-app "Use Demo Mode" button. The UI toggle and the env var are independent — either enables mock data.

## Related Documentation

The `deliverables/` folder contains the full spec-driven artifact trail:

| File | Contents |
|---|---|
| `deliverables/SPEC.md` | Requirements, user journeys, and acceptance criteria |
| `deliverables/PROTOTYPE.md` + `prototype/index.html` | Interactive wireframe |
| `deliverables/PLATFORM.md` | Technology classification and platform decisions |
| `deliverables/PLAN.md` | Technical architecture and implementation plan |
| `deliverables/TASKS.md` | Task breakdown and progress tracking |
| `deliverables/AUDIT.md` | Security audit results (OWASP Top 10 validation) |
