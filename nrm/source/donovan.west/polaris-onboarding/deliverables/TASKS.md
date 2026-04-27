# TASKS — Polaris Onboarding

> **Project:** Polaris Onboarding
> **Platform:** Azure Simple (React + Node.js + SQLite + Azure SWA)
> **Last Updated:** 2026-04-01

---

## Milestone 1 — Scaffold & Types ✅

| # | Task | Agent | Status |
|---|------|-------|--------|
| 1.1 | Scaffold monorepo (`apps/api`, `apps/web`, `packages/shared`) | Developer | ✅ Done |
| 1.2 | Shared TypeScript types package | Developer | ✅ Done |
| 1.3 | Root `package.json` workspaces config | Developer | ✅ Done |

---

## Milestone 2 — Persistence ✅

| # | Task | Agent | Status |
|---|------|-------|--------|
| 2.1 | SQLite database init script (`scripts/setup-db.ts`) | Developer | ✅ Done |
| 2.2 | `security_groups` + `security_group_approvers` schema | Developer | ✅ Done |
| 2.3 | `onboarding_requests` schema | Developer | ✅ Done |
| 2.4 | `allowed_users` schema + seed data | Developer | ✅ Done |
| 2.5 | `locations` schema + seed data | Developer | ✅ Done |

---

## Milestone 3 — API — Security Groups Module ✅

| # | Task | Agent | Status |
|---|------|-------|--------|
| 3.1 | `SecurityGroupsRepository` (CRUD) | Developer | ✅ Done |
| 3.2 | `SecurityGroupsService` | Developer | ✅ Done |
| 3.3 | `SecurityGroupsRoutes` (GET, POST, PUT, DELETE + approvers) | Developer | ✅ Done |

---

## Milestone 4 — API — Onboarding Module ✅

| # | Task | Agent | Status |
|---|------|-------|--------|
| 4.1 | `OnboardingRepository` | Developer | ✅ Done |
| 4.2 | `OnboardingService` (form validation, email dispatch) | Developer | ✅ Done |
| 4.3 | `OnboardingRoutes` (POST, GET) | Developer | ✅ Done |

---

## Milestone 4b — Approval Workflow ✅

| # | Task | Agent | Status |
|---|------|-------|--------|
| 4b.1 | DB migration: add `status`, `approval_token`, `approved_at`, `approved_by` columns | Developer | ✅ Done |
| 4b.2 | `OnboardingRepository` — `findByToken()`, `markApproved()` | Developer | ✅ Done |
| 4b.3 | `OnboardingService` — rewrite `submit()` to email approvers with approval link | Developer | ✅ Done |
| 4b.4 | `OnboardingService` — new `getByToken()` and `approve()` methods | Developer | ✅ Done |
| 4b.5 | Public approval routes `GET/POST /approve/:token` (no auth) | Developer | ✅ Done |
| 4b.6 | `ApprovalPage` React component (no auth, token-based) | Developer | ✅ Done |
| 4b.7 | `main.tsx` split routing — approval route bypasses `UserProvider` | Developer | ✅ Done |
| 4b.8 | `HistoryPage` status column (pending/approved chips) | Developer | ✅ Done |
| 4b.9 | SWA config `/approve/*` anonymous route | Developer | ✅ Done |

---

## Milestone 5 — API — Cross-Cutting ✅

| # | Task | Agent | Status |
|---|------|-------|--------|
| 5.1 | SWA auth middleware (`x-ms-client-principal` + `allowed_users` check) | Developer | ✅ Done |
| 5.2 | Request logging middleware (correlation IDs) | Developer | ✅ Done |
| 5.3 | Error handling middleware (standard error envelope) | Developer | ✅ Done |
| 5.4 | Swagger / OpenAPI documentation (`/api/docs`) | Developer | ✅ Done |
| 5.5 | Health check endpoint (`/api/v1/health`) | Developer | ✅ Done |
| 5.6 | `AllowedUsersModule` (admin CRUD + `/me` check) | Developer | ✅ Done |
| 5.7 | `LocationsModule` (read-only locations list) | Developer | ✅ Done |
| 5.8 | Email utility (`nodemailer` + SMTP relay) | Developer | ✅ Done |
| 5.9 | Typed config module (`dotenv`) | Developer | ✅ Done |

---

## Milestone 6 — Frontend ✅

| # | Task | Agent | Status |
|---|------|-------|--------|
| 6.1 | SWA auth (`swaAuth.ts`, `UserProvider.tsx`) | Developer | ✅ Done |
| 6.2 | Onboarding form (`OnboardingPage.tsx`, `useOnboardingForm.ts`) | Developer | ✅ Done |
| 6.3 | Request history page (`HistoryPage.tsx`) | Developer | ✅ Done |
| 6.4 | Admin page (`AdminPage.tsx`, `useAllowedUsers.ts`, `useLocations.ts`, `useSecurityGroups.ts`) | Developer | ✅ Done |
| 6.5 | API service client (`api.service.ts`) | Developer | ✅ Done |
| 6.6 | App shell (`App.tsx`) with nav bar | Developer | ✅ Done |
| 6.7 | MUI theme (Seaboard palette + Lato font) | Developer | ✅ Done |
| 6.8 | SWA config (`staticwebapp.config.json`) | Developer | ✅ Done |
| 6.9 | SWA CLI config (`swa-cli.config.json`) | Developer | ✅ Done |

---

## Milestone 7 — Testing 🔲

| # | Task | Agent | Status |
|---|------|-------|--------|
| 7.1 | API unit tests — `OnboardingService` | Tester | 🔲 To do |
| 7.2 | API unit tests — `SecurityGroupsService` | Tester | 🔲 To do |
| 7.3 | API unit tests — `AllowedUsersService` | Tester | 🔲 To do |
| 7.4 | API integration tests — onboarding routes | Tester | 🔲 To do |
| 7.5 | API integration tests — security-groups routes | Tester | 🔲 To do |
| 7.6 | API integration tests — allowed-users routes | Tester | 🔲 To do |
| 7.7 | Frontend unit tests — `swaAuth.ts` helpers | Tester | 🔲 To do |
| 7.8 | Frontend component tests — `OnboardingPage` | Tester | 🔲 To do |
| 7.9 | Frontend component tests — `AdminPage` | Tester | 🔲 To do |
| 7.10 | Frontend component tests — `HistoryPage` | Tester | 🔲 To do |

---

## Milestone 8 — Security Audit ✅ (partial)

| # | Task | Agent | Status |
|---|------|-------|--------|
| 8.1 | OWASP Top 10 code review | Auditor | ✅ Done |
| 8.2 | Fix F1: Add HTTP security headers (`helmet` + `staticwebapp.config.json`) | Developer | ✅ Done |
| 8.3 | Fix nodemailer High CVE (upgrade to 8.0.4) | Developer | ✅ Done |
| 8.4 | Produce `AUDIT.md` | Auditor | ✅ Done |
| 8.5 | Snyk dependency + static analysis scan | Auditor | 🔲 Pending (`snyk auth` required) |

---

## Milestone 9 — Release 🔲

| # | Task | Agent | Status |
|---|------|-------|--------|
| 9.1 | Final test run (full suite) | Tester | 🔲 To do |
| 9.2 | Push to `dev` branch | Release Manager | 🔲 To do |
