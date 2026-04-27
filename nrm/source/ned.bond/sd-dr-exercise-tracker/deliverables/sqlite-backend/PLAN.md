# SD DR Exercise Tracker — SQLite Backend — Technical Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Contributors:** ⚡ Developer
> **Date:** 2025-04-15
> **Approved by:** —

---

## Architecture Overview

Add a Node.js Express backend that serves a REST API backed by SQLite. In development, Vite proxies `/api` requests to Express. In production, Express serves both the built Vite static assets and the API from a single process.

```
Development:

  Browser (localhost:5173)
    ├── React SPA (Vite dev server, HMR)
    └── /api/* ──proxy──► Express (localhost:3001)
                             └── SQLite (data/exercises.db)

Production:

  Browser
    └── Express (localhost:3001)
          ├── Static files (dist/)
          └── /api/* ──► SQLite (data/exercises.db)
```

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Frontend | React + TypeScript + Vite | 19.x / 6.x / 8.x | Already exists — no change |
| Backend | Node.js + Express + TypeScript | 22.x / 4.x | Lightweight REST API; `tsx` for dev, compiled JS for prod. PLATFORM.md mandates Express. |
| Database | SQLite via `better-sqlite3` | latest | Synchronous driver — no async ceremony for simple CRUD. PLATFORM.md mandates embedded SQLite. |
| Dev tooling | `concurrently` + `tsx` | latest | Run Vite + Express simultaneously; `tsx` executes TS server without a compile step |
| UI Components | MUI (existing) | 9.x | Already in use — SaveIndicator + ExerciseManager use existing MUI components |

---

## Component Design

### Component 1 — Express Server (`server/index.ts`)

**Owner:** ⚡ Developer
**Purpose:** HTTP entry point. Mounts API routes, serves static assets in production, starts listening.

| Aspect | Detail |
|--------|--------|
| Inputs | `PORT` env var (default `3001`), `DB_PATH` env var (default `./data/exercises.db`) |
| Outputs | HTTP server on configured port |
| Dependencies | `server/db.ts`, `server/routes/exercises.ts` |
| Key decisions | `express.json()` middleware for body parsing. In production, serves `dist/` as static files and returns `index.html` for non-API routes (SPA fallback). |

```
server/index.ts
  - import express, cors (dev only)
  - import { initDb } from './db'
  - import exerciseRoutes from './routes/exercises'
  - initDb()
  - app.use(express.json())
  - app.use('/api/exercises', exerciseRoutes)
  - if (production) serve dist/ static + SPA fallback
  - app.listen(PORT)
```

### Component 2 — Database Layer (`server/db.ts`)

**Owner:** ⚡ Developer
**Purpose:** Opens the SQLite database, runs schema creation, exports the `db` instance.

| Aspect | Detail |
|--------|--------|
| Inputs | `DB_PATH` env var (default `./data/exercises.db`) |
| Outputs | `Database` instance from `better-sqlite3` |
| Dependencies | `better-sqlite3`, `node:fs` (to ensure `data/` directory exists) |
| Key decisions | Schema auto-creates via `CREATE TABLE IF NOT EXISTS` (NF7). WAL mode enabled for better read concurrency. Prepared statements for all queries. |

Schema (from SPEC.md):

```sql
CREATE TABLE IF NOT EXISTS exercises (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  coordinator   TEXT NOT NULL DEFAULT '',
  start_date    TEXT NOT NULL DEFAULT '',
  end_date      TEXT NOT NULL DEFAULT '',
  ready_by_date TEXT NOT NULL DEFAULT '',
  notes         TEXT NOT NULL DEFAULT '',
  plan_data     TEXT NOT NULL DEFAULT '{}',
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### Component 3 — Exercise Routes (`server/routes/exercises.ts`)

**Owner:** ⚡ Developer
**Purpose:** CRUD route handlers for `/api/exercises`.

| Aspect | Detail |
|--------|--------|
| Inputs | HTTP requests from the frontend |
| Outputs | JSON responses |
| Dependencies | `server/db.ts` |
| Key decisions | All SQL uses parameterized queries (NF9). `updated_at` set explicitly on every `PUT`. Validation: `name` must be non-empty string on `POST`/`PUT` (F16). |

Endpoints:

| Method | Path | Handler Logic |
|--------|------|---------------|
| `GET` | `/` | Select all rows, return summary fields (id, name, coordinator, dates, timestamps) |
| `GET` | `/:id` | Select by id, return full record with `plan_data` parsed as JSON. 404 if not found. |
| `POST` | `/` | Validate `name`. Insert row with `plan_data` as JSON string. Return created record with id. |
| `PUT` | `/:id` | Validate `name`. Update all fields + `updated_at`. 404 if not found. Return updated record. |
| `DELETE` | `/:id` | Delete by id. 404 if not found. Return 204. |

**Input validation approach:** Inline validation in each handler — check `name` is a non-empty trimmed string. Return `400 { error: "..." }` on failure. No validation library needed for a single required field.

**Error handling pattern:** Try/catch in each handler. Known errors (404, 400) return structured JSON. Unexpected errors return `500 { error: "Internal server error" }` — no stack traces leaked to client.

### Component 4 — API Client (`src/utils/api.ts`)

**Owner:** ⚡ Developer
**Purpose:** Typed fetch wrapper for all `/api/exercises` endpoints.

| Aspect | Detail |
|--------|--------|
| Inputs | Exercise data from hooks |
| Outputs | Typed API responses |
| Dependencies | `src/types.ts` (extended with `ExerciseSummary` + id-bearing `ExercisePlanWithId`) |
| Key decisions | Thin wrapper — each function maps to one endpoint. Throws on non-OK responses so callers can catch. Base URL is relative (`/api/exercises`) so it works with Vite proxy in dev and Express in production. |

Functions:

```typescript
fetchExercises(): Promise<ExerciseSummary[]>
fetchExercise(id: number): Promise<ExercisePlanWithId>
createExercise(plan: ExercisePlan): Promise<ExercisePlanWithId>
updateExercise(id: number, plan: ExercisePlan): Promise<ExercisePlanWithId>
deleteExercise(id: number): Promise<void>
```

### Component 5 — `useExercises` Hook (`src/hooks/useExercises.ts`)

**Owner:** ⚡ Developer
**Purpose:** Manages the exercise list — fetches all exercises, creates new ones, deletes existing ones.

| Aspect | Detail |
|--------|--------|
| Inputs | API client |
| Outputs | `{ exercises, loading, error, createExercise, deleteExercise, refresh }` |
| Dependencies | `src/utils/api.ts` |
| Key decisions | Simple `useState` + `useEffect` for initial fetch. `createExercise` returns the new id so the caller can navigate to the workspace. |

### Component 6 — `useAutoSave` Hook (`src/hooks/useAutoSave.ts`)

**Owner:** ⚡ Developer
**Purpose:** Debounced auto-save that persists exercise changes to the API.

| Aspect | Detail |
|--------|--------|
| Inputs | Exercise id, current exercise plan state |
| Outputs | `{ saveStatus: 'idle' | 'saving' | 'saved' | 'error', lastSavedAt: Date | null }` |
| Dependencies | `src/utils/api.ts` |
| Key decisions | 1.5s debounce via `setTimeout` + cleanup (no lodash dependency). Skips save on initial load (tracks "dirty" state). On error, status stays `'error'` until next successful save — unsaved changes are kept in memory (NF8). |

### Component 7 — Refactored `useExercisePlan` (`src/hooks/useExercisePlan.ts`)

**Owner:** ⚡ Developer
**Purpose:** Manages a single exercise's state. Currently loads from localStorage — will load from API instead.

| Aspect | Detail |
|--------|--------|
| Inputs | Exercise id (new parameter), API client |
| Outputs | Same interface as today + `saveStatus` from `useAutoSave` |
| Dependencies | `src/utils/api.ts`, `src/hooks/useAutoSave.ts` |
| Key decisions | Remove localStorage dependency. Accept an `exerciseId` param. On mount, fetch via `GET /api/exercises/:id`. Delegates persistence to `useAutoSave` instead of `useEffect` → `saveExercisePlan()`. Keep all existing toggle/set/clear functions. The `exerciseStorage.ts` file is deprecated but kept for reference during transition. |

### Component 8 — `ExerciseManager` (`src/components/ExerciseManager.tsx`)

**Owner:** ⚡ Developer
**Purpose:** Exercise list view — shows all exercises, create new, delete existing.

| Aspect | Detail |
|--------|--------|
| Inputs | `useExercises` hook |
| Outputs | Renders exercise list; calls `onSelectExercise(id)` and `onCreateExercise()` callbacks |
| Dependencies | MUI `Card`, `List`, `Button`, `Dialog` components |
| Key decisions | Each row shows name, coordinator, date range, last-updated timestamp. Delete action triggers a confirmation `Dialog` (F10). Empty state shows a friendly message with a create button. |

### Component 9 — `SaveIndicator` (`src/components/SaveIndicator.tsx`)

**Owner:** ⚡ Developer
**Purpose:** Displays auto-save status: Saved, Saving…, or Error.

| Aspect | Detail |
|--------|--------|
| Inputs | `saveStatus`, `lastSavedAt` from `useAutoSave` |
| Outputs | Small MUI `Chip` or inline text with status icon |
| Dependencies | MUI `Chip`, `CircularProgress` |
| Key decisions | Shows timestamp for "Saved" state. "Saving…" shows a small spinner. "Error" shows red with "changes not saved" text. |

### Component 10 — Routing (`src/App.tsx`)

**Owner:** ⚡ Developer
**Purpose:** Simple state-based view switching between ExerciseManager and ExerciseTracker.

| Aspect | Detail |
|--------|--------|
| Inputs | User navigation actions |
| Outputs | Renders either `ExerciseManager` or `ExerciseTracker` |
| Dependencies | None (no react-router) |
| Key decisions | `useState<{ view: 'list' } | { view: 'exercise', id: number }>`. "Back to exercises" button in the exercise workspace triggers `setView({ view: 'list' })` (F17). Creating a new exercise creates it via API, gets the id, then navigates to the workspace view. |

---

## Design

**Governing skill:** `design-principles/SKILL.md`

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| DC1 | Policy over Preference | PLATFORM.md mandates Express + SQLite + `better-sqlite3`. All decisions conform. |
| DC2 | Build for Change | `PORT` and `DB_PATH` are configurable via env vars. API client uses relative URLs. |
| DC3 | DRY | Shared `ExercisePlan` type used across frontend and backend (via `src/types.ts`). API client centralizes all fetch logic. |
| DC4 | KISS | No ORM, no validation library, no router library — just Express routes, prepared statements, and `useState`. |
| DC5 | YAGNI | Every component traces to a SPEC.md requirement. No auth, no audit log, no export — all explicitly out of scope. |
| DC6 | Separation of Concerns | Backend: `db.ts` (data access) → `routes/exercises.ts` (HTTP handling) → `index.ts` (server setup). Frontend: `api.ts` (network) → hooks (state) → components (UI). |
| DC7 | Encapsulation | Database instance is private to `db.ts`. API details are private to `api.ts`. Components receive data via hook return values. |
| DC8 | Loose Coupling | Frontend knows nothing about SQLite — only the REST API contract. Backend knows nothing about React. |
| DC9 | Single Source of Truth | Exercise data lives in SQLite. Frontend state is a local cache fetched from the API. `plan_data` JSON blob is the single source for selections/statuses. |

---

## Data Model

Single table `exercises` — schema defined in Component 2.

| Entity | Storage | Key Fields | Notes |
|--------|---------|------------|-------|
| Exercise | `exercises` table in SQLite | `id` (PK, autoincrement), `name`, `coordinator`, dates, `plan_data` (JSON) | `plan_data` stores `selectedApplications`, `selectedServers`, `applicationStatuses`, `applicationNotes` as a JSON string |

**Type additions to `src/types.ts`:**

```typescript
export interface ExerciseSummary {
  id: number;
  name: string;
  coordinator: string;
  startDate: string;
  endDate: string;
  readyByDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExercisePlanWithId extends ExercisePlan {
  id: number;
  createdAt: string;
  updatedAt: string;
}
```

---

## Seed Data Strategy

**Owner:** ⚡ Developer
**Source:** SPEC.md Seed Data section (SD1)

No seed data needed. The app launches with an empty exercise list (SD1). The VPG application catalog (`src/data/vpgLayout.json`) remains a static JSON import on the frontend — it is not stored in SQLite.

---

## Infrastructure

N/A — no Azure resources. Single local server deployment per PLATFORM.md.

---

## Security

**Governing skill:** `security-architecture/SKILL.md`

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| SC1 | Security First | Parameterized queries from day one (NF9). Input validation on all mutating endpoints (F16). |
| SC2 | Observability | `console.log` for server startup, errors, and request failures. Health check: `GET /api/exercises` doubles as a smoke test. |
| SC3 | Separation of Duties | N/A — single-tier local deployment with no user roles (auth is out of scope). |
| SC4 | Least Privilege | N/A — no authentication or RBAC (out of scope per SPEC.md). |
| SC5 | Zero Trust | N/A — internal trusted team on local network (out of scope per SPEC.md). |
| SC6 | Ownership | Each component has a clear owner — see Component Design section. |
| SC7 | Defense in Depth | Input validation at route handlers + parameterized SQL + JSON parse safety on `plan_data`. |
| SC8 | Secure by Design | SQL injection prevention and input validation are in the first implementation tasks, not deferred. |
| SC9 | Least Exposure | Only `/api/exercises` routes are exposed. No admin endpoints, no debug routes. Static file serving is scoped to `dist/`. |
| SC10 | Identity | N/A — no authentication (out of scope). |
| SC11 | Auditability | `created_at` and `updated_at` timestamps on every record. Console logging for server errors. |
| SC12 | Fail Securely | API returns structured error JSON, never stack traces. Frontend shows "Error" save status on failure without losing in-memory data (NF8). |
| SC13 | Data Protection | SQLite file in `data/` directory, gitignored. No PII in exercise data. Data at rest is unencrypted (acceptable for internal DR exercise metadata). |
| SC14 | Automation | N/A — no CI/CD pipeline (out of scope). |
| SC15 | App Security | All SQL parameterized (NF9). Request bodies validated (F16). No string concatenation in queries. JSON.parse wrapped in try/catch. |

---

## Testing Strategy

**Governing skill:** `testing-standards/SKILL.md`
**Owner:** 🧪 Tester

> Tester will fill in this section during their Plan phase contribution. Placeholder structure below.

### Test Levels

| Level | Framework | Scope | Run When |
|-------|-----------|-------|----------|
| Unit | Vitest | Frontend hooks, API client, utility functions | Every task completion |
| Integration | Vitest + supertest | Express route handlers against a test SQLite DB | Every task completion |
| E2E | Manual | Full user journeys (create, load, edit, delete exercise) | Milestone completion |

### Coverage Targets

| What | Coverage |
|------|----------|
| SPEC.md functional requirements | Every FR has at least one test |
| API endpoints | Happy path + 400/404 error cases per endpoint |
| Frontend hooks | State transitions and API call behavior |

---

## Deployment

| Environment | Trigger | Target | Notes |
|-------------|---------|--------|-------|
| Dev | `npm run dev` | localhost:5173 (Vite) + localhost:3001 (Express) | `concurrently` runs both servers; Vite proxies `/api` |
| Production | `npm run build` + `npm start` | localhost:3001 (Express serves `dist/` + API) | Single process deployment |

### Dev Workflow Details

**Vite proxy config** — add to `vite.config.js`:

```javascript
server: {
  proxy: {
    '/api': 'http://localhost:3001'
  }
}
```

**Updated npm scripts:**

```json
{
  "dev": "npm run import-data && concurrently \"tsx server/index.ts\" \"vite\" --names api,vite --prefix-colors blue,green",
  "build": "npm run import-data && vite build",
  "start": "node dist-server/index.js",
  "build:server": "tsc -p tsconfig.server.json"
}
```

**`tsconfig.server.json`** — separate tsconfig for the server (targets Node.js, emits JS):

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "esModuleInterop": true,
    "strict": true,
    "outDir": "dist-server",
    "rootDir": "server",
    "skipLibCheck": true
  },
  "include": ["server"]
}
```

### New Dependencies

| Package | Type | Purpose |
|---------|------|---------|
| `express` | prod | HTTP framework |
| `better-sqlite3` | prod | Synchronous SQLite driver |
| `@types/express` | dev | TypeScript types for Express |
| `@types/better-sqlite3` | dev | TypeScript types for better-sqlite3 |
| `concurrently` | dev | Run Vite + Express simultaneously |
| `tsx` | dev | Run TypeScript server files directly in dev |

---

## File Structure

```
server/
  index.ts              — Express app entry point
  db.ts                 — SQLite connection + schema init
  routes/
    exercises.ts        — CRUD route handlers
src/
  types.ts              — (modified) Add ExerciseSummary, ExercisePlanWithId
  utils/
    api.ts              — (new) Fetch wrapper for /api/exercises
    exerciseStorage.ts  — (deprecated, kept for reference)
  hooks/
    useExercises.ts     — (new) Exercise list CRUD hook
    useAutoSave.ts      — (new) Debounced auto-save hook
    useExercisePlan.ts  — (modified) Load from API instead of localStorage
  components/
    ExerciseManager.tsx — (new) Exercise list/create/delete UI
    SaveIndicator.tsx   — (new) Save status display
    App.tsx             — (modified) State-based view switching
data/
  .gitkeep              — Ensure data/ directory exists in git; exercises.db is gitignored
```

---

## Risks & Mitigations

| # | Risk | Impact | Likelihood | Mitigation |
|---|------|--------|------------|------------|
| R1 | SQLite file corruption from abrupt server shutdown | High | Low | WAL mode provides crash safety. Data directory is gitignored so no conflict with source control. |
| R2 | `better-sqlite3` native module build failure on developer machines | Medium | Low | `better-sqlite3` ships prebuilt binaries for common platforms. Fallback: rebuild with `npm rebuild`. |
| R3 | Lost changes during network error | Medium | Low | Frontend keeps unsaved changes in React state (NF8). Save indicator shows error. User can retry. |
| R4 | Concurrent writes from multiple users corrupt data | Medium | Low | Last-write-wins is acceptable per SPEC.md. SQLite WAL mode handles concurrent reads safely. |

---

## Decision Log

### D1 — No ORM

**Context:** Need a data access approach for SQLite.
**Decision:** Use `better-sqlite3` directly with prepared statements.
**Rationale:** Single table with 10 columns — an ORM adds complexity without value. Prepared statements are readable, type-safe with `better-sqlite3`'s API, and parameterized by default.
**Alternatives considered:** Drizzle ORM, Knex.js — both add dependencies and abstraction layers unnecessary for a single-table CRUD app.

### D2 — State-based routing instead of react-router

**Context:** Need to switch between the exercise list and the exercise workspace.
**Decision:** Use `useState` in `App.tsx` for view switching.
**Rationale:** Only two views with no deep linking or browser history requirements. `react-router` is a heavy dependency for a binary view toggle.
**Alternatives considered:** `react-router` v6 — adds ~15KB and URL management that isn't needed.

### D3 — `tsx` for dev server instead of `ts-node`

**Context:** Need to run TypeScript server files during development.
**Decision:** Use `tsx` (TypeScript Execute) for dev, compile to JS for production.
**Rationale:** `tsx` is fast (uses esbuild), requires zero config, and handles ESM natively. `ts-node` has known ESM compatibility issues.
**Alternatives considered:** `ts-node` — ESM configuration is fragile. Compiling before every dev run — too slow for iterative development.

### D4 — JSON blob for plan data instead of normalized tables

**Context:** Exercise plan data includes selections, statuses, and notes for applications.
**Decision:** Store as a single JSON blob in the `plan_data` column.
**Rationale:** The frontend already treats this data as a single object. No need to query individual application statuses from the backend. Keeps the schema simple (single table) and avoids join complexity.
**Alternatives considered:** Normalized `exercise_applications` table — adds complexity without benefit since the data is always loaded and saved as a whole.

### D5 — Open Question Resolutions

**Context:** SPEC.md Q1 and Q2 were pending.
**Decision:** `PORT` env var with default `3001`. `DB_PATH` env var with default `./data/exercises.db`.
**Rationale:** Env vars provide deployment flexibility without requiring config files. Sensible defaults mean zero configuration for local development.

---

## Applicable Standards & Skills

| Skill | Path | Applies to |
|-------|------|------------|
| Node.js Standards | `node-standards/SKILL.md` | Backend Express server |
| React Standards | `react-standards/SKILL.md` | Frontend components and hooks |
| Persistence Standards | `persistence-standards/SKILL.md` | SQLite data access patterns |
| Design Principles | `design-principles/SKILL.md` | All components |
| Security Architecture | `security-architecture/SKILL.md` | Input validation, parameterized queries |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2025-04-15 | ⚡ Developer | Initial plan |
