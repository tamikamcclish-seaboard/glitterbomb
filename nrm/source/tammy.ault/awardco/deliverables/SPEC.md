# SPEC.md — 1471-HR Award System (Blink Recognition Platform)

> **Status:** Draft — Awaiting User Approval
> **Author:** 🔍 Business Analyst
> **Created:** 2026-04-10
> **Project:** 1471-HR Award System
> **Replaces:** AwardCo (retiring May 24, 2026)
> **Go-Live Target:** Late June 2026

---

## 1. Overview

Seaboard Foods is replacing its AwardCo employee recognition and rewards platform with a custom-built solution integrated with Blink for communication delivery. AwardCo retires May 24, 2026; the replacement goes live late June 2026. The system automates recognition communications for birthdays, service anniversaries, milestone anniversaries, and first days for approximately 5,400 employees — 1,400 with company email and 4,000 production workers without email who require physical recognition cards. The platform manages monetary rewards (gift cards, catalog items, cash/payroll equivalents) with full tax tracking through payroll integrations with ADP and UKG. Employee data flows from ADP HRIS as the authoritative source. The solution must provide HR administrative controls, manager advance notifications, budget tracking by cost center, and compliance-ready reward transaction reporting.

---

## 2. Domain & Capability

| Level | Classification |
|-------|---------------|
| **Level 1 Domain** | Human Resources |
| **Level 2 Capability** | Employee Relations |
| **Level 3 Sub-Capability** | Employee Engagement |

**Rationale:** Employee recognition and rewards programs are a core employee engagement function within HR Employee Relations. The system drives engagement through automated milestone recognition, monetary rewards, and manager-employee communication workflows.

---

## 3. Users & Personas

### 3.1 Employee — Email User (~1,400)

- **Who:** Salaried and office staff with company email addresses
- **Goals:** Receive recognition emails on birthdays, anniversaries, and first day; select and claim monetary rewards for milestone anniversaries; view reward history
- **Access:** Personal recognition history, reward selection portal, reward claim status

### 3.2 Employee — Production Worker (~4,000)

- **Who:** Production floor workers without company email
- **Goals:** Receive physical recognition cards for milestones; claim monetary rewards via QR code or instructions on physical card
- **Access:** Physical card with optional QR code for digital reward redemption

### 3.3 Manager

- **Who:** People managers with direct reports
- **Goals:** Receive advance notification (~1 week) of upcoming employee milestone events; view upcoming team recognition calendar; (future) manage cost center budget allocations
- **Access:** Team recognition calendar, advance email notifications, (future) budget dashboard

### 3.4 HR Generalist / HR Manager

- **Who:** HR staff who own and execute the recognition program
- **Goals:** Configure recognition rules and reward schedules; manually trigger recognition for corrections or special circumstances; monitor integration health; print and distribute physical cards; track reward selections and budget utilization
- **Access:** Full admin interface — recognition rules, reward configuration, card print queue, integration monitoring, all reports

### 3.5 Payroll / Finance

- **Who:** Payroll and finance staff responsible for tax compliance
- **Goals:** Receive reward transaction data for proper tax withholding and reporting; audit trail of all monetary rewards
- **Access:** Compliance reports, reward transaction export, payroll integration audit trail

### 3.6 User Provisioning

- All employee data (profiles, birthdays, hire dates, managers, cost centers) sourced from **ADP HRIS**
- Daily or real-time integration with ADP for employee data synchronization
- Manager-to-employee relationships derived from ADP data
- Employee email status (has email vs. no email) determined from ADP profile

---

## 4. User Journeys

### UJ-01: Automated Birthday Recognition

1. System runs daily check against ADP-sourced employee data for upcoming birthdays
2. On the employee's birthday, system triggers recognition delivery:
   - **Email employees:** System sends a branded birthday recognition email
   - **Production workers:** System queues a printable birthday recognition card
3. No monetary reward is associated with birthday recognition
4. Recognition event is logged (employee ID, event type, date, delivery method)

### UJ-02: Automated Service Anniversary Recognition

1. System runs daily check against ADP-sourced hire dates for upcoming service anniversaries
2. On the anniversary date, system triggers recognition delivery:
   - **Non-milestone years:** Recognition-only email or physical card (no monetary reward)
   - **Milestone years (every 5 years):** Recognition email/card + monetary reward notification
3. For milestone anniversaries, employee receives instructions to select their reward (see UJ-05)
4. Recognition event is logged with all tracking data

### UJ-03: Automated First Day Recognition

1. System reads employee start date from ADP HRIS
2. On the employee's first day (hire date), system triggers a welcome recognition:
   - **Email employees:** Welcome/first day recognition email
   - **Production workers:** Welcome physical card
3. No monetary reward is associated with first day recognition
4. Recognition event is logged

### UJ-04: Manager Advance Notification

1. System runs daily check for recognition events occurring in the next ~7 days
2. System sends email notification to the employee's manager with:
   - Employee name
   - Recognition type (birthday, service anniversary, milestone anniversary, first day)
   - Event date
3. Notification applies to all recognition types
4. Notification delivery is logged

### UJ-05: Monetary Reward Selection

1. Employee receives milestone anniversary recognition (from UJ-02) with a link or instructions to select their reward
2. Employee navigates to the reward selection portal (web-based; production workers use QR code from physical card)
3. Employee selects reward type: gift card, item from catalog, or cash/payroll equivalent
4. System logs the selection with all required data fields:
   - Employee Name, Employee ID, Date Gift Received, File # / Reference Number, Monetary Amount, Gift Type, Specific Gift Details, Cost Center, Pay Group
5. Employee receives confirmation of their selection
6. Selection is queued for payroll integration (UJ-06)

### UJ-06: Payroll Data Integration

1. System collects all finalized reward selections since the last integration run
2. System transmits reward transaction data to **ADP** and **UKG** payroll systems
3. Data transmitted includes: Employee ID, Employee Name, Date, Amount, Cost Center, File/Reference Number, Pay Group
4. Integration enables proper tax withholding and reporting
5. Integration status and transmission log recorded for audit trail
6. **Workaround (initial state):** If automated integration is not feasible at launch, system generates a structured export file (CSV/Excel) for manual upload by Payroll

### UJ-07: Physical Card Generation

1. For employees without company email, system generates a printable recognition card for each event
2. Card includes:
   - Employee name
   - Milestone details (type, years of service for anniversaries)
   - Congratulations message
   - Reward claim instructions (if milestone anniversary) — potentially a QR code for digital redemption
3. HR receives a notification and/or print queue dashboard showing cards ready to print
4. HR prints cards and distributes via supervisor or internal delivery method
5. Card generation and distribution status is tracked

### UJ-08: Budget Tracking by Cost Center

1. HR admin navigates to the budget tracking dashboard
2. System displays budget utilization for each cost center:
   - **Animal Ops:** $31,500 annual budget
   - **Plant Ops:** $31,500 annual budget
   - **KC:** $7,000 annual budget
3. Dashboard shows: allocation, spent to date, remaining budget, transaction history
4. (Future) Alerts when approaching budget limits
5. (Future) Individual manager budget allocation and tracking

### UJ-09: HR Administration

1. HR admin logs into the admin interface
2. HR admin can:
   - **Recognition Rules:** Configure which events trigger recognition, timing, and delivery methods
   - **Reward Schedules:** Define milestone years and corresponding reward dollar amounts
   - **Manual Triggers:** Manually send recognition for corrections or special circumstances
   - **Integration Monitoring:** View ADP sync status, payroll integration status, error logs
   - **Card Print Queue:** View and manage pending physical cards
   - **Reports:** Generate operational, financial, and compliance reports
3. Changes take effect immediately upon save

### UJ-10: Reporting & Compliance

1. HR or Payroll/Finance user navigates to the reports section
2. User selects report type:
   - **Operational:** Upcoming events, reward selections by type, integration status
   - **Financial:** Budget utilization by cost center, total spending, average reward by milestone, trends
   - **Compliance:** All reward transactions with tax data, payroll integration audit trail
3. User applies filters (date range, cost center, recognition type, employee)
4. System displays sortable results
5. User exports to CSV or Excel

---

## 5. Functional Requirements

### Recognition Engine

| ID | Requirement |
|----|-------------|
| **FR-01** | The system SHALL read employee profile data (birthday, hire date, manager, cost center, email status) from ADP HRIS via daily or real-time integration. |
| **FR-02** | The system SHALL automatically trigger birthday recognition on the employee's birth date annually. |
| **FR-03** | The system SHALL automatically trigger service anniversary recognition on the employee's hire date annually. |
| **FR-04** | The system SHALL automatically trigger first day recognition on the employee's hire date (one-time event). |
| **FR-05** | The system SHALL distinguish milestone anniversary years (every 5 years: 5, 10, 15, 20, 25, 30, 35, 40) from non-milestone years and apply monetary rewards only to milestone years. |
| **FR-06** | The system SHALL send manager email notifications approximately 7 days prior to any employee recognition event, including employee name, recognition type, and event date. |

### Communication Delivery

| ID | Requirement |
|----|-------------|
| **FR-07** | The system SHALL send recognition emails to employees with company email addresses. |
| **FR-08** | The system SHALL generate printable recognition cards for employees without company email. |
| **FR-09** | The system SHALL determine delivery method (email vs. physical card) based on the employee's email status in ADP HRIS. |
| **FR-10** | Physical recognition cards SHALL include: employee name, milestone details, congratulations message, and reward claim instructions with QR code (for milestone anniversaries). |
| **FR-11** | The system SHALL maintain a print queue dashboard showing pending physical cards for HR to print and distribute. |

### Rewards Management

| ID | Requirement |
|----|-------------|
| **FR-12** | The system SHALL provide a reward selection portal where milestone anniversary recipients can choose: gift card, catalog item, or cash/payroll equivalent. |
| **FR-13** | The system SHALL allow HR admins to configure milestone anniversary reward amounts by years of service. |
| **FR-14** | The system SHALL log every reward selection with: Employee Name, Employee ID, Date Gift Received, File # / Reference Number, Monetary Amount, Gift Type, Specific Gift Details, Cost Center, and Pay Group. |
| **FR-15** | The system SHALL send a confirmation to the employee upon reward selection. |

### Payroll Integration

| ID | Requirement |
|----|-------------|
| **FR-16** | The system SHALL transmit reward transaction data to ADP for tax withholding and reporting. Data includes: Employee ID, Name, Date, Amount, Cost Center, File/Reference Number, Pay Group. |
| **FR-17** | The system SHALL transmit reward transaction data to UKG for tax withholding and reporting with the same data elements. |
| **FR-18** | The system SHALL provide a manual export option (CSV/Excel) as a workaround if automated payroll integration is not available at launch. |
| **FR-19** | The system SHALL maintain an audit trail of all payroll data transmissions (date, payload, status, errors). |

### Budget Tracking

| ID | Requirement |
|----|-------------|
| **FR-20** | The system SHALL track recognition spending by cost center against annual budget allocations. |
| **FR-21** | The system SHALL display budget utilization reports showing allocation, spent to date, remaining budget, and transaction history per cost center. |
| **FR-22** | The system SHALL support configurable annual budget amounts per cost center (initial: Animal Ops $31,500, Plant Ops $31,500, KC $7,000). |
| **FR-23** | (Future) The system SHALL alert HR administrators when a cost center is approaching its budget limit. |
| **FR-24** | (Future) The system SHALL support budget allocation and tracking at the individual manager level. |

### Administration

| ID | Requirement |
|----|-------------|
| **FR-25** | The system SHALL provide an HR admin interface for configuring recognition rules, reward schedules, and delivery settings. |
| **FR-26** | The system SHALL allow HR admins to manually trigger recognition events for corrections or special circumstances. |
| **FR-27** | The system SHALL provide integration health monitoring showing ADP sync status, payroll integration status, and error logs. |
| **FR-28** | The system SHALL allow HR admins to enable/disable specific recognition types. |

### Reporting

| ID | Requirement |
|----|-------------|
| **FR-29** | The system SHALL provide operational reports: upcoming recognition events (by date range, cost center, type), reward selections by type, and integration status. |
| **FR-30** | The system SHALL provide financial reports: budget utilization by cost center, total spending by time period, average reward amount by milestone year, spending trends. |
| **FR-31** | The system SHALL provide compliance reports: all reward transactions with tax data and payroll integration audit trail. |
| **FR-32** | The system SHALL support report filtering by date range, cost center, recognition type, and employee. |
| **FR-33** | The system SHALL support report export to CSV and Excel (.xlsx) formats. |

### Key Metrics

| ID | Requirement |
|----|-------------|
| **FR-34** | The system SHALL track and display: number of recognition events per month, reward selection breakdown by type (%), budget utilization % by cost center, cost per recognition event, and employee reward claim rate. |

---

## 6. Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| **NFR-01** | All page loads and interactions SHALL complete within 2 seconds under normal load. |
| **NFR-02** | The system SHALL support the full employee population (~5,400) with concurrent access from HR staff, managers, and employees claiming rewards. |
| **NFR-03** | The UI SHALL conform to WCAG 2.1 Level AA accessibility standards. |
| **NFR-04** | The UI SHALL be responsive, supporting desktop, tablet, and mobile screen sizes (production workers may redeem via phone). |
| **NFR-05** | Authentication SHALL be handled via Microsoft Entra ID (Azure AD) for HR staff and managers. Employee reward redemption SHALL use a token-based link or QR code (no Entra ID required for production workers). |
| **NFR-06** | All communication SHALL be encrypted via HTTPS (TLS 1.2+). |
| **NFR-07** | Reward transaction data SHALL be retained for a minimum of 7 years for tax compliance. |
| **NFR-08** | The ADP integration SHALL run at minimum daily; real-time sync preferred if ADP API supports it. |
| **NFR-09** | The system SHALL be available 99.5% uptime during business hours (recognition events can be slightly delayed but must not be lost). |
| **NFR-10** | All reward transactions SHALL be immutable once finalized (no silent edits — only append/correction workflows). |
| **NFR-11** | Email delivery SHALL use Microsoft Graph API or Blink platform APIs for communication delivery. |

---

## 7. Out of Scope

The following are explicitly **not included** in v1:

- **Gift card / catalog vendor integration** — v1 tracks reward selections; actual gift card provisioning or catalog fulfillment is handled outside the system (manual or future integration)
- **Automated physical card printing** — HR manually prints from the queue; automated print-to-mail service is a future enhancement
- **Manager budget self-service** — Manager-level budget allocation and tracking is future state (FR-23, FR-24)
- **Native mobile app** — Responsive web design for reward redemption; no iOS/Android app
- **Blink platform deep integration** — Blink is the communication delivery channel; this system owns the recognition logic and data. Blink integration is limited to sending recognition messages
- **Historical AwardCo data migration** — Past AwardCo recognition history is not migrated; system starts fresh
- **Employee self-service profile management** — ADP is the authoritative source; employees do not edit their profiles in this system

---

## 8. Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| SC-01 | All 4 recognition types (birthday, anniversary, milestone, first day) fire automatically on correct dates | Daily event log audit shows 100% trigger accuracy for 30 consecutive days |
| SC-02 | Manager notifications arrive ~7 days before each recognition event | Notification log shows delivery within 6–8 day window for all events |
| SC-03 | Production workers receive physical cards within 2 business days of event | HR card queue processing time tracked; 95% within SLA |
| SC-04 | Employees can select and confirm a reward within 3 minutes | Timed user testing on reward selection flow |
| SC-05 | Reward transaction data reaches payroll systems (ADP/UKG) within 1 business day of selection | Integration log shows successful transmission within SLA |
| SC-06 | Budget utilization reports are accurate to within $1 of actual spending | Reconciliation audit at end of first quarter |
| SC-07 | Zero reward transactions are lost or untracked during the AwardCo → Blink transition | Pre-go-live and post-go-live audit reconciliation |
| SC-08 | System is operational before AwardCo contract expiration | Go-live date is before or on the contractual cutover date |

---

## 9. Resolved Decisions

All open questions have been resolved with recommended decisions.

| # | Question | Decision |
|---|----------|----------|
| OQ-01 | Which specific milestone anniversary years qualify for monetary rewards? | **Every 5 years: 5, 10, 15, 20, 25, 30, 35, 40.** Industry standard cadence. HR-configurable in admin panel — HR can add or remove milestone years without code changes. |
| OQ-02 | What are the monetary reward amounts for each milestone year? | **Graduated scale, HR-configurable, seeded with defaults:** 5yr=$50, 10yr=$100, 15yr=$150, 20yr=$250, 25yr=$350, 30yr=$500, 35yr=$600, 40yr=$750. HR must confirm actual amounts before go-live. These defaults fit the $70K combined annual budget. |
| OQ-03 | What is the specific ADP API for employee data integration? | **ADP Workforce Now REST API (primary), flat-file SFTP as fallback.** `IAdpSyncService` interface abstracts data retrieval. `AdpApiSyncService` targets WFN Workers v2 API. `AdpFileSyncService` parses standard ADP CSV/fixed-width export as fallback. Config toggle selects active implementation. ADP Marketplace app registration should start immediately (2–4 week lead time). |
| OQ-04 | What is the UKG integration method? | **Manual CSV export initially; UKG Pro API as future enhancement.** System generates formatted CSV/Excel matching UKG import template. HR/Payroll downloads and uploads manually. Automated UKG API integration is a post-go-live enhancement. This de-risks the June deadline. |
| OQ-05 | Will Blink provide APIs for sending recognition messages, or will the system use email/Graph API directly? | **Microsoft Graph API for all email delivery; Blink for non-email channels only (future).** Graph API is proven in this environment. `IEmailService` interface allows swapping in a Blink provider later. When Blink APIs stabilize, add `BlinkNotificationService` for push notifications to the ~4,000 production workers. Blink is an additive channel, not a replacement for email. |
| OQ-06 | How should production workers authenticate for reward redemption? | **Time-limited HMAC-signed token embedded in QR code on physical card.** 30-day expiry, tied to specific employee + event. URL: `https://awards.seaboardfoods.com/claim/{token}`. Worker scans QR → lands on Reward Claim Portal → selects reward. Token is tamper-proof, single-use for selection, contains no PII. Rate limiting prevents brute force. Supervisor-assisted access is the manual backup for workers without smartphones. |
| OQ-07 | Is there a specific ADP field for "File #" (reference number), or is it generated by this system? | **Read from ADP employee profile.** ADP Workforce Now "File Number" is a system-generated employee identifier exposed in the WFN Workers API. During ADP sync, mapped to `Employees.FileNumber`. Denormalized to `RewardTransactions` at reward creation for export immutability. If ADP sync isn't available yet, HR can manually enter File Numbers via admin. |
| OQ-08 | Should the system support reward catalog browsing? | **Capture selection type and amount only; no catalog in v1.** Employee sees reward amount, selects: Gift Card (specify retailer preference), Catalog Item (describe desired item), or Cash/Payroll. System logs selection; HR fulfills manually. Catalog browsing is a v2 enhancement — building a vendor-integrated marketplace is out of scope for June. |
| OQ-09 | What is the pay group structure? | **Sourced from ADP as-is; stored as a string field.** During ADP sync, read pay group from worker profile → store in `Employees.PayGroup`. Denormalized to `RewardTransactions.PayGroup` at reward creation. Included in payroll export files. No enumeration or validation in-app — treated as opaque pass-through data. |

### Decisions Requiring Business Confirmation Before Go-Live

| Priority | Decision | Why |
|----------|----------|-----|
| **Must confirm** | OQ-02 — Reward amounts | Directly affects employee expectations and budget. Defaults are reasonable but HR must approve final schedule. |
| **Must confirm** | OQ-03 — ADP API access | ADP Marketplace registration has 2–4 week lead time. Must start immediately. |
| **Should confirm** | OQ-05 — Blink API availability | Determines whether Blink adds value at launch or is post-launch only. |

---

*End of SPEC.md*
