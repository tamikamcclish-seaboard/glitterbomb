# HAT Voting V3 — Technical Plan

> **Status:** Draft | **Authors:** ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer | **Validated by:** 🏛️ Architect | **Date:** 2026-04-06

---

## Architecture Overview

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        Azure Static Web Apps (SWA)                         │
│                                                                            │
│   ┌──────────────────────────────┐    ┌─────────────────────────────────┐  │
│   │       SWA Auth Layer         │    │      React SPA (Vite build)     │  │
│   │  /.auth/login/aad            │◄──►│  AppContext + useSocket hook    │  │
│   │  /.auth/me                   │    │  REST fetch via api/index.ts    │  │
│   └──────────────┬───────────────┘    └────────────────────────────────┘  │
│                  │                                    │                    │
│              Entra ID                         /api/* proxy                 │
│              redirect                      WSS upgrade                     │
└──────────────────┼────────────────────────────────────┼────────────────────┘
                   │                                    │
                   ▼                                    ▼
          ┌─────────────────┐          ┌───────────────────────────────────┐
          │  Microsoft       │          │       Azure App Service           │
          │  Entra ID        │          │       Node.js 20 LTS              │
          │  (tenant auth)   │          │                                   │
          └─────────────────┘          │  ┌─────────────────────────────┐  │
                                        │  │  Express 4.x (REST /api/*)  │  │
                                        │  ├─────────────────────────────┤  │
                                        │  │  Socket.IO 4.x (WSS / /)   │  │
                                        │  ├─────────────────────────────┤  │
                                        │  │  requireAuth middleware      │  │
                                        │  │  requireAdmin middleware     │  │
                                        │  └──────────────┬──────────────┘  │
                                        │                 │                 │
                                        │  ┌──────────────▼──────────────┐  │
                                        │  │  better-sqlite3             │  │
                                        │  │  /home/data/hat-voting.db   │  │
                                        │  │  (Embedded — SQLite)        │  │
                                        │  └─────────────────────────────┘  │
                                        └───────────────────────────────────┘
```

**Data flow summary:**
1. User hits SWA URL → SWA redirects unauthenticated users to `/.auth/login/aad` (Entra ID)
2. After sign-in, SWA injects `x-ms-client-principal` header on all proxied API requests
3. React SPA fetches initial state via `GET /api/state` on mount; `POST /api/me` auto-registers on first visit
4. Socket.IO WebSocket established at session start; server pushes `state:update` to all clients on every mutation
5. Admin sockets receive additional `tally:update` events; participant sockets never see vote counts

---

## Tech Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Frontend framework** | React | 18.x | SPA component model |
| **Frontend language** | TypeScript | 5.x (strict) | Type safety |
| **Frontend build tool** | Vite | 5.x | Dev server + production bundler |
| **Frontend state** | React Context + useReducer | — | AppState (SET_STATE, SET_CELEBRATION_FIRED) |
| **Frontend real-time** | socket.io-client | 4.x | Receives server-push events |
| **Frontend hosting** | Azure Static Web Apps | Standard SKU | SWA built-in auth + API proxy + CDN |
| **Backend runtime** | Node.js | 20 LTS | Server runtime |
| **Backend language** | TypeScript | 5.x (strict) | Type safety |
| **Backend framework** | Express | 4.x | REST API routing |
| **Backend real-time** | Socket.IO | 4.x | WebSocket server |
| **Backend ORM/DB** | better-sqlite3 | latest stable | Synchronous SQLite driver |
| **Session management** | express-session | latest stable | Admin session state |
| **CORS** | cors | latest stable | Origin restriction to SWA URL |
| **Config** | dotenv | latest stable | Environment variable loading |
| **Backend hosting** | Azure App Service | Free F1 (Linux) | Node.js runtime host |
| **Persistence** | SQLite | 3.x (via better-sqlite3) | Embedded single-file database |
| **Infrastructure** | Azure Bicep | latest | Infrastructure-as-code |
| **Dev server (backend)** | ts-node-dev | latest stable | Hot-reload TypeScript dev server |
| **Identity provider** | Microsoft Entra ID | — | SWA built-in auth (`/.auth/login/aad`) |

---

## Component: Backend (Node.js + Express + Socket.IO)

**Owner: ⚡ Developer**

### Source Structure

```
backend/
├── src/
│   ├── index.ts                  — Express + Socket.IO server entry point
│   ├── routes/
│   │   ├── me.ts                 — GET /api/me (auto-register)
│   │   ├── state.ts              — GET /api/state
│   │   ├── draw.ts               — POST /api/draw/one|all
│   │   ├── vote.ts               — POST /api/vote
│   │   ├── voting.ts             — POST /api/voting/open|close|announce|hide|mode
│   │   ├── participants.ts       — GET/POST/DELETE /api/participants, return, mark-winner
│   │   ├── categories.ts         — GET/POST/DELETE /api/categories
│   │   ├── history.ts            — GET /api/history
│   │   ├── admin.ts              — POST /api/admin/login|logout
│   │   ├── week.ts               — POST /api/week/close|reset|wipe
│   │   └── export.ts             — GET /api/export/csv|raw
│   ├── db/
│   │   └── setup.ts              — Table creation, seed settings + default categories
│   ├── socket/
│   │   └── index.ts              — Socket.IO lifecycle, adminSockets Set, event emitters
│   └── middleware/
│       ├── requireAuth.ts        — Validates x-ms-client-principal header → req.user
│       └── requireAdmin.ts       — Checks req.session.isAdmin === true
├── data/                         — SQLite file (gitignored)
├── package.json
├── tsconfig.json
└── .env.example
```

---

### Database Schema (SQLite)

All tables created in `db/setup.ts` with `CREATE TABLE IF NOT EXISTS`.

#### `settings`

```sql
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

Seed rows (inserted only when table is empty):

| key | default value |
|-----|--------------|
| `current_week` | `"1"` |
| `voting_open` | `"0"` |
| `winners_announced` | `"0"` |
| `voting_mode` | `"cant_self_vote"` |
| `exclude_previous_winners` | `"0"` |

#### `participants`

```sql
CREATE TABLE IF NOT EXISTS participants (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  entra_id                TEXT    NOT NULL UNIQUE,
  name                    TEXT    NOT NULL,
  in_hat                  INTEGER NOT NULL DEFAULT 1,   -- 0|1 boolean
  manual_previous_winner  INTEGER NOT NULL DEFAULT 0    -- 0|1 boolean
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_participants_name_ci
  ON participants (name COLLATE NOCASE);
```

#### `drawn`

```sql
CREATE TABLE IF NOT EXISTS drawn (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  participant_name TEXT    NOT NULL,
  draw_order       INTEGER NOT NULL
);
```

#### `categories`

```sql
CREATE TABLE IF NOT EXISTS categories (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT    NOT NULL UNIQUE
    CHECK (length(name) >= 1 AND length(name) <= 100)
);
```

Seed rows (inserted only when table is empty):
`"Most Creative"`, `"Best Execution"`, `"Most Impactful"`, `"Best Teamwork"`

#### `votes`

```sql
CREATE TABLE IF NOT EXISTS votes (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id     INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  voter_name      TEXT    NOT NULL,
  voted_for_name  TEXT    NOT NULL,
  UNIQUE (category_id, voter_name)    -- enforces vote locking; INSERT fails → 409
);
```

#### `history`

```sql
CREATE TABLE IF NOT EXISTS history (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  week        INTEGER NOT NULL,
  drawn_names TEXT    NOT NULL,   -- JSON TEXT array
  results     TEXT    NOT NULL    -- JSON TEXT: { categoryName: { winner, tally } }
);
```

---

### REST API Reference

All endpoints prefixed `/api/`. All routes behind `requireAuth` unless noted.

#### Authentication / Identity

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/me` | requireAuth | Reads `x-ms-client-principal`; auto-creates participant record on first visit; returns `{ name, entra_id, in_hat, manual_previous_winner }` |
| GET | `/api/state` | requireAuth | Returns full composite state: `{ week, voting_open, winners_announced, voting_mode, exclude_previous_winners, participants[], drawn[], categories[], votes{}, history[] }` |

#### Admin Session

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/admin/login` | requireAuth | Body: `{ password }`; SHA-256 hash with `timingSafeEqual`; sets `req.session.isAdmin = true`; if `X-Socket-Id` header present, adds socket to `adminSockets` set |
| POST | `/api/admin/logout` | requireAuth | Destroys session; removes socket from `adminSockets` if header present |

#### Draw

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/draw/one` | requireAdmin | Atomically selects one random eligible participant (transaction: INSERT drawn + UPDATE in_hat=0); broadcasts `state:update` |
| POST | `/api/draw/all` | requireAdmin | Fisher-Yates shuffle of eligible pool; draws all in transaction; broadcasts `state:update` |

#### Voting Controls

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/voting/open` | requireAdmin | Sets `voting_open=1`, `winners_announced=0`; broadcasts `state:update` |
| POST | `/api/voting/close` | requireAdmin | Sets `voting_open=0`; broadcasts `state:update` |
| POST | `/api/voting/announce` | requireAdmin | Sets `winners_announced=1`; broadcasts `state:update` + `winners:announced` |
| POST | `/api/voting/hide` | requireAdmin | Sets `winners_announced=0`; broadcasts `state:update` |
| POST | `/api/voting/mode` | requireAdmin | Body: `{ mode: 'cant_self_vote' \| 'drawn_cant_vote' \| 'free_vote' }`; validates enum; broadcasts `state:update` |

#### Voting

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/vote` | requireAuth | Body: `{ category_id, voted_for_name }`; validates `voting_open`, drawn list, voting mode rules server-side; INSERT fails silently produces 409 if already voted (UNIQUE constraint); broadcasts `tally:update` to admin sockets |

#### Participants

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/participants` | requireAuth | Returns all participants with status |
| POST | `/api/participants` | requireAdmin | Body: `{ name }`; duplicate (case-insensitive) → 409 |
| DELETE | `/api/participants/:id` | requireAdmin | Cascade: DELETE votes (voter + target), drawn, participants in one transaction |
| POST | `/api/participants/:id/return` | requireAdmin | Sets `in_hat=1` for drawn participants |
| POST | `/api/participants/:id/mark-winner` | requireAdmin | Sets `manual_previous_winner=1` |
| POST | `/api/participants/:id/unmark-winner` | requireAdmin | Sets `manual_previous_winner=0` |

#### Categories

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/categories` | requireAuth | Returns all categories |
| POST | `/api/categories` | requireAdmin | Body: `{ name }`; validated 1–100 chars; duplicate → 409 |
| DELETE | `/api/categories/:id` | requireAdmin | `ON DELETE CASCADE` removes all votes for this category automatically |

#### History

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/history` | requireAdmin | Returns all history entries, reverse-chronological order |

#### Week Management

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/week/close` | requireAdmin | 11-step `BEGIN IMMEDIATE` transaction: capture history → clear drawn + votes → reset settings → increment week → set all in_hat=1; broadcasts `state:update` |
| POST | `/api/week/reset` | requireAdmin | Clears drawn + votes; sets voting_open=0; sets all in_hat=1; no week increment; broadcasts `state:update` |
| POST | `/api/week/wipe` | requireAdmin | Requires `{ confirmed: true }` in body; resets all state to seed defaults; broadcasts `state:update` |

#### Export

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/export/csv` | requireAdmin | Returns `text/csv` download; columns: `Week, Category, Candidate, Votes, Winner` |
| GET | `/api/export/raw` | requireAdmin | Returns full JSON state snapshot |

---

### Socket.IO Event Model

Single default namespace `/`. Shared with Express HTTP server.

**Server-side admin tracking:**

```typescript
const adminSockets: Set<string> = new Set();

io.use((socket, next) => {
  // attach session middleware so socket can read session.isAdmin
  sessionMiddleware(socket.request, {} as any, next);
});

io.on('connection', (socket) => {
  if ((socket.request as any).session?.isAdmin) {
    adminSockets.add(socket.id);
  }
  socket.on('disconnect', () => adminSockets.delete(socket.id));
});
```

**Events emitted by server:**

| Event | Recipients | Payload | Trigger |
|-------|-----------|---------|---------|
| `state:update` | All sockets (broadcast) | Full state object (same shape as `GET /api/state`) | Every state mutation |
| `winners:announced` | All sockets (broadcast) | `{}` | POST `/api/voting/announce` |
| `tally:update` | Admin sockets only | `{ [categoryId]: { [candidateName]: voteCount }, participationRate: number }` | POST `/api/vote` |

**Admin socket registration (inline after login):**

```typescript
// In POST /api/admin/login route handler, after successful verify:
const socketId = req.headers['x-socket-id'] as string;
if (socketId && io.sockets.sockets.has(socketId)) {
  adminSockets.add(socketId);
}
```

---

### Middleware

#### `requireAuth`

Reads the `x-ms-client-principal` header (base64 JSON injected by SWA). Decodes and extracts `objectId` and `userDetails` (display name). Populates `req.user = { userId, name }`.

- Returns `401` if header is missing or unparseable.
- **Dev bypass:** When `NODE_ENV=development`, reads `X-Dev-User` header instead: `{ "name": "Test User", "userId": "dev-user-1" }`.
- **Security:** Never accepts identity claims from the request body.

#### `requireAdmin`

Checks `req.session.isAdmin === true`. Returns `403` if not. Applied to all admin-only routes on top of `requireAuth`.

---

### Business Logic

| Logic | Implementation |
|-------|---------------|
| **Winner calculation** | Group `votes` by `voted_for_name` filtered to a category; sort by count DESC then name ASC (alphabetical tie-break — deterministic, no randomness) |
| **Previous winner exclusion** | UNION of: (a) all `participant_name` values appearing as winners in any `history.results` JSON, and (b) all `participants` with `manual_previous_winner=1` |
| **Eligible draw pool** | `participants WHERE in_hat=1` minus previous winners when `exclude_previous_winners=1` |
| **Random draw (one)** | `SELECT ... ORDER BY RANDOM() LIMIT 1` wrapped in `BEGIN IMMEDIATE` transaction |
| **Random draw (all)** | Fisher-Yates shuffle of in-memory eligible array; `BEGIN IMMEDIATE` transaction writes all rows |
| **Week close** | Single `BEGIN IMMEDIATE` transaction, 11 steps: record history → clear drawn → clear votes → reset settings flags → increment `current_week` → set all `in_hat=1` |
| **Participant delete cascade** | Explicit transaction: DELETE from `votes` (voter_name = name AND voted_for_name = name), DELETE from `drawn`, DELETE from `participants` |
| **Vote lock** | `INSERT INTO votes` — DB UNIQUE constraint on `(category_id, voter_name)` rejects duplicate; backend catches and returns 409 |
| **Voting mode enforcement** | `cant_self_vote`: reject if voter_name = voted_for_name. `drawn_cant_vote`: reject if voter appears in `drawn`. `free_vote`: no restrictions beyond requiring `voting_open=true` |

---

## Component: Frontend (React SPA)

**Owner: ⚡ Developer + 🎨 Designer**

### Source Structure

```
frontend/
├── src/
│   ├── main.tsx                    — ReactDOM.createRoot entry point
│   ├── App.tsx                     — Auth guard + view router (no React Router)
│   ├── index.css                   — Design system CSS custom properties + global styles
│   ├── types/
│   │   └── index.ts                — All shared TypeScript types (AppState, Participant, Category, Vote, etc.)
│   ├── context/
│   │   └── AppContext.tsx          — AppState provider + reducer (SET_STATE, SET_CELEBRATION_FIRED)
│   ├── hooks/
│   │   ├── useSocket.ts            — Socket.IO connection; dispatches state:update / winners:announced
│   │   └── useAuth.ts              — Fetches /.auth/me; returns clientPrincipal (userId + name)
│   ├── api/
│   │   └── index.ts                — Typed fetch wrappers for every REST endpoint
│   ├── pages/
│   │   ├── LandingPage.tsx         — "Sign in with Microsoft" card; shown when /.auth/me returns null
│   │   ├── ParticipantPage.tsx     — Pool + Drawn + Voting + Winners panels (participant view)
│   │   ├── AdminLoginPage.tsx      — Admin password gate
│   │   └── AdminPage.tsx           — Tab shell (6 tabs); isAdmin local state only
│   └── components/
│       ├── Header.tsx              — App name + user display name
│       ├── StatusBadge.tsx         — Voting open/closed/announced indicator
│       ├── ConfirmModal.tsx        — Reusable two-step confirmation dialog (used by Wipe, Close Week)
│       ├── CelebrationBanner.tsx   — One-time confetti/animation on winners:announced
│       ├── participant/
│       │   ├── PoolPanel.tsx       — Eligible pool list (alphabetical)
│       │   ├── DrawnPanel.tsx      — Drawn list (draw order)
│       │   ├── VotingPanel.tsx     — Per-category vote inputs; locks on cast
│       │   └── WinnersPanel.tsx    — Per-category winner display (when winners_announced)
│       └── admin/
│           ├── DrawTab.tsx         — Pool count, exclude toggle, Draw One/All, drawn list
│           ├── VotingTab.tsx       — Mode selector, open/close/announce/hide; live tally
│           ├── CategoriesTab.tsx   — Add/delete categories
│           ├── ParticipantsTab.tsx — Add/delete/return/mark-winner participants; status badges
│           ├── HistoryTab.tsx      — Past weeks; reverse-chronological
│           └── WeekManagementTab.tsx — Close/Reset/Wipe with confirmation dialogs
├── public/
├── staticwebapp.config.json
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

### Screen–Component Map

| Screen | Component Path | Shown When |
|--------|---------------|-----------|
| Sign-in / Landing | `pages/LandingPage.tsx` | `/.auth/me` returns null (unauthenticated) |
| Participant view | `pages/ParticipantPage.tsx` | Authenticated, non-admin view |
| Admin password gate | `pages/AdminLoginPage.tsx` | User navigates to admin; not yet admin |
| Admin — Draw | `components/admin/DrawTab.tsx` | Admin tab 1 |
| Admin — Voting | `components/admin/VotingTab.tsx` | Admin tab 2 |
| Admin — Categories | `components/admin/CategoriesTab.tsx` | Admin tab 3 |
| Admin — Participants | `components/admin/ParticipantsTab.tsx` | Admin tab 4 |
| Admin — History | `components/admin/HistoryTab.tsx` | Admin tab 5 |
| Admin — Week Mgmt | `components/admin/WeekManagementTab.tsx` | Admin tab 6 |
| Winners celebration | `components/CelebrationBanner.tsx` | `winners_announced=true` + not fired this session |

---

### State Management

#### AppContext (`context/AppContext.tsx`)

```typescript
type CurrentView = 'landing' | 'participant' | 'adminlogin' | 'admin';

interface AppState {
  currentView: CurrentView;
  celebrationFired: boolean;
  state: ServerState | null;   // mirrors GET /api/state response
}

type Action =
  | { type: 'SET_STATE'; payload: ServerState }
  | { type: 'SET_CELEBRATION_FIRED' };
```

**Key rules:**
- All server state (pool, drawn, voting_open, etc.) lives in `AppState.state`; never duplicated in component local state for persistent data
- `currentView` is the only navigation state — no React Router
- `isAdmin` lives in `AdminPage` local state only — NOT in context, NOT in AppContext, NOT persisted beyond the browser session
- `tally:update` payload is consumed in `VotingTab` local state only (not stored in AppContext — it's admin-only data)
- `celebrationFired` is set once per session on `winners:announced`; prevents re-trigger on reconnect

#### `useSocket` hook

- Establishes Socket.IO connection on mount (auto-reconnect enabled)
- On `state:update` → `dispatch({ type: 'SET_STATE', payload })`
- On `winners:announced` → if not `celebrationFired` → show `CelebrationBanner` → `dispatch({ type: 'SET_CELEBRATION_FIRED' })`
- `tally:update` → passed via callback prop to `VotingTab` (not dispatched to context)

#### `useAuth` hook

- Fetches `/.auth/me` on mount
- Returns `{ userId, name } | null`
- If null → `App.tsx` renders `LandingPage`
- After auth confirmed → `App.tsx` calls `POST /api/me` (auto-register; no body)

---

### State Mutation Pattern

```
User action
    → api/index.ts fetch (REST call)
        → Backend mutates DB
        → Backend broadcasts state:update via Socket.IO
            → useSocket → dispatch(SET_STATE)
                → All components re-render from AppContext
```

No optimistic updates. No client-side state manipulation. Server is always authoritative.

---

### SWA Auth Integration

```typescript
// useAuth.ts
const response = await fetch('/.auth/me');
const data = await response.json();
const principal = data.clientPrincipal;
// principal.userId    → Entra object ID
// principal.userDetails → display name
```

- If `principal` is null → user is not authenticated → `App.tsx` shows `LandingPage`
- `LandingPage` shows a "Sign in with Microsoft" link pointing to `/.auth/login/aad`
- SWA redirects unauthenticated requests to `/.auth/login/aad` automatically (from `staticwebapp.config.json`)

---

### `staticwebapp.config.json`

Located at `frontend/staticwebapp.config.json` (SWA root).

```json
{
  "auth": {
    "identityProviders": {
      "azureActiveDirectory": {
        "userDetailsClaim": "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name",
        "registration": {
          "openIdIssuer": "https://login.microsoftonline.com/{tenantId}/v2.0"
        }
      }
    }
  },
  "routes": [
    { "route": "/api/*", "allowedRoles": ["authenticated"] },
    { "route": "/*",     "allowedRoles": ["authenticated"] }
  ],
  "responseOverrides": {
    "401": { "redirect": "/.auth/login/aad", "statusCode": 302 }
  },
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/api/*", "/*.{css,js,png,ico}"]
  }
}
```

> **🏗️ Platform Engineer action required:** Replace `{tenantId}` with the actual Azure AD tenant ID before deploying. Do not commit the placeholder.

---

### Vite Configuration

```typescript
// vite.config.ts
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:3001',
      changeOrigin: true
    }
  }
}
```

Frontend dev server: port 5173. Backend dev server: port 3001.

---

### Design System

CSS custom properties defined in `index.css`:

| Token | Value | Usage |
|-------|-------|-------|
| `--color-primary` | `#02519B` | Buttons, links, panel headers |
| `--color-accent` | `#F0682E` | CTA highlights, celebration |
| `--color-surface` | `#FFFFFF` | Card backgrounds |
| `--color-border` | `#E2E8F0` | Panel borders |
| `--color-text` | `#1A202C` | Body text |
| `--color-muted` | `#718096` | Labels, secondary text |

Font: **Inter** via Google Fonts CDN. Responsive breakpoint: **768px**.

---

## Component: Infrastructure

**Owner: 🏗️ Platform Engineer**

### Azure Resources

| Resource | Name | SKU / Config |
|----------|------|-------------|
| Resource group | `rg-hatvoting-dev` | — |
| App Service Plan | `asp-hatvoting-dev` | Free F1, Linux |
| App Service | `app-hatvoting-dev` | Node.js 20 LTS, single instance |
| Static Web Apps | `swa-hatvoting-dev` | Standard SKU (required for linked backend) |

**Critical constraints:**
- App Service instance count: **1 — never scale out** (SQLite incompatibility with multi-instance)
- Always On: **Not configured** (cold starts accepted; spin-up/spin-down usage pattern; F1 tier does not support Always On)
- App Service must not be directly publicly routable — all traffic flows through SWA API proxy

---

### Bicep Structure

```
infra/
├── main.bicep                    — Top-level orchestration; deploys appservice first, then SWA
├── modules/
│   ├── appservice.bicep          — App Service Plan (F1 Linux) + App Service (Node 20 LTS)
│   └── swa.bicep                 — Static Web App (Standard) + linkedBackends resource → App Service
└── parameters/
    └── dev.bicepparam             — Environment-specific parameter values
```

**Deployment order:** App Service must deploy before SWA so SWA's `linkedBackends` resource can reference the App Service resource ID.

---

### App Service Application Settings

| Setting | Source | Notes |
|---------|--------|-------|
| `ADMIN_PASSWORD_HASH` | Secure parameter (Bicep `@secure()`) | SHA-256 hash of chosen admin password. Never in source control. |
| `SESSION_SECRET` | Secure parameter (Bicep `@secure()`) | Random high-entropy string for express-session cookie signing |
| `FRONTEND_URL` | Set post-deploy or second Bicep pass | SWA URL — required for CORS origin restriction |
| `PORT` | `8080` | Express listen port (App Service routes to this port) |
| `NODE_ENV` | `production` | Disables dev auth bypass |
| `SQLITE_PATH` | `/home/data/hat-voting.db` | Persisted App Service disk mount |
| `WEBSITE_NODE_DEFAULT_VERSION` | `~20` | Node.js version pin |

---

### Local Development Setup

**Backend:**

```bash
cd backend
cp .env.example .env   # populate ADMIN_PASSWORD_HASH, SESSION_SECRET, etc.
npm install
npm run dev            # ts-node-dev, port 3001
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev            # Vite, port 5173; /api/* proxied to localhost:3001
```

**Dev auth bypass (`NODE_ENV=development`):**

`requireAuth` middleware reads `X-Dev-User` header instead of `x-ms-client-principal`:

```
X-Dev-User: {"name":"Test User","userId":"dev-user-1"}
```

No SWA or Entra ID required for local development.

**`.env.example` documents:**

```
ADMIN_PASSWORD_HASH=   # SHA-256 hash (hex) of your chosen admin password
SESSION_SECRET=        # Random string, min 32 chars
FRONTEND_URL=          # http://localhost:5173 for local dev
PORT=3001
NODE_ENV=development
SQLITE_PATH=./data/hat-voting.db
CORS_ORIGIN=http://localhost:5173
```

**Gitignore requirements:**

```
source/hat-voting-v3/backend/data/
source/hat-voting-v3/backend/.env
source/hat-voting-v3/frontend/dist/
source/hat-voting-v3/backend/dist/
```

---

## Design Principles

PLATFORM.md prescribes `DDD: No`. DDD items (DD1–DD5) and service architecture items (SA1–SA6) are not applicable.

| # | Principle | How This Project Addresses It |
|---|-----------|------------------------------|
| DC1 | **Policy over Preference** | All technology choices follow PLATFORM.md. Backend uses better-sqlite3 (not an ORM) per the embedded-tier SQLite decision. Frontend uses native fetch per the no-axios decision. Approved skills (design-principles, security-architecture, identity-auth, fabric-standards) govern each component. |
| DC2 | **Build for Change** | Voting mode, categories, and settings are all table-driven (no hardcoded enum values in UI). `ADMIN_PASSWORD_HASH` is env-var-driven. Vite proxy is configurable. API versioning: all routes under `/api/`; no versioning scheme needed in V3 (single-tenant, coordinated deploys). Extension point: categories table allows new vote categories without schema changes. |
| DC3 | **DRY** | Shared types in `types/index.ts` — single definition of `AppState`, `Participant`, `Category`, etc. used by all components. `api/index.ts` centralizes all fetch calls — no inline fetches in components. State update flow (REST → socket broadcast → dispatch) is a single pattern applied uniformly — no component-specific polling or refresh logic. Bicep modules reused for App Service + SWA resource groups. |
| DC4 | **KISS** | No ORM — better-sqlite3 prepared statements are direct and readable. No React Router — `currentView` enum in AppContext covers 4 views with zero routing library overhead. No separate message queue for real-time — Socket.IO on the same server is sufficient for ≤50 users. DDD explicitly declined (PLATFORM.md). Service layer not introduced — Express route handlers call SQLite directly via a thin `db/setup.ts` module. Complexity justified only by actual requirements. |
| DC5 | **YAGNI** | All features trace to SPEC.md functional requirements (F1–F55). Excluded explicitly: email notifications (out of scope), audit logging (out of scope), bulk import UI (out of scope), backup automation (deferred to Phase 2), category pagination (deferred to Phase 2), multiple admin accounts (excluded by spec). No speculative features implemented. |
| DC6 | **Separation of Concerns** | **Presentation:** React SPA (renders state, captures user input, triggers REST calls). **Business logic:** Express route handlers (vote locking, draw algorithm, winner calculation, voting mode enforcement). **Persistence:** `db/setup.ts` + better-sqlite3 statements (no business logic in DB layer). **Auth:** `requireAuth` and `requireAdmin` middleware isolated in `middleware/` — no auth logic in route handlers. **Real-time:** Socket.IO emitters isolated in `socket/index.ts`. |
| DC7 | **Encapsulation** | Frontend never constructs raw `fetch` calls — all HTTP interaction goes through `api/index.ts` typed wrappers. Backend routes never access SQLite directly in-file — all DB operations through prepared statements from a shared db module. `requireAuth` hides the `x-ms-client-principal` header parsing behind a clean `req.user` interface. Socket emitter helpers in `socket/index.ts` hide `adminSockets` set management from route handlers. |
| DC8 | **Loose Coupling** | Frontend and backend communicate only via documented REST contracts and Socket.IO event schemas — no shared code between tiers. SWA auth layer is independent of application business logic. Backend could be replaced (e.g., migrated to MySQL) without any frontend code changes. `staticwebapp.config.json` configuration is independent of application code. Component dependencies flow in one direction (pages → components → hooks → context/api). |
| DC9 | **Single Source of Truth** | **Application state:** SQLite database is the authoritative source. Socket.IO `state:update` replaces ALL local state on every client — no client-side state drift. **Configuration:** `.env` file (local) / App Service Configuration (production) — never duplicated in code. **Types:** `types/index.ts` — single definition point. **API contracts:** Backend route handlers define the shape; `api/index.ts` mirrors them exactly. **Requirements:** SPEC.md is authoritative; PLAN.md references it, does not restate it. |

---

## Testing Strategy

**Owner: 🧪 Tester**

### Test Levels

#### Unit Tests — Business Logic

Target: backend business logic functions extracted as pure functions or testable units.

| Test Area | What to Test |
|-----------|-------------|
| Winner calculation | Correct winner by vote count; alphabetical tie-break (A before B with equal votes); single-vote category; zero-vote category (no winner) |
| Previous winner exclusion | History-derived winners excluded; `manual_previous_winner=1` excluded; union of both; no exclusion when `exclude_previous_winners=0` |
| Voting mode enforcement | `cant_self_vote`: reject self-vote; allow others. `drawn_cant_vote`: reject drawn participant voting; allow non-drawn. `free_vote`: allow all combinations |
| Draw eligibility | Correct pool includes only `in_hat=1` participants; correctly excludes previous winners when setting enabled |
| Week close logic | History entry captures correct week, drawn_names, results; week increments; in_hat reset; drawn/votes cleared |
| SHA-256 admin password | Hash matches expected value; timing-safe compare used (no short-circuit) |
| Category name validation | 1-char accepted; 100-char accepted; 0-char rejected; 101-char rejected; non-string rejected |

**Framework:** Vitest (co-located with backend source, TypeScript-native)

#### Integration Tests — REST API

Target: full HTTP request → SQLite → response cycle using a test database.

| Test Area | Scenarios |
|-----------|----------|
| `POST /api/admin/login` | Correct password → 200, session set; wrong password → 401; missing password → 400 |
| `GET /api/me` | First visit → participant created; second visit → existing record returned; missing header → 401 |
| `POST /api/vote` | Success → 200; duplicate vote → 409; voting closed → 400; invalid candidate → 400; voting mode rejected → 403 |
| `POST /api/draw/one` | Draws eligible participant; drawn participant removed from pool; empty pool → 400 |
| `POST /api/week/close` | History entry created; state reset; week incremented; atomic (verify all 11 steps) |
| `DELETE /api/participants/:id` | Cascade: votes removed; drawn removed; participant removed |
| `POST /api/categories` | Duplicate name → 409; name > 100 chars → 400; valid → 201 |
| `POST /api/week/wipe` | Without `confirmed: true` → 400; with confirmed → full reset |
| Admin-only routes | All requireAdmin routes return 403 without admin session |
| Auth-required routes | All requireAuth routes return 401 without principal header |

**Framework:** Vitest + Supertest (in-process Express server, isolated test SQLite database per test suite)

#### E2E Tests — User Journeys

Target: the three SPEC.md user journeys in a real browser against a running local stack.

| Journey | Key Assertions |
|---------|---------------|
| **Journey 1 — Participant Sign-In and Voting** | Auth guard shows sign-in page when unauthenticated; participant auto-created on first call; pool updates in real time after admin draws; voting panel appears when voting opened; vote locked after first selection; winner displayed when announced |
| **Journey 2 — Admin Draw Flow** | Admin password gate blocks without password; Draw One reduces pool by 1; Draw All clears pool; tally panel updates in real time as votes are cast; Announce Winners triggers celebration animation |
| **Journey 3 — Close Week** | Confirmation dialog shows correct week/drawn/winners; Close Week creates history entry; state resets; pool restored for all participants; History tab shows closed week |

**Framework:** Playwright (TypeScript); local stack (Vite dev + ts-node-dev); dev auth bypass via `X-Dev-User` header for test users

**Dev auth bypass usage in E2E:** Test runner injects `X-Dev-User` header to simulate participant and admin users without Entra ID. Two concurrent browser contexts simulate participant and admin roles.

---

### Coverage Targets

| Layer | Target |
|-------|--------|
| Business logic (unit) | 100% of voting rules, winner calculation, exclusion logic |
| REST API (integration) | All happy paths + documented error cases per endpoint |
| User journeys (E2E) | All 3 SPEC.md journeys covered end-to-end |

**100% Pass Gate:** No unit, integration, or E2E test may fail for the implementation to be considered complete. A single failing test blocks release.

---

## Security Checklist

| # | Principle | Coverage |
|---|-----------|---------|
| SC1 | **Security First** | Auth enforced at SWA layer (all routes require `authenticated` role) and at API middleware layer (`requireAuth`, `requireAdmin`). Security middleware implemented as first backend tasks — not deferred. ADMIN_PASSWORD_HASH configured before any admin routes are wired. |
| SC2 | **Observability** | Console-structured logging at App Service level (stdout → App Service log stream). Auth events logged: login, logout, failed admin auth attempts, missing principal header. Admin mutations logged with actor name. Application Insights: N/A — V3 embedded tier; full observability deferred to Phase 2. |
| SC3 | **Separation of Duties** | Frontend never touches SQLite. `requireAuth` and `requireAdmin` are separate middleware — admin access requires both. Backend handles all auth; frontend only calls REST endpoints. Route handlers do not contain auth logic. |
| SC4 | **Least Privilege** | `requireAdmin` applied only to admin-mutating routes. `requireAuth` applied to all other routes. No DB user accounts (SQLite — file owned by App Service process). App Service managed identity not used for SQLite (file-based). Admin password gives UI privilege only — no elevated OS or Azure permissions. |
| SC5 | **Zero Trust** | `requireAuth` validates `x-ms-client-principal` header on every inbound request — no implicit session trust. Admin session validated on every admin route by `requireAdmin`. Client-supplied identity claims in request body are never trusted (R-Entra mitigation). Socket admin registration validated server-side — clients cannot self-declare as admin via socket event. |
| SC6 | **Ownership** | Component ownership documented in each Component section above. PLATFORM.md documents agent ownership per risk. |
| SC7 | **Defense in Depth** | Layer 1 — SWA auth: all routes require authenticated Entra ID user. Layer 2 — `requireAuth` middleware: validates principal on every API call. Layer 3 — `requireAdmin` middleware: second-factor session check for admin routes. Layer 4 — SQLite constraints: UNIQUE on `(category_id, voter_name)` enforces vote locking at data layer; CHECK constraint on category name length. Layer 5 — CORS: restricted to SWA origin only (no wildcard). |
| SC8 | **Secure by Design** | Auth middleware, CORS configuration, and ADMIN_PASSWORD_HASH wiring are first backend implementation tasks. Security is not a "polish" milestone — it is the scaffolding on which all routes are built. Bicep templates include HTTPS-only and TLS settings by default. |
| SC9 | **Least Exposure** | Backend App Service not publicly routable directly — all API traffic flows through SWA proxy. Admin routes require second-factor (admin password) beyond Entra auth. `/api/export/csv` and `/api/export/raw` restricted to `requireAdmin`. `GET /api/history` restricted to `requireAdmin`. Only endpoints explicitly defined in the REST table are implemented — no wildcard catch-alls. |
| SC10 | **Identity** | Identity provider: **Microsoft Entra ID** via SWA built-in auth (`/.auth/login/aad`). Entra objectId used for participant deduplication. No passwords, PIN hashes, or credentials stored in SQLite. Admin password stored only as SHA-256 hash in App Service Configuration env var. No credentials in code or `.env` committed to source control. |
| SC11 | **Auditability** | Admin auth events (login, logout, failed attempts) logged to App Service stdout. State mutation events (draw, vote, week close, wipe) logged with actor Entra name and timestamp. Full audit logging (append-only table, correlation IDs) deferred to Phase 2. CSV export (F48) provides manual audit trail for event operators. |
| SC12 | **Fail Securely** | `requireAuth` returns `401` (not 500) on missing/invalid header. `requireAdmin` returns `403` on missing admin session. Admin password comparison uses Node.js `crypto.timingSafeEqual` to prevent timing attacks. Catch blocks return generic error messages to clients — no stack traces, no internal SQL errors exposed. Vote UNIQUE constraint failure returns 409 (not 500). |
| SC13 | **Data Protection** | HTTPS enforced by Azure SWA and App Service (platform default; HTTP → HTTPS redirect enabled). TLS 1.2 minimum (Azure platform default). SQLite file on App Service disk (OS-level file system). Entra `displayName` and `objectId` only — no email, no phone, no additional PII stored beyond what SWA injects (NF5). Sensitive fields never logged. |
| SC14 | **Automation** | All Azure resources provisioned via Bicep IaC — no portal click-ops for infrastructure (NF9). SWA build + deploy via GitHub Actions/Azure DevOps pipeline. `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` injected as secure Bicep parameters — never in source control. TypeScript strict mode + ts-node-dev catch type errors in CI before runtime. |
| SC15 | **App Security** | All inputs validated client-side AND server-side (NF7): category name 1–100 chars (F55), voting mode enum validation, `confirmed: true` required for wipe. better-sqlite3 prepared statements used for all DB operations — no string-concatenated SQL (parameterized queries only). CORS restricted to `FRONTEND_URL` env var value only. Express session uses `SESSION_SECRET` from env var; `httpOnly: true`, `sameSite: strict`. `x-ms-client-principal` header never accepted from client request body. |

---

## Known Risks

| # | Risk | Severity | Mitigation |
|---|------|----------|------------|
| R1 | SQLite file lost during App Service platform maintenance or accidental delete | Medium | Single instance; backup deferred to Phase 2; event operators should export CSV (F48) at end of each event as manual backup |
| R2 | Horizontal scale-out breaks SQLite (file not shared across instances) | High | Fixed at 1 instance — **scale-out must never be enabled**; document in App Service runbook; Bicep enforces `capacity: 1` |
| R3 | SHA-256 admin password hash without salt — brute-force risk if env var is exposed | Low | Hash lives only in App Service Configuration; never committed to source control; access requires Azure portal credentials; data sensitivity is low |
| R-Entra | `x-ms-client-principal` could be spoofed if backend is called directly (bypassing SWA proxy) | Medium | Backend must never accept identity from request body; App Service must not be publicly routable; SWA proxy is the mandatory ingress |
| R4 | Single shared admin password — no individual accountability | Low | Accepted per approved spec; internal use only; shared admin is an explicit requirement |
| R5 | No session expiry on admin browser session | Low | Admin must re-authenticate on page reload; closing browser clears session state |
| R6 | Socket.IO requires sticky sessions if multiple instances deployed | High | Covered by R2 mitigation (single instance mandate); ARR affinity settings are not needed and should not be enabled |
| R7 | Entra ID tenant misconfiguration could grant access to unintended external users | Low | SWA built-in auth restricts to organization's Entra tenant by default; Platform Engineer must verify tenant restriction in SWA auth configuration during deploy |

---

## Open Items

| # | Item | Resolution |
|---|------|-----------|
| OQ3 | Category count limit — no upper bound enforced; large lists (>20 categories) may produce poor voting UX | No hard limit in V3. All categories rendered in a vertical list. Phase 2 consideration: impose max 10 categories and/or paginate vote UI if stakeholders identify it post-launch. |
| OI1 | `{tenantId}` placeholder in `staticwebapp.config.json` | 🏗️ Platform Engineer must replace with actual Azure AD tenant ID before first deploy. Must not commit the placeholder value. This requires a second Bicep pass or manual post-deploy config step. |
| OI2 | `FRONTEND_URL` App Service setting requires SWA URL — unavailable until SWA is deployed | Set `FRONTEND_URL` to the SWA URL in a second Bicep pass (or post-deploy manual step) after the SWA resource exists. Backend CORS will reject all requests until this value is set correctly. |
