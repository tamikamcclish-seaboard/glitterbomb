# Development Playbook — My Kewl Todo App

> **Generated from:** Design Document + Development Guidance Skill Chain
> **Platform:** Azure Simple
> **Date:** February 22, 2026

---

## Part 1 — Shared Development Standards

### 1.1 Source Control & Branching

| Standard | Value |
|----------|-------|
| Repository structure | Monorepo (npm workspaces) — front-end, back-end, and shared package in one repo |
| Branching strategy | Trunk-based — work on `main`, short-lived feature branches when needed |
| Branch naming | `feature/description`, `bugfix/description`, `hotfix/description` |
| Commit messages | Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`) |
| Pull request rules | CI must pass; self-merge allowed (solo project) |

### 1.2 CI/CD Pipeline

| Standard | Value |
|----------|-------|
| Pipeline platform | Azure DevOps Pipelines |
| Build stages | Lint → Test → Build → Deploy |
| Environment promotion | Dev → Test → Prod |
| Deployment strategy | Direct deployment (swap slots if available on tier) |
| Infrastructure as Code | Bicep |

### 1.3 Environment Management

| Standard | Value |
|----------|-------|
| Environments | Dev, Test, Prod |
| Configuration management | App Service Application Settings (environment variables) |
| Secrets management | Azure Key Vault (referenced from App Service settings) |
| Feature flags | None — not needed for a simple personal app |

### 1.4 Azure Resource Naming Conventions

| Resource Type | Naming Pattern |
|---------------|---------------|
| Resource Groups | `rg-todo-{env}` (e.g., `rg-todo-dev`) |
| App Services | `app-todo-api-{env}` |
| Static Web Apps | `swa-todo-web-{env}` |
| SQL Databases | `sqldb-todo-{env}` |
| Key Vaults | `kv-todo-{env}` |
| Application Insights | `ai-todo-{env}` |

### 1.5 Fabric Object Naming Conventions

| Object Type | Naming Pattern |
|-------------|---------------|
| SQL Databases | `sqldb_todo_{env}` |

> **Note:** No lakehouses, pipelines, notebooks, dataflows, or semantic models are needed for this application. Fabric is used solely for the SQL Database.

### 1.6 Code Review & Quality

| Standard | Value |
|----------|-------|
| Linting | ESLint (TypeScript rules) for both front-end and back-end |
| Formatting | Prettier (consistent across all files) |
| Static analysis | CodeQL (via Azure DevOps) |
| Code coverage target | 80% line coverage |
| Documentation | JSDoc for public interfaces, README per package |

---

## Part 2 — Project Structure

```
my-kewl-app/
├── apps/
│   ├── web/                        # React.js front-end (SWA)
│   │   ├── src/
│   │   │   ├── components/         # Shared UI components (Button, Input, Modal, etc.)
│   │   │   ├── features/           # Feature modules
│   │   │   │   ├── tasks/          # Task list, task form, task filters
│   │   │   │   ├── projects/       # Project list, project form
│   │   │   │   └── tags/           # Tag management
│   │   │   ├── hooks/              # Custom React hooks
│   │   │   ├── services/           # API client services
│   │   │   ├── types/              # TypeScript type definitions
│   │   │   ├── utils/              # Utility functions
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   ├── public/
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
│   │   └── tailwind.config.ts
│   └── api/                        # Node.js back-end (App Service)
│       ├── src/
│       │   ├── modules/
│       │   │   ├── tasks/          # Task module (routes, service, repository)
│       │   │   ├── projects/       # Project module
│       │   │   └── tags/           # Tag module
│       │   ├── middleware/         # Express middleware (auth, error, logger, validation)
│       │   ├── utils/              # Utility functions (logger, config)
│       │   ├── types/              # TypeScript type definitions
│       │   └── app.ts              # Express app setup
│       ├── prisma/
│       │   ├── schema.prisma       # Prisma schema
│       │   ├── migrations/         # Database migrations
│       │   └── seed.ts             # Seed data
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   └── shared/                     # Shared types, constants, validation schemas
│       ├── src/
│       │   ├── schemas/            # Zod validation schemas
│       │   ├── types/              # Shared TypeScript types
│       │   └── constants/          # Shared constants (priorities, statuses)
│       ├── package.json
│       └── tsconfig.json
├── infra/                          # Infrastructure as Code (Bicep)
│   ├── main.bicep
│   ├── modules/
│   │   ├── app-service.bicep
│   │   ├── static-web-app.bicep
│   │   ├── key-vault.bicep
│   │   └── app-insights.bicep
│   └── parameters/
│       ├── dev.bicepparam
│       ├── test.bicepparam
│       └── prod.bicepparam
├── .azuredevops/                   # CI/CD pipeline definitions
│   ├── ci.yml
│   └── cd.yml
├── package.json                    # Workspace root
├── .eslintrc.json
├── .prettierrc
├── tsconfig.base.json
└── README.md
```

**Module-to-Folder Mapping:**

| Design Module | Front-End Location | Back-End Location |
|---------------|-------------------|-------------------|
| Task | `apps/web/src/features/tasks/` | `apps/api/src/modules/tasks/` |
| Project | `apps/web/src/features/projects/` | `apps/api/src/modules/projects/` |
| Tag | `apps/web/src/features/tags/` | `apps/api/src/modules/tags/` |
| Auth | `apps/web/src/services/auth.ts` (MSAL config) | `apps/api/src/middleware/auth.middleware.ts` |

---

## Part 3 — Front-End Standards (React.js / TypeScript)

### 3.1 React Conventions

| Convention | Standard |
|-----------|----------|
| Component style | Functional components only, no class components |
| State management | React Query (TanStack Query) for server state + React Context for UI state |
| Routing | React Router v6 |
| Form handling | React Hook Form + Zod (shared schemas from `packages/shared/`) |
| UI component library | Shadcn/ui (built on Radix UI primitives) |
| CSS approach | Tailwind CSS |

### 3.2 TypeScript Conventions

| Convention | Standard |
|-----------|----------|
| Strict mode | `strict: true` |
| Type vs Interface | Prefer interfaces for object shapes, types for unions and intersections |
| Enum handling | String unions (e.g., `type Priority = "HIGH" \| "MEDIUM" \| "LOW"`) — avoid TypeScript enums |
| Null handling | Strict null checks enabled, no non-null assertions (`!`) |

### 3.3 File & Component Naming

| Element | Convention |
|---------|-----------|
| Component files | `PascalCase.tsx` (e.g., `TaskList.tsx`) |
| Hook files | `useHookName.ts` (e.g., `useTasks.ts`) |
| Service files | `camelCase.service.ts` (e.g., `tasks.service.ts`) |
| Type files | `camelCase.types.ts` (e.g., `task.types.ts`) |
| Test files | `ComponentName.test.tsx` (e.g., `TaskList.test.tsx`) |
| Index exports | Barrel exports per feature folder (`index.ts`) |

---

## Part 4 — Back-End Standards (Node.js / TypeScript)

### 4.1 Framework & Runtime Conventions

| Convention | Standard |
|-----------|----------|
| Framework | Express.js |
| API validation | Zod (shared schemas from `packages/shared/`) |
| Error handling | Centralized error middleware with custom error classes |
| Authentication middleware | Custom JWT middleware using `jsonwebtoken` + JWKS from Entra ID |
| Logging library | pino (structured JSON) |
| Environment config | dotenv + typed config module (`utils/config.ts`) |
| Module system | ESM (`"type": "module"` in package.json) |
| Path aliases | `@modules/`, `@middleware/`, `@utils/`, `@types/` |
| Dependency injection | Manual constructor injection |
| Build tool | tsx (for dev), tsc (for production build) |

### 4.2 Back-End Module Structure

Each module follows this structure:

```
modules/{module-name}/
├── {name}.routes.ts        # Express route definitions
├── {name}.service.ts        # Business logic
├── {name}.repository.ts     # Data access (Prisma)
├── {name}.types.ts          # Module-specific types
└── {name}.service.test.ts   # Unit tests
```

### 4.3 File & Module Naming

| Element | Convention |
|---------|-----------|
| Module folders | kebab-case (e.g., `tasks/`) |
| Service files | `{name}.service.ts` |
| Repository files | `{name}.repository.ts` |
| Route files | `{name}.routes.ts` |
| Middleware files | `{name}.middleware.ts` |
| Type files | `{name}.types.ts` |
| Test files | `{name}.service.test.ts`, `{name}.routes.test.ts` |

---

## Part 5 — Data Access Standards

| Convention | Standard |
|-----------|----------|
| ORM / Query tool | Prisma |
| Migration approach | Prisma Migrate (`prisma migrate dev` / `prisma migrate deploy`) |
| Migration naming | Auto-generated by Prisma (timestamped, descriptive name provided) |
| Connection resilience | Prisma built-in connection pooling + retry on transient failures |
| Repository pattern | Each module has a repository that wraps Prisma calls — services never call Prisma directly |
| Transaction handling | Prisma interactive transactions (`prisma.$transaction()`) for multi-entity operations |
| Query patterns | Repository methods return typed entities; filtering/sorting via Prisma where/orderBy |

---

## Part 6 — API Standards

### 6.1 REST Standards

| Convention | Standard |
|-----------|----------|
| URL casing | kebab-case (`/api/v1/tasks`) |
| Resource naming | Plural nouns (`tasks`, `projects`, `tags`) |
| Versioning | URL path: `/api/v1/` |
| Pagination | Offset-based: `?offset=0&limit=20` (default limit 20, max 100) |
| Error response format | `{ error: { code: string, message: string, details?: any[], correlationId?: string } }` |
| Date format | ISO 8601 UTC (`2026-02-22T00:00:00.000Z`) |
| Payload casing | camelCase |
| Auth header | `Authorization: Bearer <JWT>` |

### 6.2 GraphQL Standards

N/A — REST only for Azure Simple.

---

## Part 7 — Testing Standards

### 7.1 Back-End Testing

| Convention | Standard |
|-----------|----------|
| Unit test framework | Vitest |
| Mocking library | Vitest built-in mocking (`vi.mock`, `vi.fn`) |
| Assertion library | Vitest built-in (`expect`) |
| Integration testing | Supertest + Vitest (test Express routes against in-memory or test DB) |
| Test data generation | Factory functions per entity |

### 7.2 Front-End Testing

| Convention | Standard |
|-----------|----------|
| Unit/component testing | Vitest + React Testing Library |
| E2E testing | Playwright |
| API mocking | MSW (Mock Service Worker) |

### 7.3 Coverage Requirements

| Scope | Target |
|-------|--------|
| Back-end unit tests | 80% line coverage |
| Front-end unit tests | 70% line coverage |
| Integration tests | Key API endpoints covered |
| E2E tests | Core user flows (create task, complete task, manage projects) |

---

## Part 8 — Code Generation Checklist

For each design module, the agent generates code in this order:

| Step | Layer | Artifacts | Done? |
|------|-------|-----------|-------|
| 1 | Scaffold | Folder structure, project files, configuration | ☐ |
| 2 | Types / Models | Domain entities, TypeScript types, Zod schemas, Prisma schema | ☐ |
| 3 | Data Access | Prisma client, repositories, migrations, seed data | ☐ |
| 4 | Business Logic | Service classes, validation, business rules | ☐ |
| 5 | API | Route handlers, route registration, middleware | ☐ |
| 6 | UI Components | React components, hooks, forms, pages | ☐ |
| 7 | Tests | Unit tests, integration tests, E2E stubs | ☐ |
| 8 | Integration | N/A — no external integrations | ☐ |
| 9 | Cross-Cutting | DI wiring, global middleware, logging config, MSAL config | ☐ |
| 10 | Security | Auth middleware, single-user gate, Key Vault references | ☐ |

### Module Progress

| Module | Step 1 | Step 2 | Step 3 | Step 4 | Step 5 | Step 6 | Step 7 | Step 8 | Step 9 | Step 10 |
|--------|--------|--------|--------|--------|--------|--------|--------|--------|--------|---------|
| Task | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | N/A | ☐ | ☐ |
| Project | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | N/A | ☐ | ☐ |
| Tag | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | N/A | ☐ | ☐ |
| Auth | ☐ | ☐ | N/A | ☐ | ☐ | ☐ | ☐ | N/A | ☐ | ☐ |

---

## Part 9 — Fabric Standards (Minimal)

### 9.1 Fabric Usage

Fabric is used **only for the SQL Database** in this application. No lakehouses, pipelines, notebooks, dataflows, semantic models, or warehouses are needed.

### 9.2 Fabric SQL Database

| Attribute | Value |
|---|---|
| Database name | `sqldb_todo_{env}` |
| Schema management | Prisma Migrate (applied from the Node.js API during CI/CD) |
| Connection | Connection string stored in Azure Key Vault, referenced by App Service |
| Backup | Fabric platform-default backups |

### 9.3 Fabric CI/CD

| Attribute | Value |
|---|---|
| Source control | N/A — database schema managed by Prisma Migrate in the app repo |
| Deployment | Migrations applied as part of the API deployment pipeline |

---

## Appendix A — Reference Documents

| Document | Purpose |
|----------|---------|
| Design Document | What to build — modules, APIs, data model, security, operations |
| This Playbook | How to build it — conventions, patterns, naming, structure |
| Security & Architecture Principles | 12 security principles applied during implementation |
| Design Principles | 7 engineering principles applied during implementation |

---

*Generated by the Development Guidance skill chain (skills/development-guidance/ + skills/development-azure-simple/ + skills/development-fabric/).*
