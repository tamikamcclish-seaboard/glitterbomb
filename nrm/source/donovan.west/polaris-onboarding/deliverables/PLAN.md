# Application Architecture Document

> **Project:** Polaris Onboarding
> **Date:** 2026-03-30
> **Requirements Source:** deliverables/SPEC.md
> **Status:** Approved

---

## 1. Architecture Overview

Polaris Onboarding is a straightforward three-tier web application: a React SPA front tier, a Node.js REST API back tier, and a SQLite persistence tier. The back tier integrates with an SMTP relay for sending emails and with OneLogin for OIDC authentication.

### Tier Applicability

| Tier | Applicable | Rationale |
|---|---|---|
| Front Tier (UX/UI) | Yes | React SPA for form submission and admin pages |
| Back Tier (API & Logic) | Yes | Express API — form processing, email sending, CRUD for security groups |
| Persistence Tier | Yes | SQLite for request history, security groups, approvers |
| Integration Tier | No | SMTP relay is a simple outbound call, not a data integration |
| Analytics Tier | No | No analytical requirements |
| Visualization Tier | No | No dashboards or reporting |

### High-Level Tier Diagram

```
┌─────────────┐     ┌──────────────────┐     ┌───────────────┐
│  Front Tier │────▶│   Back Tier       │────▶│  Persistence  │
│  (React)    │◀────│  (Node/Express)   │◀────│   (SQLite)    │
└─────────────┘     └────────┬─────────┘     └───────────────┘
                             │
                    ┌────────▼─────────┐
                    │   SMTP Relay     │
                    │ (Outbound Email) │
                    └──────────────────┘
```

---

## 2. Front Tier (UX/UI)

### 2.1 User Channels

Single web browser SPA.

### 2.2 Interaction Patterns

| Channel | Primary Interaction Model | Key Characteristics |
|---|---|---|
| Web Browser | Form submission + CRUD admin | Responsive, simple forms |

### 2.3 Offline Capability

N/A — always-online internal tool.

### 2.4 Front Tier to Back Tier Contract

Synchronous REST API calls over HTTPS. Authentication via OIDC tokens passed as Bearer headers.

---

## 3. Back Tier (API & Business Logic)

### 3.1 Domain Modules

| Module | Responsibility | Rule Complexity |
|---|---|---|
| Onboarding | Form submission, validation, email dispatch | Simple |
| Security Groups | CRUD for security groups and approvers | Simple |
| Auth | OIDC token validation, user info extraction | Simple |

### 3.2 Authentication & Authorization

OneLogin OIDC tokens validated on every request. All authenticated users have full access (future: role-based admin restriction).

### 3.3 Processing Style

Request/response only. No background processing or scheduling.

---

## 4. Persistence Tier

### 4.1 Logical Data Stores

| Store | Purpose | Access Pattern |
|---|---|---|
| SQLite | Security groups, approvers, request history | Read-heavy, low write volume |

### 4.2 Transaction Requirements

Single-entity transactions only. Strong consistency.

---

## 5–7. Integration, Analytics, Visualization Tiers

N/A — see Tier Applicability table above.

---

## 8. Inter-Tier Communication

| From | To | Pattern |
|---|---|---|
| Front Tier | Back Tier | REST API (HTTPS, Bearer token) |
| Back Tier | Persistence | Direct SQLite access |
| Back Tier | SMTP Relay | Outbound SMTP (port 25) |

---

## 9. Non-Functional Architecture Mapping

| NFR | Architectural Response |
|---|---|
| Availability | Single instance, best-effort |
| Performance | Simple queries, low volume — no special measures |
| Security | OIDC authentication, HTTPS, input validation |
