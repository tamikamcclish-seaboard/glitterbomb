# Development Playbook — Polaris Onboarding

> **Platform:** Azure Simple
> **Application Repo:** `source/polaris-onboarding/`
> **Date:** 2026-03-30

---

## Project Structure

```
source/polaris-onboarding/
├── deliverables/                  # SDLC documents
├── apps/
│   ├── api/                       # Node.js + Express backend
│   │   ├── src/
│   │   │   ├── app.ts             # Express entry point
│   │   │   ├── middleware/        # Error, logging, auth middleware
│   │   │   ├── modules/
│   │   │   │   ├── onboarding/    # Form submission + email
│   │   │   │   └── security-groups/ # CRUD for groups + approvers
│   │   │   └── utils/             # Logger, config, swagger, email
│   │   ├── scripts/
│   │   │   └── setup-db.ts        # DB init + seed security groups
│   │   └── data/                  # SQLite database (generated)
│   └── web/                       # React.js + TypeScript frontend
│       └── src/
│           ├── App.tsx
│           ├── features/
│           │   ├── onboarding/    # Request access form
│           │   └── admin/         # Security group management
│           ├── services/          # API client
│           └── auth/              # OIDC auth context + provider
├── packages/
│   └── shared/                    # Shared TypeScript types
├── package.json                   # npm workspaces root
├── VERSION
└── CHANGELOG.md
```

## Module-to-Folder Mapping

| Design Module | Front-End Location | Back-End Location |
|---|---|---|
| Onboarding | features/onboarding/ | modules/onboarding/ |
| Security Groups | features/admin/ | modules/security-groups/ |

## Key Commands

| Command | Purpose |
|---|---|
| `npm install` | Install all workspace dependencies |
| `npm run setup` | Initialize SQLite database with seed data |
| `npm run dev:api` | Start API server (port 3001, hot reload) |
| `npm run dev:web` | Start web dev server (port 5173, proxies /api to 3001) |
| `npm test` | Run all tests across workspaces |

## Code Generation Checklist

| Step | Layer | Status |
|---|---|---|
| 1 | Scaffold — folder structure, configs | ✅ |
| 2 | Types — shared types package | ✅ |
| 3 | Data Access — SQLite setup, repositories | ✅ |
| 4 | Business Logic — services, email | ✅ |
| 5 | API — routes, middleware, Swagger | ✅ |
| 6 | UI — React pages, forms, admin | ✅ |
| 7 | Auth — OIDC integration | ✅ |
| 8 | Cross-Cutting — logging, error handling, config | ✅ |
