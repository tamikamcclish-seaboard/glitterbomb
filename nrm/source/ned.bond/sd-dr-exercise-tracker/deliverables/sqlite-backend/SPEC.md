# SD DR Exercise Tracker — SQLite Backend

> **Status:** Draft
> **Author:** 🔍 Business Analyst
> **Date:** 2025-04-15
> **Approved by:** —

---

## Overview

The SD DR Exercise Tracker is an existing React SPA that helps Solutions Delivery plan and track disaster recovery exercises. Currently all exercise data persists in browser `localStorage`, which means data is lost when switching browsers or clearing storage, and exercises cannot be shared across team members. This project adds a Node.js Express backend with a SQLite database so that exercise plans are stored server-side, support multiple concurrent exercises, and survive browser changes.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Information Technology |
| **Level 2 Capability** | Business Continuity & Disaster Recovery |
| **Rationale** | The application tracks DR exercise readiness for production applications — a core IT business-continuity function within Solutions Delivery. |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| DR Coordinator | Solutions Delivery team member who plans and runs DR exercises | Create, manage, and track multiple DR exercise plans with persistent, server-side storage |
| DR Participant | Solutions Delivery team member responsible for specific applications | View exercise details and application readiness status |

---

## User Journeys

### Journey 1 — Create a New Exercise

**Persona:** DR Coordinator
**Trigger:** A new DR exercise is scheduled and needs to be planned.

1. User opens the app and sees the **Exercise Manager** — a list of all existing exercises (or empty state if none exist).
2. User clicks **"New Exercise"**.
3. The system creates a new exercise record via `POST /api/exercises` and navigates to the exercise workspace.
4. User fills in exercise details (name, coordinator, dates, notes).
5. User selects applications and servers from the VPG catalog.
6. Each change auto-saves to the server (debounced `PUT /api/exercises/:id`).
7. A save status indicator shows **Saving…** during the request and **Saved** on success.

**Success:** Exercise is persisted in SQLite and survives browser refresh/change.

### Journey 2 — Resume an Existing Exercise

**Persona:** DR Coordinator
**Trigger:** User returns to continue working on a previously created exercise.

1. User opens the app and sees the Exercise Manager with a list of saved exercises.
2. Each row shows exercise name, coordinator, date range, and last-updated timestamp.
3. User clicks on an exercise row to open it.
4. The system loads the full exercise plan via `GET /api/exercises/:id`.
5. User sees the familiar workspace with all selections and statuses restored.
6. User makes changes; auto-save persists them.

**Success:** Previously saved exercise loads completely with all application selections, server selections, statuses, and notes intact.

### Journey 3 — Delete an Exercise

**Persona:** DR Coordinator
**Trigger:** An exercise is cancelled or no longer needed.

1. From the Exercise Manager, user clicks a **delete** action on an exercise row.
2. The system shows a confirmation dialog: "Delete exercise '{name}'? This cannot be undone."
3. User confirms.
4. The system calls `DELETE /api/exercises/:id` and removes the row from the list.

**Success:** Exercise is permanently removed from the database.

### Journey 4 — Monitor Save Status

**Persona:** DR Coordinator
**Trigger:** User is actively editing an exercise.

1. User makes a change (toggles an application, updates a status, edits notes).
2. The save indicator transitions to **Saving…** after a short debounce period.
3. On successful API response, the indicator shows **Saved** with a timestamp.
4. If the save fails (network error, server down), the indicator shows **Error — changes not saved** with a retry option.

**Success:** User always knows whether their latest changes have been persisted.

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| F1 | The system must expose a `GET /api/exercises` endpoint that returns all exercises with `id`, `name`, `coordinator`, `startDate`, `endDate`, `readyByDate`, `createdAt`, and `updatedAt` fields. | Must |
| F2 | The system must expose a `GET /api/exercises/:id` endpoint that returns the full exercise plan including all application/server selections, statuses, and notes. | Must |
| F3 | The system must expose a `POST /api/exercises` endpoint that creates a new exercise and returns the created record with its assigned `id`. | Must |
| F4 | The system must expose a `PUT /api/exercises/:id` endpoint that updates an existing exercise and returns the updated record. | Must |
| F5 | The system must expose a `DELETE /api/exercises/:id` endpoint that deletes an exercise and returns 204 No Content. | Must |
| F6 | The API must return 404 for `GET`, `PUT`, and `DELETE` requests targeting a non-existent exercise `id`. | Must |
| F7 | The frontend must display an Exercise Manager view listing all saved exercises with name, coordinator, date range, and last-updated timestamp. | Must |
| F8 | The frontend must allow creating a new exercise from the Exercise Manager, which navigates to the exercise workspace. | Must |
| F9 | The frontend must allow loading an existing exercise from the Exercise Manager into the exercise workspace. | Must |
| F10 | The frontend must allow deleting an exercise from the Exercise Manager with a confirmation dialog. | Must |
| F11 | The frontend must replace `localStorage` persistence with API calls (`POST` on create, debounced `PUT` on change). | Must |
| F12 | The frontend must display a save status indicator showing one of: **Saved**, **Saving…**, or **Error**. | Must |
| F13 | The frontend must debounce auto-save calls so that rapid successive changes result in a single API request (recommended debounce: 1–2 seconds). | Must |
| F14 | The system must store `selectedApplications`, `selectedServers`, `applicationStatuses`, and `applicationNotes` as a JSON blob in the `plan_data` column. | Must |
| F15 | The system must automatically set `created_at` on insert and update `updated_at` on every modification. | Must |
| F16 | The API must validate required fields (`name` must be a non-empty string) and return 400 with an error message for invalid requests. | Should |
| F17 | The frontend should provide a "Back to exercises" navigation from the exercise workspace to the Exercise Manager. | Must |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | Performance | API responses must complete within 200ms for all endpoints under normal load. |
| NF2 | Performance | Auto-save debounce must prevent more than one API call per second during rapid editing. |
| NF3 | Development | Vite dev server must proxy `/api` requests to the Express backend so both run concurrently during development. |
| NF4 | Development | A single `npm run dev` command (or equivalent) must start both the Vite dev server and the Express API. |
| NF5 | Hosting | Single-server deployment — the Express server serves both the API and the built Vite static assets in production. |
| NF6 | Data | SQLite database file stored in a `data/` directory at project root (e.g., `data/exercises.db`), gitignored. |
| NF7 | Data | Database schema must be auto-created on server startup if the tables do not exist (no separate migration step). |
| NF8 | Reliability | The frontend must handle API errors gracefully — show error state in the save indicator, do not lose unsaved changes in memory. |
| NF9 | Security | API inputs must be parameterized (no string concatenation in SQL) to prevent SQL injection. |
| NF10 | Security | API must validate and sanitize request body fields before database operations. |

---

## Seed Data

| # | Entity / Table | Volume | Description |
|---|---------------|--------|-------------|
| SD1 | Exercises | 0 | The app launches with an empty exercise list. The VPG application catalog (imported from Excel at build time) provides the reference data for building exercises. No seed exercise data is needed — users create exercises on demand. |

**Note:** The existing `data/vpgLayout.json` (generated from the Excel workbook at build time) continues to serve as the application/server reference catalog. It is not stored in SQLite — it remains a static JSON import on the frontend.

---

## Out of Scope

- **User authentication / authorization** — The app is used by a small, trusted Solutions Delivery team on the internal network. Auth can be added later if needed.
- **Multi-user concurrent editing** — SQLite with a single-server deployment does not support concurrent writes from multiple users editing the same exercise simultaneously. Last-write-wins is acceptable for this team size.
- **Exercise history / audit log** — No change tracking or version history for exercise modifications.
- **Data export** — No CSV/PDF export of exercise data (can be added in a future iteration).
- **Migration of existing localStorage data** — Users will manually re-create any in-progress exercises. The localStorage data model is identical, so a one-time migration utility could be added later if needed.
- **Deployment automation** — No CI/CD pipeline or infrastructure-as-code. The app is deployed manually.

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| S1 | All five API endpoints function correctly | Manual testing with HTTP client (e.g., curl or Postman) confirms CRUD operations |
| S2 | Exercise data persists across browser sessions | Create an exercise, close browser, reopen — data is present |
| S3 | Multiple exercises can coexist | Create 3+ exercises, verify all are listed and individually loadable |
| S4 | Auto-save works with visual feedback | Edit an exercise, observe save indicator cycling through Saving → Saved |
| S5 | Error handling works | Stop the API server, make a change, observe Error state in save indicator |
| S6 | Dev workflow is seamless | `npm run dev` starts both Vite and Express; hot reload works for frontend changes |
| S7 | Production build works | `npm run build` + `npm start` serves the app with API from a single Express process |
| S8 | Existing functionality preserved | All current features (VPG catalog, application/server selection, status tracking, search) work identically |

---

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|
| Q1 | Should the Express server port be configurable via environment variable, or is a hardcoded default (e.g., 3001) sufficient? | Developer | Pending — recommend `PORT` env var with default `3001` |
| Q2 | Should the SQLite database path be configurable via environment variable for deployment flexibility? | Developer | Pending — recommend `DB_PATH` env var with default `./data/exercises.db` |

---

## Technical Context

### Database Schema

A single `exercises` table:

```sql
CREATE TABLE IF NOT EXISTS exercises (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  coordinator TEXT NOT NULL DEFAULT '',
  start_date  TEXT NOT NULL DEFAULT '',
  end_date    TEXT NOT NULL DEFAULT '',
  ready_by_date TEXT NOT NULL DEFAULT '',
  notes       TEXT NOT NULL DEFAULT '',
  plan_data   TEXT NOT NULL DEFAULT '{}',
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
```

The `plan_data` column stores a JSON object with this shape:

```typescript
{
  selectedApplications: string[];
  selectedServers: Record<string, string[]>;
  applicationStatuses: Record<string, ReadinessStatus>;
  applicationNotes: Record<string, string>;
}
```

### API Endpoints

| Method | Path | Request Body | Response |
|--------|------|-------------|----------|
| `GET` | `/api/exercises` | — | `ExerciseSummary[]` (id, name, coordinator, dates, timestamps) |
| `GET` | `/api/exercises/:id` | — | `ExercisePlan` (full record including plan_data) |
| `POST` | `/api/exercises` | `ExercisePlan` (without id) | `ExercisePlan` (with assigned id) |
| `PUT` | `/api/exercises/:id` | `ExercisePlan` | `ExercisePlan` (updated) |
| `DELETE` | `/api/exercises/:id` | — | 204 No Content |

### Development Architecture

```
Browser (localhost:5173)
  ├── React SPA (Vite dev server)
  └── /api/* ──proxy──► Express API (localhost:3001)
                           └── SQLite (data/exercises.db)
```

### Production Architecture

```
Browser
  └── Express (localhost:3001)
        ├── Static files (dist/)
        └── /api/* ──► SQLite (data/exercises.db)
```

### New Dependencies

| Package | Purpose |
|---------|---------|
| `express` | HTTP framework for the API server |
| `better-sqlite3` | Synchronous SQLite3 driver for Node.js |
| `@types/express` | TypeScript types for Express (devDependency) |
| `@types/better-sqlite3` | TypeScript types for better-sqlite3 (devDependency) |
| `concurrently` | Run Vite and Express dev servers simultaneously (devDependency) |

### Suggested File Structure

```
server/
  index.ts          — Express app entry point
  db.ts             — SQLite connection + schema init
  routes/
    exercises.ts    — CRUD route handlers
src/
  hooks/
    useExercisePlan.ts   — Refactored to use API instead of localStorage
    useExercises.ts      — New hook for exercise list CRUD
    useAutoSave.ts       — New hook for debounced auto-save logic
  components/
    ExerciseManager.tsx  — New component: exercise list + create/delete
    SaveIndicator.tsx    — New component: save status display
  utils/
    api.ts               — Fetch wrapper for /api/exercises endpoints
    exerciseStorage.ts   — Deprecated (keep temporarily for reference)
data/
  exercises.db           — SQLite database file (gitignored)
```

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2025-04-15 | 🔍 Business Analyst | Initial draft |
