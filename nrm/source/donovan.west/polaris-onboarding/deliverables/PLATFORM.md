# Platform Selection Document

> **Project:** Polaris Onboarding
> **Date:** 2026-03-30
> **Architecture Source:** deliverables/PLAN.md
> **Status:** Approved

---

## 1. Platform Selection Summary

### 1.1 Primary Platform

**Azure (Simple/Stove-Pipe)**

**Rationale:** Small standalone app with few moving parts — a form, an email send, and simple admin CRUD. No complex domain logic, no DDD, no GraphQL needed.

### 1.2 Tier-to-Technology Map

| Tier | Technology | Hosting / Service |
|---|---|---|
| Front Tier | React.js (TypeScript) + MUI | Azure SWA |
| Back Tier | Node.js (TypeScript) + Express | Azure App Service |
| API Style | REST | — |
| Persistence | SQLite (local) / Fabric SQL Database (cloud) | Local file / Azure |
| Integration | nodemailer → SMTP relay | N/A |

---

## 2. Platform Decision Walkthrough

| Decision | Answer | Reasoning |
|---|---|---|
| Power Platform app? | No | Custom form + email logic + admin management |
| Ontology application? | No | No ontology concepts |
| Simple stove-pipe? | **Yes** | Small standalone app, few moving parts, form-based |

---

## 3. Technology Stack Summary

| Layer | Technology | Version |
|---|---|---|
| Front-end language | TypeScript | 5.x |
| Front-end framework | React.js + MUI 5 | React 18 |
| Back-end language | TypeScript (Node.js) | 5.x |
| Back-end framework | Express | 4.x |
| Database | SQLite (better-sqlite3) | — |
| Email | nodemailer | 6.x |
| Auth | OneLogin OIDC (openid-client) | — |
| CI/CD | Azure DevOps | — |
