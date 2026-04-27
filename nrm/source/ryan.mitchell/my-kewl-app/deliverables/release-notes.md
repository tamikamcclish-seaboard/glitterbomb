# Release Notes — My Kewl App v1.0.0

**Release Date:** 2026-02-22
**Platform:** Azure Simple (React.js + Node.js + Fabric SQL)
**Environment:** Local Development (pre-deployment)

---

## Summary

Initial release of **My Kewl App** — a personal to-do list web application replacing Excel-based task tracking. Single-user, Entra ID–authenticated, designed for Azure hosting with Microsoft Fabric SQL as the production database.

---

## Features

### Tasks
- **Create, read, update, delete** tasks with title, notes, due date, and priority
- **Toggle status** between TODO and DONE with a single action
- **Filter** by status, priority, project, and tag
- **Search** across task titles and notes (free-text)
- **Sort** by due date, priority, creation date, or title (ascending/descending)
- **Paginate** results with configurable offset and limit (default 20, max 100)
- **Assign/remove tags** on tasks via dedicated endpoints

### Projects
- **Create, read, update, delete** projects
- Each project displays a **task count** for quick overview
- Deleting a project **orphans** its tasks (sets `projectId` to null)

### Tags
- **Create, read, delete** tags with unique names
- Tags are **many-to-many** with tasks via a join table
- Deleting a tag **cascades** removal from all task assignments

### Authentication & Security
- **Entra ID (Azure AD)** JWT authentication for all `/api/v1/*` endpoints
- **Single-user gate** — only the configured `ALLOWED_USER_OID` is permitted
- **Dev auth bypass** — `DEV_AUTH_BYPASS=true` skips token validation in local development
- **Correlation IDs** on every request for end-to-end traceability
- **Zod validation** on all request bodies and query strings

### API Documentation
- **Swagger UI** available at `/api/docs` — interactive, always up-to-date from JSDoc annotations
- **OpenAPI 3.0.3 spec** available at `/api/docs.json` for tooling integration
- **JSDoc comments** on all modules, classes, methods, and functions throughout the codebase

### Observability
- **Structured logging** via Pino with service name tagging
- **Health endpoint** at `/api/health` (unauthenticated) — pings the database
- **Prisma event logging** for database errors and warnings
- **Centralized error handling** with standard error response format

---

## API Endpoint Summary

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check (unauthenticated) |
| GET | `/api/v1/tasks` | List tasks (paginated, filterable, sortable) |
| POST | `/api/v1/tasks` | Create a task |
| GET | `/api/v1/tasks/:id` | Get task by ID |
| PATCH | `/api/v1/tasks/:id` | Update a task |
| DELETE | `/api/v1/tasks/:id` | Delete a task |
| PATCH | `/api/v1/tasks/:id/toggle` | Toggle task status (TODO↔DONE) |
| POST | `/api/v1/tasks/:id/tags/:tagId` | Assign tag to task |
| DELETE | `/api/v1/tasks/:id/tags/:tagId` | Remove tag from task |
| GET | `/api/v1/projects` | List all projects |
| POST | `/api/v1/projects` | Create a project |
| GET | `/api/v1/projects/:id` | Get project by ID |
| PATCH | `/api/v1/projects/:id` | Update a project |
| DELETE | `/api/v1/projects/:id` | Delete a project |
| GET | `/api/v1/tags` | List all tags |
| POST | `/api/v1/tags` | Create a tag |
| DELETE | `/api/v1/tags/:id` | Delete a tag |
| GET | `/api/docs` | Swagger UI (interactive API docs) |
| GET | `/api/docs.json` | OpenAPI 3.0.3 JSON spec |

**Total: 19 endpoints** (1 health + 7 tasks + 2 task-tags + 5 projects + 3 tags + 1 Swagger UI)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite 6, Shadcn/ui, Tailwind CSS 3, TanStack React Query v5, React Router v6 |
| Backend | Node.js, Express 4, TypeScript, Pino structured logging |
| ORM | Prisma 5 (SQLite local / SQL Server production) |
| Validation | Zod (shared schemas between API and web) |
| Auth | MSAL.js (frontend) + JWT/JWKS (backend) with Entra ID |
| API Docs | swagger-jsdoc + swagger-ui-express (OpenAPI 3.0.3) |
| Testing | Vitest 2, React Testing Library 16, Supertest 7 |
| Monorepo | npm workspaces (`apps/web`, `apps/api`, `packages/shared`) |

---

## Test Summary

| Suite | Tests | Status |
|-------|-------|--------|
| API — Task Service | 8 | ✅ Pass |
| API — Project Service | 6 | ✅ Pass |
| API — Tag Service | 7 | ✅ Pass |
| API — Error Middleware | 3 | ✅ Pass |
| API — Validation Middleware | 3 | ✅ Pass |
| API — Correlation Middleware | 2 | ✅ Pass |
| Web — Task List | 4 | ✅ Pass |
| Web — Task Form | 4 | ✅ Pass |
| Web — Project Sidebar | 4 | ✅ Pass |
| **Total** | **48** | **✅ All Passing** |

---

## Data Model

```
Task ──┬── Project (many-to-one, optional)
       └── Tag (many-to-many via TaskTag join)
```

- **Task:** id, title, notes, dueDate, priority, status, projectId, createdAt, updatedAt
- **Project:** id, name, createdAt, updatedAt
- **Tag:** id, name (unique), createdAt
- **TaskTag:** taskId + tagId (composite PK)

---

## Known Limitations / Future Work

- **Single-user only** — multi-tenant support is out of scope for v1
- **No recurring tasks** — identified as a future enhancement
- **No file attachments** — noted as a possible Phase 2 feature
- **No offline support** — web app requires connectivity
- **SQLite for local dev** — production uses Fabric SQL / Azure SQL Server

---

## Deployment Status

| Environment | Status | Notes |
|-------------|--------|-------|
| Local Dev | ✅ Running | API :3001, Web :5173, SQLite, auth bypass |
| Dev (Azure) | ☐ Pending | Awaiting first deployment |
| Test (Azure) | ☐ Pending | PR from `development` → `test` |
| Production | ☐ Pending | PR from `test` → `main` |

---

## SDLC Deliverables

| Document | Status |
|----------|--------|
| Requirements Document | ✅ Complete |
| Architecture Document | ✅ Complete |
| Platform Selection Document | ✅ Complete |
| Design Document | ✅ Complete |
| Development Playbook | ✅ Complete |
| Release Notes (this document) | ✅ Complete |
| Deployment Runbook | ☐ Pending (Phase 7) |

---

*Generated by the Documentor agent as part of the AI SDLC Core governance framework.*
