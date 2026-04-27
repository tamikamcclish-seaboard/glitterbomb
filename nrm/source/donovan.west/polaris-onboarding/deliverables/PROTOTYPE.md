# Application Design Document

> **Project:** Polaris Onboarding
> **Date:** 2026-03-30
> **Input Documents:** Requirements, Architecture, Platform Selection
> **Primary Platform:** Azure Simple
> **Status:** Approved

---

## 1. Design Overview

Polaris Onboarding is a two-module Azure Simple application (React.js + Node.js + SQLite) that provides a self-service Polaris access request form and an administration interface for managing security groups and their approvers. Design posture: KISS — keep it simple, this is an internal utility.

---

## 2. Module Design

### 2.1 Module Inventory

| Module | Responsibility | Owns (Data) | Public Interface |
|---|---|---|---|
| Onboarding | Form submission, validation, email dispatch, request history | OnboardingRequest | POST /requests, GET /requests |
| Security Groups | CRUD for security groups and approver lists | SecurityGroup, Approver | Full CRUD endpoints |

### 2.2 Shared Concerns

| Concern | Location | Used By |
|---|---|---|
| Authentication middleware | Shared/Auth | All modules |
| Error handling middleware | Shared/Error | All modules |
| Request logging + correlation ID | Shared/Logging | All modules |
| Input validation | express-validator | All modules |

---

## 3. API Design

### 3.1 API Style

**REST** — simple CRUD operations, no complex query patterns.

### 3.2 Resource Inventory

| Resource | Operations | Module | Auth Required |
|---|---|---|---|
| POST /api/v1/onboarding-requests | Submit request | Onboarding | Yes |
| GET /api/v1/onboarding-requests | List history | Onboarding | Yes |
| GET /api/v1/security-groups | List all with approvers | Security Groups | Yes |
| POST /api/v1/security-groups | Create new group | Security Groups | Yes |
| PUT /api/v1/security-groups/:id | Update group name | Security Groups | Yes |
| DELETE /api/v1/security-groups/:id | Delete group | Security Groups | Yes |
| POST /api/v1/security-groups/:id/approvers | Add approver | Security Groups | Yes |
| DELETE /api/v1/security-groups/:id/approvers/:approverId | Remove approver | Security Groups | Yes |
| GET /api/v1/health | Health check | Cross-cutting | No |

### 3.3 Error Handling

Standard error envelope: `{ code, message, traceId, details? }`

### 3.4 Input Validation

- firstName: required, string, max 100
- lastName: required, string, max 100
- email: required, valid email format
- phone: required, string, max 20
- premises: optional, string, max 500
- contractCompanyName: optional, string, max 200
- securityGroupId: required, must exist in database

---

## 4. Data Design

### 4.1 Entity Model

#### security_groups
| Column | Type | Constraints |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| name | TEXT | NOT NULL, UNIQUE |
| created_at | TEXT | NOT NULL, ISO 8601 |

#### security_group_approvers
| Column | Type | Constraints |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| security_group_id | INTEGER | NOT NULL, FK → security_groups(id) ON DELETE CASCADE |
| email | TEXT | NOT NULL |
| created_at | TEXT | NOT NULL, ISO 8601 |
| UNIQUE | (security_group_id, email) | |

#### onboarding_requests
| Column | Type | Constraints |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| first_name | TEXT | NOT NULL |
| last_name | TEXT | NOT NULL |
| email | TEXT | NOT NULL |
| phone | TEXT | NOT NULL |
| premises | TEXT | nullable |
| contract_company_name | TEXT | nullable |
| security_group_id | INTEGER | NOT NULL, FK → security_groups(id) |
| security_group_name | TEXT | NOT NULL (denormalized for history) |
| submitted_at | TEXT | NOT NULL, ISO 8601 |
| submitted_by | TEXT | NOT NULL (OIDC user email) |

---

## 5. Integration Design

### 5.1 Email Integration

| Attribute | Value |
|---|---|
| Transport | nodemailer SMTP |
| Host | relay.sbdentapps.com (via SMTP_HOST env var) |
| Port | 25 |
| Secure | false |
| TLS | rejectUnauthorized: false |
| From | polaris-onboarding@seaboardfoods.com (via EMAIL_FROM env var) |
| To (prod) | ServiceDesk@seaboardfoods.com |
| To (non-prod) | Current user's email or donovan.west@seaboardfoods.com |
| CC | Approver emails for the selected security group |

### 5.2 Environment-Aware Email Routing

```
if NODE_ENV === 'production':
  to = ServiceDesk@seaboardfoods.com
else:
  to = currentUser.email || 'donovan.west@seaboardfoods.com'
```

---

## 6. Security Design

### 6.1 Authentication Flow

1. User visits app → redirected to OneLogin OIDC login
2. OneLogin authenticates → redirects back with authorization code
3. Back-end exchanges code for tokens (id_token + access_token)
4. Session established with user info (email, name)
5. Subsequent requests include session cookie or Bearer token

### 6.2 Authorization

All authenticated users: full access. Future: admin role restriction.

---

## 7. Cross-Cutting Design

### 7.1 Configuration

All config via environment variables with sensible defaults for local dev.

### 7.2 Logging

Winston structured JSON logging with correlation IDs. Console pretty-print in development.

### 7.3 Version Management

VERSION file at repo root. Exposed via /health endpoint.
