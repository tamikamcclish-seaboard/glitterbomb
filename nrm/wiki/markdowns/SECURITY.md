# Security Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-18  
> **Version:** 2.0

---

## Purpose

This document is the **authoritative security reference** for all Seaboard Foods software development. It consolidates OWASP threat detection, API security, data protection, SOX compliance, and AI-specific security risks into a single standard.

### Agent Usage Note

**This is a mandatory reference.** Agents must load this document into context before generating any code that touches data access, authentication, external integrations, or user input handling. Agents must never generate code that bypasses these controls. If an agent is uncertain whether a security standard applies, it must escalate to a human reviewer.

---

## 1. OWASP Top Threats — Code Review Checklist

All code reviews must actively check for these threat categories:

### 1.1 Injection

- [ ] SQL injection — all queries use parameterized statements
- [ ] LDAP injection
- [ ] XML injection
- [ ] Command injection

### 1.2 Broken Authentication

- [ ] No weak authentication mechanisms
- [ ] Password hashing uses approved algorithms
- [ ] Session management is secure (proper expiry, rotation)

### 1.3 Sensitive Data Exposure

- [ ] No insecure data storage
- [ ] Encryption in transit (TLS 1.2+) and at rest where required
- [ ] No leakage of sensitive information in logs, responses, or error messages

### 1.4 XML External Entities (XXE)

- [ ] Vulnerable XML processors disabled or hardened
- [ ] No disclosure of confidential data via XML parsing
- [ ] SSRF protections in place

### 1.5 Broken Access Control

- [ ] Adequate access controls enforced
- [ ] Role-based access properly implemented
- [ ] No privilege escalation paths

### 1.6 Security Misconfigurations

- [ ] No default configurations in production
- [ ] Unnecessary services disabled
- [ ] Security settings reviewed and hardened

### 1.7 Cross-Site Scripting (XSS)

- [ ] Reflected XSS prevented
- [ ] Stored XSS prevented
- [ ] DOM-based XSS prevented
- [ ] User-generated HTML sanitized (e.g., DOMPurify)

### 1.8 Insecure Deserialization

- [ ] No remote code execution via deserialization
- [ ] Serialized object manipulation prevented
- [ ] Data tampering protections in place

### 1.9 Components with Known Vulnerabilities

- [ ] All libraries up to date
- [ ] Frameworks patched
- [ ] Dependency scanning run before deployment

### 1.10 Insufficient Logging & Monitoring

- [ ] Adequate logging mechanisms in place (see [CODING-STANDARDS.md](CODING-STANDARDS.md) §Logging)
- [ ] Monitoring for suspicious activities enabled
- [ ] Incident detection and response procedures defined

---

## 2. API Security

### 2.1 Transport Security (SSL/TLS)

- All API endpoint traffic **must** be secured using **TLS 1.2 or higher** with a valid SSL certificate.
- All traffic **must** be enforced to route via HTTPS.
- **HTTP must be disabled** and not reachable.

### 2.2 Authentication

- Web applications **must** be registered with **OneLogin** for authentication.
- All APIs **must** validate user token/identity before performing operations.
- Client applications read OneLogin headers to obtain user identity, then generate a **JWT** with the user's IAM roles to authorize API calls.

#### Service Account Authentication (IBMi / Stored Procedures)

For IBMi Job Schedulers and Carlisle Stored Procedures that need API access:

1. Create an AD Service Account with credentials.
2. Develop an API endpoint that receives Service Account User ID and Password, returns an Access Token.
3. Use the Access Token to invoke target API endpoints.

### 2.3 Parameter Validation

- All API endpoint parameters **must** be validated for data type and expected format.
- Use the **Validation Chain API** of `express-validator` middleware.
- Return a validation error in the API response if validation fails.

### 2.4 Parameter Sanitization

- All API endpoints **must** sanitize input data to prevent SQL injection and invalid input.
- Use the **Sanitization Chain API** of `express-validator` middleware.
- Return a sanitization error if the parameter cannot be sanitized.

### 2.5 SQL Parameterization

All SQL queries **must** use parameterized statements. **Never** build SQL strings by concatenating parameter values.

**Do NOT do this:**

```javascript
let sqlString = "SELECT * FROM Users WHERE CompanyID=" + companyID;
return new eradaniConnect.run.Sql(sqlString);
```

**Do this instead:**

```javascript
let params: any[] = [];
params.push({ name: 'companyID' });
let sqlString = "SELECT * FROM Users WHERE CompanyID=?";
return new eradaniConnect.run.Sql(sqlString, { params });
```

### 2.6 Output Encoding

- Encode user-controllable output data to prevent interpretation as executable content.
- HTTP responses must not contain unsanitized HTML or JavaScript.

### 2.7 Password & Secret Management

- Use encrypted passwords for external entity credentials.
- Use a Config Server or Security Vault to manage passwords and secrets.
- **Never** hardcode credentials in source code or configuration files.
- **Never** paste credentials, tokens, proprietary algorithms, or sensitive data into AI prompts.

### 2.8 HTTP Verb Restrictions

- If a `PUT` fails, **do not** fall back to `POST`. A `PUT` must only update existing records.
- If a `GET` requires sensitive query parameters, place them in the **header**, not the query string.

---

## 3. Frontend Security (React)

### 3.1 XSS Prevention

- **Never** use `dangerouslySetInnerHTML` without sanitization.
- Use **DOMPurify** to sanitize any HTML before rendering:

```javascript
import DOMPurify from 'dompurify';
const safeHTML = DOMPurify.sanitize('<p>Hello</p>');
return <div dangerouslySetInnerHTML={{ __html: safeHTML }} />;
```

### 3.2 Dynamic URLs

- Validate and encode all user input used in URLs:

```javascript
const safeURL = encodeURIComponent(userInput);
```

---

## 4. SOX Compliance

The Sarbanes-Oxley Act of 2002 (SOX) requires stringent controls around financial data integrity, reporting accuracy, and audit trails.

### 4.1 Guidelines

1. **The business, not IT, determines SOX classification.** Developers do not proactively classify data as SOX.
2. SOX notification comes from the **Business Analyst** or **Business Data Lead**.
3. All SOX-related Facts and driving Staging tables must be placed in their respective **SOX schemas**.
4. Production migrations must be approved by the **SOX data owners** (Taylor Mermis or Michelle Keller). All migration requests go through the development team.
5. All appropriate SDLC and testing **must** be completed prior to the migration request.

### 4.2 Definitions

- **SOX Data:** Any data used in SEC filings or public financial reporting.
- **Flagging SOX Data:** Only flag data as SOX when explicitly informed it will be used for SEC filings or public financial reporting.
- **Key Contacts:** Brian Wassenberg (Financial Controller), Austin Collins.
- **Change Management:** Obtain pre-approval before making any changes to existing SOX-related logic.

### 4.3 Security Attestation (TDD Requirement)

Every Technical Design Document must include a security compliance attestation:

> ☐ As of [date], I have reviewed the applicable Security Policies and Standards and confirm compliance to the best of my knowledge. Exceptions are documented below and approved by Information Security prior to implementation.

Any exceptions must be documented with the policy/standard, reason not met, and approver.

---

## 5. AI-Specific Security Risks

### 5.1 Prompt Injection

Malicious instructions embedded in comments, docstrings, or code can trick AI tools into generating unsafe output.

**Mitigation:** Treat all AI-generated code as untrusted until reviewed and tested.

### 5.2 Outdated Patterns

AI tools may suggest legacy solutions found in training data (e.g., deprecated APIs, insecure defaults).

**Mitigation:** Always validate AI suggestions against current standards in this repo.

### 5.3 Context Poisoning

Inaccurate or irrelevant information carried forward in long AI sessions can lead to subtly incorrect code.

**Mitigation:** Reset AI context when outputs become unreliable. See [AI-AND-AGENTS.md](AI-AND-AGENTS.md) for detailed guidance.

### 5.4 Mandatory Security Scanning

All code — whether human-written or AI-generated — must pass:

- Linting
- SAST (Static Application Security Testing)
- DAST (Dynamic Application Security Testing)
- Dependency scanning

### 5.5 Polaris AI Security

Polaris AIP provides enterprise AI/ML capabilities. The following security controls apply:

1. **Data access** — Polaris AI models inherit the data permissions (Markings and Projects) of the underlying datasets. Models cannot access data the requesting user is not authorized to see.
2. **PII in models** — PII data must not be used as model training input unless explicitly approved by Information Security and the data owner. Anonymization requirements from §7 apply.
3. **SOX-relevant AI outputs** — any AI/ML model that produces outputs used in financial reporting or SOX-governed processes must be documented, validated, and approved by the SOX data owner.
4. **Prompt security** — the same rules from §2.4 (no credentials, tokens, or sensitive data in prompts) apply to Polaris AIP interactions.

---

## 6. Logging Security

- **PII and sensitive information must never appear in logs.** (See [CODING-STANDARDS.md](CODING-STANDARDS.md) §Logging for log level and format standards.)
- SOX-related logging requirements are governed by Section 4 of this document.
- Production environments must only generate INFO, WARN, ERROR, and FATAL logs — never DEBUG or TRACE.

---

## 7. Data Classification & PII

### Classification Levels

| Level | Definition | Examples | Handling |
|-------|-----------|----------|----------|
| **Restricted** | Data whose exposure causes severe regulatory, legal, or financial harm | SSNs, financial account numbers, SOX-classified data, encryption keys | Vault storage; encrypted at rest and in transit; access logging; no presence in lower environments without anonymization |
| **Confidential** | Internal business data not for public disclosure | Employee IDs, salary data, customer pricing, proprietary algorithms, trade secrets | Encrypted in transit; access-controlled; no logging of values |
| **Internal** | Data intended for internal use but low risk if exposed | Internal emails, org charts, non-sensitive work item details, meeting notes | Standard access controls; no special encryption requirements |
| **Public** | Data explicitly approved for public access | Published product info, public job postings, marketing materials | No restrictions |

### PII Fields

The following fields constitute Personally Identifiable Information (PII) at Seaboard Foods. These must **never** appear in logs, error messages, AI prompts, or non-production environments without anonymization:

| PII Category | Examples |
|-------------|----------|
| Government identifiers | Social Security Numbers (SSN), tax IDs, passport numbers, driver's license numbers |
| Financial | Bank account numbers, credit card numbers, routing numbers |
| Personal contact | Home addresses, personal phone numbers, personal email addresses |
| Biometric | Fingerprints, retinal scans, facial recognition data |
| Health | Medical records, health insurance information, disability data |
| Authentication | Passwords, security questions/answers, PINs |

### Data Handling Rules

1. **Logs:** Never log PII or Restricted data. Mask or redact before writing to any log destination.
2. **Error messages:** Do not include PII in error responses returned to clients.
3. **Non-production environments:** PII must be anonymized or replaced with synthetic data when refreshing from PRD.
4. **AI prompts:** Never include PII, Confidential, or Restricted data in AI tool prompts (see [AI-AND-AGENTS.md](AI-AND-AGENTS.md) §2.4).
5. **Data retention:** Follow organizational retention policies. SOX data follows the retention schedule defined by the business.
6. **Data disposal:** When data reaches end-of-life, ensure secure deletion per retention policy.

### Agent Constraint

Agents must not generate code that stores, logs, or transmits PII without explicit human review. If an agent detects that a data field may contain PII, it must flag it for human review and apply the most restrictive handling by default.

### Polaris Data Governance

All data classification and PII rules above apply to data managed within the Polaris platform:

1. **Markings** — use Polaris Markings to enforce data classification levels (Restricted, Confidential, Internal, Public). Markings control who can discover, read, and write data.
2. **Projects** — use Polaris Projects to scope data and resource access by team or initiative. Projects enforce least-privilege boundaries.
3. **Audit logging** — Polaris provides built-in audit trails for data access. For SOX-relevant datasets, confirm that audit logging is enabled and reviewed per the SOX compliance schedule.
4. **Data export** — exporting data from Polaris to external systems must comply with the same classification and PII handling rules as any other data movement. Restricted and Confidential data exports require Information Security approval.

---

## 8. Access Management & IT General Controls

This section documents the access management controls that support ITGC compliance for audit purposes. These controls cover authentication policy, access provisioning, de-provisioning, privileged access, and periodic reviews.

### 8.1 Authentication & Password Policy

Seaboard Foods uses **OneLogin SSO** as the primary authentication mechanism for all enterprise applications. The following password and authentication configuration standards apply:

#### Password Configuration Requirements

| Parameter | Standard | Enforcement |
|-----------|----------|-------------|
| **Minimum length** | 12 characters | OneLogin policy; AD Group Policy |
| **Complexity** | Must include uppercase, lowercase, numeric, and special character | OneLogin policy; AD Group Policy |
| **Maximum age** | 90 days | OneLogin policy |
| **Password history** | Last 12 passwords may not be reused | OneLogin policy |
| **Lockout threshold** | 5 consecutive failed attempts | OneLogin policy |
| **Lockout duration** | 30 minutes (auto-unlock) or manual unlock by IT | OneLogin policy |
| **Multi-factor authentication** | Required for all SSO applications | OneLogin MFA policy |

#### Authentication Method Inventory

All in-scope systems must document their authentication method. The following table is maintained by engineering leadership and reviewed semi-annually:

| System | Authentication Method | Local Accounts? | Notes |
|--------|----------------------|-----------------|-------|
| Azure DevOps | OneLogin SSO | No | All access via SSO |
| SQL Server (DEV/TST) | AD-integrated | Service accounts only | Dev/test credentials provisioned per ONBOARDING.md |
| SQL Server (PRD) | AD-integrated | Service accounts only | Access restricted to DBA and designated support |
| Polaris | OneLogin SSO | No | Access scoped via enrollments and Projects |
| Informatica | OneLogin SSO / AD-integrated | Service accounts | Service accounts documented in privileged access inventory (§8.3) |
| OneLogin (admin console) | OneLogin SSO + MFA | No | Admin access restricted to Identity & Access team |
| Ivanti | OneLogin SSO | No | — |

#### Vendor-Seeded / Default Accounts

- All vendor-seeded default accounts (e.g., `sa`, `admin`, default application credentials) must be **disabled, removed, or have their passwords changed** before the system enters production.
- The system owner is responsible for verifying default account handling during initial system deployment.
- Evidence of default account remediation is retained in the system's deployment documentation.

### 8.2 Password Policy Exceptions

If a system cannot meet one or more password configuration requirements (e.g., a legacy system that does not support 12-character passwords), a formal exception must be documented and approved.

#### Exception Process

| Step | Action | Responsible |
|------|--------|-------------|
| 1 | **Request** — Submit a password policy exception request via Ivanti, documenting: the system, the specific parameter(s) that cannot be met, the technical reason, and the compensating controls in place. | System owner |
| 2 | **Risk assessment** — Information Security evaluates the risk of the exception and identifies any additional compensating controls required. | Information Security |
| 3 | **Approval** — The exception must be approved by the **IT Director** or designated alternate. Approval must be documented with approver name, date, and rationale. | IT Director |
| 4 | **Retention** — The approved exception is retained for audit purposes and reviewed at least **annually** to determine if the exception is still necessary. | Information Security |

### 8.3 Privileged Access Inventory

Privileged access includes any permissions that allow a user to modify system configurations, access production data directly, manage security settings, or administer user accounts.

#### Privileged Access Register

The following register is maintained by engineering leadership and reviewed at least **semi-annually**. Each entry documents the system, privileged role, current holders, and business justification.

| System | Privileged Role | Current Holder(s) | Business Justification | Last Review Date |
|--------|----------------|-------------------|----------------------|-----------------|
| Azure DevOps | Project Collection Administrator | [Named individuals] | Manage org-level settings, policies | YYYY-MM-DD |
| Azure DevOps | Project Administrator | [Named individuals] | Manage project-level permissions, pipelines | YYYY-MM-DD |
| Azure DevOps | PRD Environment Approver | [Named individuals] | Approve production deployments (SoD) | YYYY-MM-DD |
| SQL Server (PRD) | `sysadmin` / DBA | [Named individuals] | Database administration, production support | YYYY-MM-DD |
| Polaris (PRD) | Enrollment admin | [Named individuals] | Manage production enrollment settings | YYYY-MM-DD |
| OneLogin | Admin console access | [Named individuals] | Identity & access management | YYYY-MM-DD |
| Informatica | Administrator | [Named individuals] | ETL pipeline management | YYYY-MM-DD |
| Config Server / Vault | Vault admin | [Named individuals] | Manage secrets, access policies | YYYY-MM-DD |

> **Action required:** Engineering leadership must populate the `[Named individuals]` fields with actual names and complete the initial review before the external audit period begins.

#### Shared / Generic Accounts

| Rule | Detail |
|------|--------|
| **Minimize use** | Shared or generic accounts should not be used unless technically required (e.g., a service account for an automated process). |
| **Documentation** | All shared accounts must be documented in the privileged access register with: the account name, purpose, who has access to the credentials, and how credentials are managed. |
| **Password management** | Shared account passwords must be stored in the Security Vault (never in plaintext or shared via email/chat). Credentials must be rotated at least **every 90 days** or immediately when a person with access leaves the team. |
| **Accountability** | Activities performed under shared accounts must be traceable to an individual through logging, scheduling records, or sign-out logs. |

### 8.4 Temporary Privileged Access

When a user requires elevated access beyond their standard role for a limited time (e.g., production database troubleshooting, emergency deployment support), the following process applies:

#### Temporary Access Process

| Step | Action | Responsible |
|------|--------|-------------|
| 1 | **Request** — Submit an Ivanti ticket specifying: the system, the elevated role/permission requested, the business justification, and the requested duration. | Requestor |
| 2 | **Approval** — The request is approved by the **system owner** and **Information Security** (or the IT Director for cross-system access). | System owner / InfoSec |
| 3 | **Grant** — IT provisions the elevated access. The Ivanti ticket is updated with the grant date and expected expiration. | Identity & Access |
| 4 | **Time limit** — Temporary access must not exceed **30 calendar days** unless re-approved. | Automated / Identity & Access |
| 5 | **Revocation** — Access is revoked on or before the expiration date. IT confirms revocation in the Ivanti ticket. | Identity & Access |
| 6 | **Logging** — All actions performed under temporary elevated access are logged and available for review. | System logging |

### 8.5 Periodic User Access Review

Business and functional managers must review user access at a defined frequency to verify that access is authorized and commensurate with current job responsibilities.

#### Review Schedule

| Access Type | Frequency | Reviewer |
|-------------|-----------|----------|
| **Privileged access** (§8.3) | Quarterly | Engineering leadership + system owner |
| **Standard user access** | Semi-annually | Engineering leadership + functional manager |
| **Service / shared accounts** | Semi-annually | Engineering leadership + system owner |

#### Review Procedure

1. Engineering leadership generates an access report for each in-scope system listing all users and their roles/permissions.
2. The designated reviewer evaluates each user's access:
   - Is the user still active (not terminated, not transferred)?
   - Is the user's access commensurate with their current job responsibilities?
   - Does the user's access comply with SoD requirements (see [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) §7)?
3. The reviewer must be **independent** — reviewers cannot review their own access.
4. Any inappropriate access identified is flagged as an exception and remediated within **10 business days**.
5. The completed review is signed and dated by the reviewer and retained for audit.

#### Evidence Retention

Access review documentation (reports, reviewer sign-off, exception remediation records) is retained for a minimum of **2 years** and made available for internal and external audit upon request.

### 8.6 Access Provisioning — Confirmation & Delegation of Authority

#### Delegation of Authority Matrix

The following matrix defines who is authorized to approve access requests by type:

| Access Type | Approver(s) | Escalation |
|-------------|-------------|------------|
| Standard developer onboarding (Tier 1) | Developer's direct manager | Engineering leadership |
| Azure DevOps project access | Project lead or engineering leadership | IT Director |
| SQL Server production access | DBA lead + engineering leadership | IT Director |
| Polaris enrollment access | Engineering leadership | IT Director |
| Privileged / admin access (any system) | System owner + Information Security | IT Director |
| Temporary elevated access | System owner + Information Security | IT Director |
| SOX-relevant data access | SOX data owner (Taylor Mermis / Michelle Keller) | Financial Controller |

#### Provisioning Confirmation

When IT completes provisioning for an access request, the following confirmation steps are required:

1. The control operator marks each provisioned access item as **"Provisioned as Approved"** in the Ivanti ticket with a timestamp.
2. The control operator verifies that the provisioned access matches exactly what was requested and approved — no more, no less.
3. The Ivanti ticket is updated to **Completed** status only after all items are provisioned and confirmed.
4. The completed Ivanti ticket serves as the evidence trail for audit sampling.

### 8.7 Access De-provisioning

When a user departs (termination, resignation) or changes roles (transfer, promotion), access must be promptly reviewed and adjusted.

#### De-provisioning Triggers

| Trigger | Source | SLA |
|---------|--------|-----|
| **Termination / resignation** | HR notification via [HR system] → Identity & Access | Access revoked within **1 business day** of separation date |
| **Role change / transfer** | Manager notification via Ivanti ticket | Access reviewed and adjusted within **5 business days** |
| **Contractor end-of-engagement** | Project lead notification via Ivanti ticket | Access revoked on or before the contract end date |

#### Automated De-provisioning

- Upon receiving a termination notification from HR, Identity & Access disables the user's **Active Directory account**, which cascades to revoke access to all AD-integrated and SSO-connected systems (OneLogin, Azure DevOps, Polaris, etc.).
- Automated de-provisioning is triggered **daily** by the HR feed to the identity management system.
- Systems not integrated with AD/SSO require **manual** de-provisioning (see below).

#### Manual De-provisioning

For systems not covered by automated de-provisioning, Identity & Access manually revokes access within the SLA:

| System | Manual Action Required |
|--------|----------------------|
| SQL Server (direct grants) | DBA removes user access |
| Informatica (local accounts) | Admin disables account |
| Third-party SaaS (if not SSO-integrated) | Admin disables account |

#### De-provisioning Confirmation

1. Identity & Access marks each system as **"Access Revoked"** in the Ivanti ticket with a timestamp.
2. For terminated users, a spot-check is performed: attempt to log in as the terminated user to confirm access is blocked.
3. The completed de-provisioning record is retained for audit purposes.

#### De-provisioning Verification

As part of the periodic user access review (§8.5), the reviewer verifies that all users who departed during the review period had their access revoked within the documented SLA. Any exceptions are flagged and investigated.

---

## Quick Reference

| Control | Standard |
|---------|----------|
| Transport | TLS 1.2+ required; HTTP disabled |
| Auth | OneLogin SSO + JWT with IAM roles |
| SQL | Parameterized queries only — no string concatenation |
| Input | Validate data type/format; sanitize all inputs |
| Output | Encode user-controllable data |
| Secrets | Config Server / Security Vault; never in code or prompts |
| XSS | DOMPurify for HTML; `encodeURIComponent` for URLs |
| SOX | Business classifies; SOX schemas mandatory; pre-approval for changes |
| AI Code | Untrusted until reviewed; must pass SAST/DAST/lint/dependency scan |
| Polaris | Markings for classification; Projects for access; audit logging for SOX |
| PII | Never in logs, errors, prompts, or non-prod without anonymization |
| Data Classification | Restricted > Confidential > Internal > Public |
| Passwords | 12-char min, complexity, 90-day max age, 12-history, 5-attempt lockout (§8.1) |
| Access provisioning | Ivanti ticket with delegation of authority approval; confirmed by IT (§8.6) |
| Access de-provisioning | Within 1 business day of separation; AD disable cascades to SSO (§8.7) |
| Privileged access | Documented in register; reviewed quarterly (§8.3) |
| Access reviews | Privileged quarterly, standard semi-annually (§8.5) |
| SoD | See [CICD-AND-BRANCHING.md](CICD-AND-BRANCHING.md) §7 |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
| 2026-02-13 | Ryan Mitchell | Added §7 Data Classification & PII |
| 2026-02-17 | Ryan Mitchell | Added §5.5 Polaris AI Security and Polaris Data Governance; updated quick reference |
| 2026-02-18 | Ryan Mitchell | Added §8 Access Management & IT General Controls (authentication policy, password exceptions, privileged access inventory, temporary access, periodic access review, delegation of authority, provisioning confirmation, de-provisioning) — KPMG ITGC remediation |
