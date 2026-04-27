# PLAN.md — 1471-HR Award System (Blink Recognition Platform)

> **Status:** Draft — Awaiting User Approval
> **Author:** ⚡ Developer (primary), with contributions from 🏗️ Platform Engineer, 🧪 Tester
> **Created:** 2026-04-10
> **Project:** 1471-HR Award System
> **Phase:** 4 — Plan
> **Source:** SPEC.md (Draft), PLATFORM.md (Draft)

---

## 1. Architecture Overview ⚡

### System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Browser (Any Device)"]
        SPA["React SPA<br/>TypeScript + MUI + Vite"]
    end

    subgraph SWA["Azure Static Web Apps"]
        SWAAuth["SWA Built-in Auth<br/>(Entra ID Provider)"]
        StaticHost["Static File Host"]
    end

    subgraph AppSvc["Azure App Service"]
        API[".NET 8 REST API<br/>ASP.NET Core Web API"]
        SvcLayer["Service Layer"]
        RepoLayer["Repository Layer<br/>EF Core 8"]
        PDFGen["PDF Generator<br/>(QuestPDF)"]
    end

    subgraph AzFunc["Azure Functions"]
        RecogEngine["Recognition Engine<br/>Daily Timer: 0 0 6 * * *<br/>(Midnight CST)"]
        ADPSync["ADP Sync<br/>Daily Timer + HTTP Trigger"]
        PayrollExport["Payroll Export<br/>Scheduled + On-Demand"]
        ManagerNotify["Manager Notifier<br/>Daily Timer"]
    end

    subgraph Data["Azure SQL Database"]
        DB[("AwardDB<br/>Employees, Events<br/>Rewards, Budgets<br/>Audit Logs")]
    end

    subgraph External["External Systems"]
        ADP["ADP HRIS<br/>(Employee Data)"]
        ADPPayroll["ADP Payroll<br/>(Tax Reporting)"]
        UKG["UKG Payroll<br/>(Tax Reporting)"]
        EntraID["Microsoft Entra ID"]
        GraphAPI["Microsoft Graph API<br/>(Email Delivery)"]
    end

    subgraph Ops["Operations"]
        KV["Azure Key Vault<br/>API Keys, Conn Strings<br/>Token Signing Keys"]
        AppIns["Application Insights<br/>Logging & Monitoring"]
    end

    SPA -->|"HTTPS"| SWA
    SWA -->|"/.auth/login/aad"| EntraID
    SWA -->|"X-MS-CLIENT-PRINCIPAL"| API
    StaticHost -->|"Serves"| SPA
    API --> SvcLayer --> RepoLayer --> DB
    API --> PDFGen
    RecogEngine -->|"Check Dates"| DB
    RecogEngine -->|"Send Recognition"| GraphAPI
    RecogEngine -->|"Queue Cards"| DB
    ADPSync -->|"Pull Employee Data"| ADP
    ADPSync -->|"Upsert Employees"| DB
    PayrollExport -->|"Read Rewards"| DB
    PayrollExport -->|"Transmit"| ADPPayroll
    PayrollExport -->|"Transmit"| UKG
    ManagerNotify -->|"Check Upcoming"| DB
    ManagerNotify -->|"Send Notifications"| GraphAPI
    API --> KV
    AzFunc --> KV
    API --> AppIns
    AzFunc --> AppIns
```

### Data Flow Description

1. **ADP Sync:** Azure Function runs daily (or on-demand via HTTP trigger). Pulls employee profiles from ADP HRIS API — birthday, hire date, email, manager, cost center, pay group, file #. Upserts into Employees table.
2. **Recognition Engine:** Azure Function runs daily at midnight CST. Queries Employees table for today's birthdays, hire anniversaries, milestone anniversaries, and first days. For each match: creates RecognitionEvent record, sends email via Graph API (email employees) or queues physical card (production workers).
3. **Manager Notifications:** Azure Function runs daily. Queries for recognition events in the next 7 days. Sends advance notification emails to managers via Graph API.
4. **Reward Selection:** Employee accesses reward portal via token link. React SPA authenticates via token (production workers) or Entra ID (email employees). Employee selects reward type → API creates RewardTransaction → confirmation displayed.
5. **Payroll Export:** Azure Function runs on schedule or on-demand. Reads finalized RewardTransactions. Transmits to ADP and UKG via API or generates CSV/Excel for manual upload. Logs integration status.
6. **HR Administration:** HR admin authenticates via Entra ID. Manages recognition rules, reward schedules, budgets, print queue, and reports through the admin interface.
7. **Physical Cards:** HR views print queue in admin interface. API generates PDF cards via QuestPDF. HR downloads, prints, and distributes. Marks cards as printed/distributed.

### Constraint Traceability

| Flow | Constraints |
|------|------------|
| SWA + React frontend | PC-01, PC-05 |
| .NET REST API on App Service | PC-02, PC-08 |
| Azure Functions (recognition, sync, export) | PC-03 |
| Azure SQL + EF Core | PC-04, PC-10, PC-11 |
| SWA built-in auth (Entra ID) | PC-05 |
| Token-based employee reward auth | PC-06 |
| Graph API email delivery | PC-07 |
| PDF card generation | PC-08 |
| Key Vault secrets | PC-09 |
| Local dev 3-process stack | PC-12 |

---

## 2. Tech Stack ⚡

### Frontend

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 18.x | UI framework |
| TypeScript | 5.x | Type safety |
| Vite | 5.x | Build tool + dev server |
| Material UI (MUI) | 5.x | Component library |
| React Router | 6.x | Client-side routing |
| Recharts | 2.x | Charts (budget, metrics) |
| Axios | 1.x | HTTP client for API calls |
| QRCode.react | 3.x | QR code generation for physical cards |
| @azure/static-web-apps-cli | 2.x | Local auth emulation (devDep) |

### Backend

| Technology | Version | Purpose |
|-----------|---------|---------|
| .NET | 8.0 | Runtime |
| ASP.NET Core Web API | 8.0 | REST API framework |
| Entity Framework Core | 8.0 | ORM |
| Microsoft.Graph SDK | 5.x | Email delivery + AD integration |
| QuestPDF | 2024.x | Physical card PDF generation |
| FluentValidation | 11.x | Input validation |
| Serilog | 3.x | Structured logging |
| Serilog.Sinks.ApplicationInsights | — | Log sink |
| Swashbuckle.AspNetCore | 6.9 | OpenAPI/Swagger |
| CsvHelper | 33.x | CSV export for payroll |
| ClosedXML | 0.104.x | Excel export for payroll/reports |

### Azure Functions

| Technology | Version | Purpose |
|-----------|---------|---------|
| Azure Functions | v4 | Hosting runtime |
| .NET 8 (isolated worker) | 8.0 | Function code |
| Microsoft.Graph SDK | 5.x | Email delivery |
| Entity Framework Core | 8.0 | Database access |

### Database

| Technology | Tier | Purpose |
|-----------|------|---------|
| Azure SQL Database | S1 (initial) | Relational persistence |

### Infrastructure

| Technology | Purpose |
|-----------|---------|
| Bicep | Infrastructure-as-code |
| Azure DevOps Pipelines | CI/CD |

### Testing

| Technology | Purpose |
|-----------|---------|
| Vitest | Frontend unit tests |
| React Testing Library | Component testing |
| Playwright | E2E tests |
| xUnit | Backend unit + integration tests |
| NSubstitute | .NET mocking |
| FluentAssertions | .NET assertion library |
| WebApplicationFactory | .NET integration test host |

---

## 3. Data Model ⚡

### Entity Relationship Diagram

```mermaid
erDiagram
    Employees {
        int Id PK
        string AdpEmployeeId UK "ADP Employee ID"
        string FileNumber UK "ADP File #"
        string FirstName
        string LastName
        string Email "nullable - null for production workers"
        date BirthDate
        date HireDate
        string CostCenter
        string PayGroup
        int ManagerId FK "nullable, self-ref"
        bool HasCompanyEmail
        bool IsActive
        string EntraObjectId "nullable - null for production workers"
        datetime CreatedAt
        datetime UpdatedAt
        datetime LastSyncedAt
    }

    RecognitionEvents {
        int Id PK
        int EmployeeId FK
        string EventType "Birthday | ServiceAnniversary | MilestoneAnniversary | FirstDay"
        date EventDate
        int YearsOfService "nullable - for anniversaries"
        string DeliveryMethod "Email | PhysicalCard"
        string DeliveryStatus "Pending | Sent | Queued | Printed | Distributed"
        bool ManagerNotified
        datetime ManagerNotifiedAt "nullable"
        bool HasMonetaryReward
        decimal RewardAmount "nullable"
        datetime CreatedAt
        datetime ProcessedAt "nullable"
    }

    RewardTransactions {
        int Id PK
        int RecognitionEventId FK
        int EmployeeId FK
        string EmployeeName "denormalized for export"
        string AdpEmployeeId "denormalized for export"
        string FileNumber "denormalized for export"
        date DateGiftReceived
        decimal MonetaryAmount
        string GiftType "GiftCard | CatalogItem | CashPayroll"
        string GiftDetails "nullable - retailer, item desc"
        string CostCenter "denormalized for export"
        string PayGroup "denormalized for export"
        string Status "Pending | Selected | Finalized | ExportedToPayroll"
        string RedemptionToken UK "time-limited token for employee access"
        datetime TokenExpiresAt
        datetime SelectedAt "nullable"
        datetime FinalizedAt "nullable"
        datetime CreatedAt
    }

    PayrollExports {
        int Id PK
        string TargetSystem "ADP | UKG"
        string ExportMethod "API | SFTP | ManualCSV"
        string Status "Pending | InProgress | Completed | Failed"
        int TransactionCount
        decimal TotalAmount
        string FilePath "nullable - for file-based exports"
        string ErrorMessage "nullable"
        datetime StartedAt
        datetime CompletedAt "nullable"
        datetime CreatedAt
    }

    PayrollExportLines {
        int Id PK
        int PayrollExportId FK
        int RewardTransactionId FK
        string Status "Included | Skipped | Error"
        string ErrorMessage "nullable"
    }

    BudgetAllocations {
        int Id PK
        string CostCenter UK
        int FiscalYear
        decimal AnnualBudget
        decimal SpentToDate "computed"
        bool IsActive
        datetime CreatedAt
        datetime UpdatedAt
    }

    RewardSchedule {
        int Id PK
        int MilestoneYear "5, 10, 15, 20, etc"
        decimal RewardAmount
        bool IsActive
        datetime CreatedAt
        datetime UpdatedAt
    }

    RecognitionRules {
        int Id PK
        string EventType "Birthday | ServiceAnniversary | MilestoneAnniversary | FirstDay"
        bool IsEnabled
        string EmailTemplateSubject
        string EmailTemplateBody
        string CardTemplateMessage
        int ManagerNotifyDaysBefore "default 7"
        datetime CreatedAt
        datetime UpdatedAt
    }

    PhysicalCardQueue {
        int Id PK
        int RecognitionEventId FK
        int EmployeeId FK
        string CardStatus "Queued | Generated | Printed | Distributed"
        string PdfPath "nullable - path to generated PDF"
        datetime QueuedAt
        datetime GeneratedAt "nullable"
        datetime PrintedAt "nullable"
        datetime DistributedAt "nullable"
    }

    IntegrationLogs {
        int Id PK
        string IntegrationType "ADPSync | PayrollExport | EmailDelivery | ManagerNotification"
        string Status "Started | Completed | Failed"
        string Direction "Inbound | Outbound"
        int RecordCount "nullable"
        string ErrorMessage "nullable"
        string Details "JSON payload summary"
        datetime StartedAt
        datetime CompletedAt "nullable"
    }

    EmailLogs {
        int Id PK
        int RecognitionEventId FK "nullable"
        string RecipientEmail
        string RecipientType "Employee | Manager"
        string EmailType "Recognition | ManagerNotification | RewardConfirmation"
        string Subject
        string Status "Queued | Sent | Failed"
        string ErrorMessage "nullable"
        datetime SentAt "nullable"
        datetime CreatedAt
    }

    SystemSettings {
        int Id PK
        string Key UK
        string Value
        string Description
        datetime UpdatedAt
        string UpdatedBy
    }

    Employees ||--o{ RecognitionEvents : "receives"
    Employees ||--o{ RewardTransactions : "claims"
    Employees ||--o| Employees : "managed by"
    Employees ||--o{ PhysicalCardQueue : "receives card"
    RecognitionEvents ||--o| RewardTransactions : "may have reward"
    RecognitionEvents ||--o| PhysicalCardQueue : "may generate card"
    RecognitionEvents ||--o{ EmailLogs : "triggers emails"
    RewardTransactions ||--o{ PayrollExportLines : "exported in"
    PayrollExports ||--o{ PayrollExportLines : "contains"
    RewardSchedule ||--o{ RecognitionEvents : "defines amount"
```

### Key Design Decisions

1. **Denormalized reward transactions:** Employee name, ADP ID, file number, cost center, and pay group are stored directly on `RewardTransactions` for payroll export compliance. This ensures export data is immutable and accurate as of the reward date, even if the employee record changes later (PC-11).

2. **Token-based reward redemption:** `RewardTransactions.RedemptionToken` is a unique, time-limited token that allows production workers to access the reward selection portal without Entra ID authentication (PC-06).

3. **Physical card queue:** Separate table tracks card lifecycle (queued → generated → printed → distributed) for HR workflow management.

4. **Integration logs:** Comprehensive audit trail for all external system interactions (ADP sync, payroll export, email delivery) per FR-19.

---

## 4. API Design ⚡

### Endpoint Overview

#### Employee Management (ADP Integration)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/employees` | HR Admin | List employees with filtering (cost center, email status, active) |
| GET | `/api/employees/{id}` | HR Admin | Get employee detail |
| POST | `/api/employees/sync` | HR Admin | Trigger on-demand ADP sync |
| GET | `/api/employees/sync/status` | HR Admin | Get last sync status |

#### Recognition Events

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/recognition-events` | HR Admin | List events with filtering (type, date range, status, cost center) |
| GET | `/api/recognition-events/upcoming` | HR Admin, Manager | Get upcoming events (next 30 days); managers see team only |
| POST | `/api/recognition-events/manual` | HR Admin | Manually trigger recognition event |
| GET | `/api/recognition-events/{id}` | HR Admin | Get event detail |

#### Rewards

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/rewards/claim/{token}` | Token (no Entra) | Get reward details for token-based redemption |
| POST | `/api/rewards/claim/{token}` | Token (no Entra) | Submit reward selection |
| GET | `/api/rewards` | HR Admin | List all reward transactions with filtering |
| GET | `/api/rewards/{id}` | HR Admin | Get reward detail |
| GET | `/api/rewards/schedule` | HR Admin | Get milestone reward schedule |
| PUT | `/api/rewards/schedule` | HR Admin | Update milestone reward schedule |

#### Payroll Export

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/payroll/export` | HR Admin, Payroll | Trigger payroll export (specify target: ADP, UKG, or both) |
| GET | `/api/payroll/exports` | HR Admin, Payroll | List export history |
| GET | `/api/payroll/exports/{id}` | HR Admin, Payroll | Get export detail with line items |
| GET | `/api/payroll/exports/{id}/download` | HR Admin, Payroll | Download CSV/Excel export file |

#### Physical Cards

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/cards/queue` | HR Admin | List pending physical cards |
| GET | `/api/cards/{id}/pdf` | HR Admin | Download card PDF |
| PATCH | `/api/cards/{id}/status` | HR Admin | Update card status (printed, distributed) |
| POST | `/api/cards/batch-print` | HR Admin | Generate PDFs for multiple queued cards |

#### Budget

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/budgets` | HR Admin | List all cost center budgets |
| GET | `/api/budgets/{costCenter}` | HR Admin, Manager | Get budget detail for cost center |
| PUT | `/api/budgets/{costCenter}` | HR Admin | Update budget allocation |
| GET | `/api/budgets/summary` | HR Admin | Budget utilization summary across all cost centers |

#### Reports

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/reports/operational` | HR Admin | Upcoming events, reward selections, integration status |
| GET | `/api/reports/financial` | HR Admin, Payroll | Budget utilization, spending trends, avg reward by milestone |
| GET | `/api/reports/compliance` | HR Admin, Payroll | All reward transactions with tax data, audit trail |
| GET | `/api/reports/metrics` | HR Admin | KPIs: events/month, selection breakdown, claim rate |
| GET | `/api/reports/export` | HR Admin, Payroll | Export report as CSV or Excel (format query param) |

#### Configuration

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/config/recognition-rules` | HR Admin | Get all recognition rules |
| PUT | `/api/config/recognition-rules/{eventType}` | HR Admin | Update recognition rule (enable/disable, template, notification days) |
| GET | `/api/config/settings` | HR Admin | Get system settings |
| PUT | `/api/config/settings` | HR Admin | Update system settings |

#### Health & Monitoring

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/health` | Anonymous | Health check |
| GET | `/api/integrations/status` | HR Admin | Integration health dashboard data |

---

## 5. Frontend Design ⚡

### Screen Inventory

| # | Screen | Route | Personas | Source Journey |
|---|--------|-------|----------|---------------|
| S1 | Login | `/login` | All (Entra ID users) | — |
| S2 | HR Dashboard | `/` | HR Admin | UJ-09, UJ-10 |
| S3 | Recognition Events | `/events` | HR Admin | UJ-01–UJ-04, UJ-09 |
| S4 | Reward Management | `/rewards` | HR Admin | UJ-05, UJ-09 |
| S5 | Card Print Queue | `/cards` | HR Admin | UJ-07 |
| S6 | Payroll Exports | `/payroll` | HR Admin, Payroll | UJ-06 |
| S7 | Budget Dashboard | `/budgets` | HR Admin | UJ-08 |
| S8 | Reports | `/reports` | HR Admin, Payroll | UJ-10 |
| S9 | Configuration | `/config` | HR Admin | UJ-09 |
| S10 | Manager Calendar | `/manager` | Manager | UJ-04 |
| S11 | Reward Claim Portal | `/claim/{token}` | Employee (token-based) | UJ-05 |

### Component Library

| Component | Purpose | Used In |
|-----------|---------|---------|
| AppShell | Layout: gradient header, sidebar nav, content outlet | All screens |
| GradientHeader | Seaboard-branded header with user info | AppShell |
| SidebarNav | Role-based navigation accordion | AppShell |
| StatusChip | Colored status indicators | S3, S4, S5, S6 |
| MetricCard | KPI card with value, label, trend | S2, S7 |
| DataGrid | Sortable/filterable table with pagination | S3, S4, S5, S6, S8 |
| FilterPanel | Collapsible filter sidebar | S3, S4, S8 |
| BudgetGauge | Visual budget utilization (bar/radial) | S7 |
| RecognitionCalendar | Calendar view of upcoming events | S3, S10 |
| CardPreview | PDF card preview thumbnail | S5 |
| RewardSelector | Gift card / catalog / cash selection form | S11 |
| ExportDropdown | CSV/Excel export button | S6, S8 |
| ToastNotification | Success/error slide-in notifications | All screens |
| ConfirmModal | Confirmation dialog with backdrop blur | S4, S5, S6, S9 |
| EmptyState | Styled placeholder for empty data | All screens |
| TimelineView | Integration event timeline | S2 |

### Project Structure

```
frontend/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── staticwebapp.config.json
├── public/
│   └── assets/
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── theme.ts                    # MUI theme with Seaboard tokens
    ├── api/
    │   ├── axiosClient.ts          # Configured Axios instance
    │   ├── employeeApi.ts
    │   ├── recognitionApi.ts
    │   ├── rewardApi.ts
    │   ├── payrollApi.ts
    │   ├── cardApi.ts
    │   ├── budgetApi.ts
    │   ├── reportApi.ts
    │   └── configApi.ts
    ├── auth/
    │   ├── AuthContext.tsx
    │   ├── TokenAuthContext.tsx     # Token-based auth for reward claim
    │   └── swaAuth.ts
    ├── components/
    │   ├── layout/
    │   │   ├── AppShell.tsx
    │   │   ├── GradientHeader.tsx
    │   │   └── SidebarNav.tsx
    │   ├── shared/
    │   │   ├── StatusChip.tsx
    │   │   ├── MetricCard.tsx
    │   │   ├── DataGrid.tsx
    │   │   ├── FilterPanel.tsx
    │   │   ├── ExportDropdown.tsx
    │   │   ├── ToastNotification.tsx
    │   │   ├── ConfirmModal.tsx
    │   │   └── EmptyState.tsx
    │   ├── recognition/
    │   │   └── RecognitionCalendar.tsx
    │   ├── rewards/
    │   │   └── RewardSelector.tsx
    │   ├── cards/
    │   │   └── CardPreview.tsx
    │   └── budget/
    │       └── BudgetGauge.tsx
    ├── pages/
    │   ├── LoginPage.tsx
    │   ├── DashboardPage.tsx
    │   ├── RecognitionEventsPage.tsx
    │   ├── RewardManagementPage.tsx
    │   ├── CardQueuePage.tsx
    │   ├── PayrollExportsPage.tsx
    │   ├── BudgetDashboardPage.tsx
    │   ├── ReportsPage.tsx
    │   ├── ConfigurationPage.tsx
    │   ├── ManagerCalendarPage.tsx
    │   └── RewardClaimPage.tsx
    ├── types/
    │   ├── employee.ts
    │   ├── recognition.ts
    │   ├── reward.ts
    │   ├── payroll.ts
    │   ├── budget.ts
    │   └── config.ts
    └── utils/
        ├── formatters.ts
        └── constants.ts
```

---

## 6. Backend Design ⚡

### Project Structure

```
backend/
├── Award.Api.sln
├── Award.Api/
│   ├── Award.Api.csproj
│   ├── Program.cs
│   ├── appsettings.json
│   ├── appsettings.Development.json
│   ├── Controllers/
│   │   ├── EmployeesController.cs
│   │   ├── RecognitionEventsController.cs
│   │   ├── RewardsController.cs
│   │   ├── PayrollController.cs
│   │   ├── CardsController.cs
│   │   ├── BudgetsController.cs
│   │   ├── ReportsController.cs
│   │   ├── ConfigController.cs
│   │   ├── IntegrationsController.cs
│   │   └── HealthController.cs
│   ├── Services/
│   │   ├── IEmployeeService.cs / EmployeeService.cs
│   │   ├── IRecognitionService.cs / RecognitionService.cs
│   │   ├── IRewardService.cs / RewardService.cs
│   │   ├── IPayrollExportService.cs / PayrollExportService.cs
│   │   ├── ICardService.cs / CardService.cs
│   │   ├── IBudgetService.cs / BudgetService.cs
│   │   ├── IReportService.cs / ReportService.cs
│   │   ├── IConfigService.cs / ConfigService.cs
│   │   ├── IAdpSyncService.cs / AdpSyncService.cs
│   │   ├── IEmailService.cs / EmailService.cs
│   │   ├── IPdfCardGenerator.cs / PdfCardGenerator.cs
│   │   └── ITokenService.cs / TokenService.cs
│   ├── Repositories/
│   │   ├── IEmployeeRepository.cs / EmployeeRepository.cs
│   │   ├── IRecognitionEventRepository.cs / RecognitionEventRepository.cs
│   │   ├── IRewardTransactionRepository.cs / RewardTransactionRepository.cs
│   │   ├── IPayrollExportRepository.cs / PayrollExportRepository.cs
│   │   ├── ICardQueueRepository.cs / CardQueueRepository.cs
│   │   ├── IBudgetRepository.cs / BudgetRepository.cs
│   │   └── IIntegrationLogRepository.cs / IntegrationLogRepository.cs
│   ├── Models/
│   │   ├── Employee.cs
│   │   ├── RecognitionEvent.cs
│   │   ├── RewardTransaction.cs
│   │   ├── PayrollExport.cs
│   │   ├── PayrollExportLine.cs
│   │   ├── BudgetAllocation.cs
│   │   ├── RewardSchedule.cs
│   │   ├── RecognitionRule.cs
│   │   ├── PhysicalCardQueue.cs
│   │   ├── IntegrationLog.cs
│   │   ├── EmailLog.cs
│   │   └── SystemSetting.cs
│   ├── DTOs/
│   │   ├── Employees/
│   │   ├── Recognition/
│   │   ├── Rewards/
│   │   ├── Payroll/
│   │   ├── Cards/
│   │   ├── Budgets/
│   │   ├── Reports/
│   │   └── Config/
│   ├── Validators/
│   │   ├── RewardSelectionValidator.cs
│   │   ├── BudgetUpdateValidator.cs
│   │   ├── RecognitionRuleValidator.cs
│   │   └── PayrollExportValidator.cs
│   ├── Middleware/
│   │   ├── CorrelationIdMiddleware.cs
│   │   ├── GlobalExceptionMiddleware.cs
│   │   └── TokenAuthMiddleware.cs
│   ├── Auth/
│   │   ├── SwaAuthHandler.cs
│   │   ├── RoleAuthorizationMiddleware.cs
│   │   └── TokenAuthHandler.cs
│   └── Data/
│       ├── AwardDbContext.cs
│       ├── Configurations/
│       │   ├── EmployeeConfiguration.cs
│       │   ├── RecognitionEventConfiguration.cs
│       │   ├── RewardTransactionConfiguration.cs
│       │   ├── PayrollExportConfiguration.cs
│       │   ├── BudgetAllocationConfiguration.cs
│       │   ├── RewardScheduleConfiguration.cs
│       │   ├── RecognitionRuleConfiguration.cs
│       │   ├── PhysicalCardQueueConfiguration.cs
│       │   ├── IntegrationLogConfiguration.cs
│       │   ├── EmailLogConfiguration.cs
│       │   └── SystemSettingConfiguration.cs
│       └── Migrations/
├── Award.Api.Tests/
│   ├── Award.Api.Tests.csproj
│   ├── Services/
│   ├── Controllers/
│   ├── Auth/
│   ├── Integration/
│   └── Helpers/
└── Award.Functions/
    ├── Award.Functions.csproj
    ├── Program.cs
    ├── RecognitionEngineFunction.cs
    ├── AdpSyncFunction.cs
    ├── PayrollExportFunction.cs
    ├── ManagerNotificationFunction.cs
    └── Services/
        ├── IRecognitionEngineService.cs / RecognitionEngineService.cs
        ├── IAdpSyncService.cs / AdpSyncService.cs
        └── IPayrollExportService.cs / PayrollExportService.cs
```

### Service Layer Design

| Service | Responsibility |
|---------|---------------|
| **EmployeeService** | Employee CRUD, search, filtering by cost center/email status |
| **AdpSyncService** | Pull employee data from ADP HRIS API, upsert Employees table, log sync |
| **RecognitionService** | Recognition event CRUD, manual trigger, upcoming events query |
| **RewardService** | Reward transaction management, token-based claim, reward schedule config |
| **TokenService** | Generate/validate time-limited redemption tokens (HMAC-signed, 30-day expiry) |
| **PayrollExportService** | Build export payloads, transmit to ADP/UKG, generate CSV/Excel files, log |
| **CardService** | Physical card queue management, PDF generation via QuestPDF |
| **PdfCardGenerator** | Generate branded PDF recognition cards with QR codes |
| **BudgetService** | Budget allocation CRUD, spending aggregation, utilization calculations |
| **ReportService** | Operational/financial/compliance report queries, CSV/Excel export |
| **EmailService** | Send emails via Microsoft Graph API, log delivery status |
| **ConfigService** | Recognition rules and system settings CRUD |

---

## 7. Security Controls ⚡

| Control | Implementation |
|---------|---------------|
| **Authentication** | SWA built-in auth (Entra ID) for HR/managers; HMAC-signed time-limited tokens for employee reward redemption |
| **Authorization** | Role-based access control: Employee, Manager, HR Admin, Payroll. Enforced at controller level. |
| **Input Validation** | FluentValidation on all API inputs. Parameterized queries via EF Core. |
| **HTTPS** | TLS 1.2+ enforced at SWA and App Service level |
| **Secrets** | Azure Key Vault with managed identity. No secrets in code or config files. |
| **Token Security** | Redemption tokens are HMAC-signed, single-use for selection, 30-day expiry. Tokens do not contain PII. |
| **Data Immutability** | Finalized reward transactions are append-only. No UPDATE on finalized records. Corrections create new records with reference to original. |
| **Audit Logging** | All integration events, email deliveries, reward selections, and admin actions logged with timestamps. |
| **CORS** | SWA manages CORS. Backend trusts SWA proxy only. |
| **Rate Limiting** | Token-based reward claims rate-limited to prevent brute force. |

---

## 8. Testing Strategy 🧪

| Level | Framework | Scope |
|-------|-----------|-------|
| **Backend Unit** | xUnit + NSubstitute + FluentAssertions | Services, validators, token generation/validation, recognition engine logic |
| **Backend Integration** | xUnit + WebApplicationFactory | All API endpoints with in-memory database |
| **Frontend Unit** | Vitest + React Testing Library | Components, pages, auth contexts, API hooks |
| **E2E** | Playwright | Full user journeys: HR admin flow, reward claim flow, manager calendar |

### Critical Test Scenarios

1. Recognition engine correctly identifies birthday/anniversary/milestone/first day events
2. Milestone year detection (every 5 years) is accurate
3. Token generation, validation, and expiry work correctly
4. Reward selection with budget deduction is atomic
5. Payroll export produces correct CSV/Excel with all required fields
6. Physical card PDF generation includes correct employee data and QR code
7. Manager sees only their direct reports' upcoming events
8. Role-based access prevents unauthorized actions

---

## 9. Infrastructure 🏗️

### Bicep Modules

| Module | Resources |
|--------|----------|
| `main.bicep` | Orchestrates all modules with parameter files per environment |
| `swa.bicep` | Azure Static Web App with managed backend link |
| `appservice.bicep` | App Service Plan + Web App for .NET API |
| `sql.bicep` | Azure SQL Server + Database with firewall rules |
| `functions.bicep` | Function App + Storage Account + App Service Plan (Consumption) |
| `keyvault.bicep` | Key Vault with access policies for App Service + Functions |
| `monitoring.bicep` | Application Insights + Log Analytics Workspace |

### Environment Configuration

| Parameter | Dev | Staging | Prod |
|-----------|-----|---------|------|
| SQL Tier | Basic | S0 | S1 |
| Function Plan | Consumption | Consumption | Consumption |
| App Service Plan | B1 | S1 | S1 |
| Key Vault SKU | Standard | Standard | Standard |

---

*End of PLAN.md*
