# Application Requirements Document

> **Project:** Polaris Onboarding
> **Date:** 2026-03-30
> **Author:** AI-Assisted Requirements Gathering
> **Status:** Approved

---

## 1. Executive Summary

Polaris Onboarding is a self-service web application that allows users to submit access requests for the Polaris system. Users authenticate via OneLogin, fill out a structured form, and the application emails the completed request to the IT help desk for processing. An administration page allows managing security groups and their associated approver email lists.

## 2. Business Context

### 2.1 Problem Statement

Currently, Polaris access requests are handled through an ad-hoc process. This application streamlines onboarding by providing a standard form that sends a structured email to the IT Service Desk, ensuring all required information is captured upfront and the correct approvers are notified.

### 2.2 Business Domain

IT Operations — Seaboard Foods, specifically around access provisioning for the Polaris system.

### 2.3 Stakeholders

| Role | Name / Team | Responsibility |
|---|---|---|
| Sponsor | Donovan West | Product Owner & Primary User |
| End Users | Seaboard Foods employees / contractors | Submit Polaris access requests |
| Fulfillment | IT Service Desk (ServiceDesk@seaboardfoods.com) | Process access requests |

### 2.4 Success Criteria

- Onboarding requests consistently contain all required information
- Approvers receive an email with a direct in-app approval link when a request is submitted
- Approval is recorded (who approved, when) before the request is forwarded to the IT help desk
- Submission history is persisted for audit/reference, including approval status
- Admin users can manage security groups and approver lists without code changes

### 2.5 Timeline & Budget

| Milestone | Target Date |
|---|---|
| MVP Launch | ASAP |

**Budget Envelope:** Minimal — internal tooling, SMTP relay already available.

### 2.6 Regulatory & Compliance

- N/A — internal tooling with no sensitive data beyond employee contact information.

### 2.7 Current State / Existing Solutions

No existing tooling — requests are handled ad-hoc.

---

## 3. Users & Identity

### 3.1 User Summary

| Attribute | Value |
|---|---|
| Total Users | ~50–200 |
| Peak Concurrent Users | Low (~5–10) |
| Growth Projection | Stable |

### 3.2 User Roles

| Role | Description | Approx. Count |
|---|---|---|
| Requester | Submits Polaris access request forms | ~50–200 |
| Admin | Manages security groups and approver emails | Anyone (future: restricted group) |

### 3.3 Authentication & Identity

| Attribute | Value |
|---|---|
| Identity Provider | OneLogin (OIDC) |
| MFA Required | Per OneLogin policy |
| SSO | Yes — OneLogin SSO |
| External Users | No |

### 3.4 Authorization Model

Open access for now — all authenticated users can submit requests and access admin. Future: admin restricted to a designated group.

### 3.5 User Provisioning

OneLogin managed — no application-level user provisioning needed.

---

## 4. Functional Requirements

### 4.1 Core Workflows

#### Workflow 1: Submit Polaris Access Request

1. User authenticates via OneLogin
2. Default landing page is the Request Access form
3. User fills out: First Name, Last Name, Email, Phone, Premises (free-text list), Contract Company Name, Security Group (dropdown)
4. All fields required except Premises and Contract Company Name
5. User clicks Submit
6. Application validates the form
7. If valid: saves to database, sends email to ServiceDesk@seaboardfoods.com (CC: security group approvers), prints info to console, shows unobtrusive success message, clears form for next submission
8. If invalid: shows field-level validation errors
9. Non-prod environments: email sent to current user's email or donovan.west@seaboardfoods.com as fallback

#### Workflow 2: Manage Security Groups (Admin)

1. User navigates to Administration page
2. Views list of security groups with their approver emails
3. Can add a new security group
4. Can delete a security group
5. Can add/remove approver emails for each security group

### 4.2 Key Data Entities

| Entity | Description | Key Relationships |
|---|---|---|
| SecurityGroup | A named group (e.g., "Vets", "RNG") | Has many approvers, referenced by requests |
| Approver | An email address associated with a security group | Belongs to a SecurityGroup |
| OnboardingRequest | A submitted access request | References a SecurityGroup |

### 4.3 Inputs & Outputs

**Inputs:** Web form (First Name, Last Name, Email, Phone, Premises, Contract Company Name, Security Group)

**Outputs:** Email to IT Service Desk with form data; history stored in database; console log of submission

### 4.4 Search & Filtering

N/A for MVP.

### 4.5 Notifications & Alerts

| Event | Channel | Recipients |
|---|---|---|
| Onboarding Request Submitted | Email | ServiceDesk@seaboardfoods.com (TO), Security group approvers (CC) |

### 4.6 Reporting & Analytics

N/A for MVP — submission history stored for reference.

### 4.7 Document Management

N/A.

### 4.8 Integrations

| System | Direction | Method | Purpose |
|---|---|---|---|
| SMTP Relay (relay.sbdentapps.com) | Outbound | SMTP (port 25, no TLS auth) | Send onboarding request emails |
| OneLogin | Inbound | OIDC | User authentication |

### 4.9 Offline Capability

N/A.

---

## 5. Non-Functional Requirements

### 5.1 Availability & Uptime

| Attribute | Target |
|---|---|
| Uptime SLA | Best effort — internal tool |
| Maintenance Windows | Any time |

### 5.2 Performance

| Metric | Target |
|---|---|
| Page Load Time | < 2 seconds |
| Form Submission | < 3 seconds (including email send) |

### 5.3 Scalability

Minimal — low-traffic internal tool. Single instance sufficient.

### 5.4 Data Volume & Retention

| Attribute | Value |
|---|---|
| Initial Data Volume | 18 security groups, ~few hundred requests/year |
| Growth Rate | Low |
| Retention Policy | Keep all records indefinitely |

### 5.5 Security

| Attribute | Requirement |
|---|---|
| Data Classification | Internal |
| Encryption in Transit | TLS (HTTPS) |

### 5.6 Disaster Recovery

Best effort — data can be reconstructed from email records if needed.

### 5.7 Audit & Logging

All submissions stored in database with timestamps. Standard structured logging.

---

## 6. Technical Preferences & Constraints

### 6.1 Platform

Web application (browser-based).

### 6.2 Hosting & Infrastructure

| Attribute | Value |
|---|---|
| Cloud Provider | Azure |
| SMTP Relay | relay.sbdentapps.com (port 25, no auth, no TLS verification) |

### 6.3 Technology Stack

| Layer | Preference |
|---|---|
| Frontend | React.js (TypeScript), MUI |
| Backend | Node.js (TypeScript), Express |
| Database | SQLite (local dev), Fabric SQL (cloud) |
| Email | nodemailer via SMTP relay |

### 6.4 DevOps & Environments

| Attribute | Value |
|---|---|
| CI/CD Platform | Azure DevOps |
| Environments | Dev, Test, Prod |

---

## 7. Prioritization & Phasing

### 7.1 Must-Have for Launch (Phase 1)

1. OneLogin OIDC authentication
2. Access request form with email submission
3. Administration page for security groups and approvers

### 7.2 Future

- Restrict admin access to a specific group
- Request status tracking

---

## 8. Risks & Open Questions

| # | Risk / Question | Impact | Owner | Status |
|---|---|---|---|---|
| 1 | OneLogin OIDC credentials not yet available | Med | Donovan | Open — will use env vars |
| 2 | Approver emails not yet populated | Low | Donovan | Open — admin page allows population |
| 3 | SMTP relay may not be accessible from all environments | Med | IT | Open |

---

## 9. Initial Security Groups

1. Owners/Builders
2. Sr Directors
3. Vets
4. Production Managers
5. Sow Farms
6. Growing Pig (Seaboard)
7. Growing Pig (Contract)
8. Feed mill (Seaboard)
9. Feed mill (contract)
10. Transportation/Scheduling Managers
11. Maintenance (Seaboard)
12. Maintenance (Contract)
13. RNG
14. External (not listed above)
15. Internal Drivers (all)
16. Contract Drivers (all)
17. Warehouse
18. Safety
19. Other Support Services
