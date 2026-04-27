# 3Gtms to OMS Load Integration — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-13
> **Approved by:** {Pending User Approval}

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Integration |
| **Secondary Category** | Application (Operations Dashboard) |
| **Frontend** | React (Azure Static Web App) |
| **Backend** | Azure Functions (.NET 8) |
| **API Style** | REST (inbound webhook, outbound polling, dashboard API) |
| **Persistence Tier** | Enterprise |
| **Persistence Technology** | CosmosDB + IBM i DB2 (target) |
| **Data Characteristic** | Transactional |
| **Integration Platform** | Azure Functions + Service Bus |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | Entra ID (dashboard users) |
| **Authorization Mode** | API Key / OAuth bearer token (integration) + Entra ID MSAL (dashboard) |
| **AI/GenAI Application** | No |

---

## Category 1 — Integration

### Classification Rationale

This project is classified as **Integration** based on the following signals from [SPEC.md](SPEC.md):

- **Data movement between systems:** 3Gtms TMS → Azure → IBM i DB2 OMS
- **Hybrid ingestion pattern:** Webhook (push) + REST API polling (pull)
- **No user-facing UI:** System-to-system integration; users interact with 3Gtms and OMS, not this integration layer
- **Processing volume:** 5,000–6,000 load messages per day (~4 per minute average, ~20 per minute peak)
- **ETL-style transformation:** Parse XML, extract/transform fields, write to DB2 staging tables
- **Reliability requirements:** Idempotency, reconciliation, dead-letter queue, retry logic

Per platform-classification/SKILL.md, Integration projects are defined as "Data moves between systems — real-time events or scheduled batch ETL/ELT." This project fits the **event-driven micro-integration** pattern (webhook handler + queue processor) which routes to **Azure Functions**.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **Webhook Endpoint** | Azure Functions (.NET 8) | Approved for "event-driven, short-lived tasks triggered by events/timers/queues" per 	echnology-landscape/SKILL.md. Handles HTTP webhook from 3Gtms, validates payload, enqueues for processing. Serverless scaling handles peak loads. |
| **Message Queue** | Azure Service Bus (Standard tier) | Industry-standard queue for decoupling webhook receipt from processing. Enables retry logic, dead-letter queue for failed messages, and FIFO ordering if required. Supports 6,000 msgs/day comfortably. |
| **Processing Logic** | Azure Functions (.NET 8) | Triggered by Service Bus queue. Executes transformation, idempotency check, IBM i write, logging. Stateless design aligns with serverless compute model. |
| **Polling Service** | Azure Functions (.NET 8) with Timer Trigger | Scheduled execution (every 15 minutes). Calls 3Gtms REST API, reconciles against CosmosDB tracking log, processes missed messages. |
| **State Persistence** | Azure CosmosDB (NoSQL) | **Enterprise tier** justified by: (1) High throughput (6,000/day = ~2M records/year), (2) Flexible schema for tracking processed loads + error logs + polling state, (3) Low-latency idempotency lookups (query by Load ID), (4) Global distribution capability if multi-region needed. Document-oriented structure matches use case. |
| **Target Persistence** | IBM i DB2 (PRKFLIB) | Existing OMS staging tables. Integration writes via ODBC connection through On-Premises Data Gateway. Schema preserved from current Informatica implementation (F7). |
| **IBM i Connectivity** | On-Premises Data Gateway | Secure hybrid connection to on-premises IBM i AS400. Avoids exposing DB2 to public internet. Microsoft-supported enterprise pattern. |
| **Observability** | Azure Application Insights | Distributed tracing, correlation IDs, custom metrics (messages received, success rate, latency), log aggregation. Standard observability for Azure Functions. Dashboard per NF8. |
| **Secrets Management** | Azure Key Vault | Stores DB2 connection string, 3Gtms API key/OAuth token, Service Bus connection. Referenced via Azure Functions managed identity. Meets NF5 (no credentials in code). |
| **Infrastructure Provisioning** | Bicep | All Azure resources (Resource Group, Function App, Service Bus, CosmosDB, Key Vault, App Insights, Data Gateway) provisioned via IaC. Meets NF12. |

### Validation Against Recommended Architecture

The [SPEC.md](SPEC.md) Architecture & Technical Constraints section recommended:
- ✅ **Azure Functions** — Validated. Approved for webhook handlers and queue processors.
- ✅ **Service Bus** — Validated. Industry-standard queue, appropriate tier (Standard).
- ✅ **CosmosDB** — Validated. Enterprise-tier persistence justified by throughput and flexible schema needs.
- ✅ **On-Premises Data Gateway** — Validated. Microsoft-supported pattern for hybrid IBM i connectivity.
- ✅ **Application Insights** — Validated. Standard observability for Azure Functions.

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| User count | N/A (system integration) | Not a factor for integration state persistence |
| Data complexity | Structured (Load ID, timestamp, status, error log) | CosmosDB document model fits well |
| Shared data | Yes (webhook function + polling function both read/write) | Server-side persistence required |
| Data volume | ~6,000 records/day = ~2M/year | Enterprise scale |
| Compliance | Standard logging, 90-day retention, 7-year archive (NF10) | CosmosDB TTL + Azure Blob Archive pattern |
| Integration | Yes (writes to IBM i DB2) | On-Premises Data Gateway required |
| Throughput | 6,000 writes/day + idempotency lookups | CosmosDB RU scaling handles comfortably |

**Conclusion:** Enterprise tier persistence (CosmosDB) is appropriate for integration state management. IBM i DB2 is the target persistence (not a choice — it's the existing OMS).

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | 🔌 Integrator, 🏗️ Platform Engineer, 🧪 Tester |
| **Implement** | 🔌 Integrator, 🏗️ Platform Engineer, 🧪 Tester, 🛡️ Auditor, 📋 Documentor |

**Rationale:**
- **🔌 Integrator** — Owns Azure Functions code (webhook handler, queue processor, polling service), transformation logic, IBM i DB2 writes, CosmosDB idempotency tracking.
- **🏗️ Platform Engineer** — Owns Bicep templates for all Azure resources, On-Premises Data Gateway configuration, Key Vault setup, networking (if VPN/ExpressRoute needed).
- **🧪 Tester** — Writes integration tests (webhook scenarios, polling reconciliation, idempotency, error handling), load tests (100 concurrent messages per S2), validates staging table accuracy.
- **🛡️ Auditor** — Security audit: validates no secrets in code, Key Vault references working, 3Gtms auth endpoint secured, IBM i least-privilege access, Snyk scan.
- **📋 Documentor** — Deployment runbook, operational monitoring guide, troubleshooting playbook.

⚡ **Developer** is added to the roster for the Operations Dashboard (React SPA + Dashboard API functions).

---

## Platform Constraints

> Constraints that downstream agents (Plan and Implement phases) must respect.

### Infrastructure Constraints

- **All Azure resources must be provisioned via Bicep** — no manual Portal clicks (NF12).
- **Compute must be serverless** — Azure Functions Consumption Plan or Premium Plan (for VNet integration if required). No App Service or Container Apps.
- **Queue must be Azure Service Bus** — no Event Hub, no Redis Queue, no Azure Queue Storage.
- **State persistence must be CosmosDB** — no SQL Server, no Table Storage for integration tracking.
- **IBM i connectivity must use On-Premises Data Gateway** — no direct public IP exposure for DB2.

### Security Constraints

- **All secrets in Key Vault** — DB2 connection string, 3Gtms API credentials, Service Bus connection string (NF5).
- **Inbound webhook authentication required** — API key or OAuth bearer token validated against Key Vault secret (NF4).
- **Managed Identity for Azure Functions** — Functions access Key Vault, CosmosDB, and Service Bus via managed identity (no connection strings in app settings).
- **IBM i DB2 service account** — Least-privilege access: INSERT/UPDATE on PRKFLIB staging tables only (NF6).

### Observability Constraints

- **Application Insights required** — all processing steps logged with correlation IDs, distributed tracing enabled (NF7).
- **Custom metrics dashboard** — messages received (last 24h), success rate, average latency, error log, polling status (NF8).
- **Alerting** — email or Teams notification when error rate exceeds 5% in 1-hour window (NF15).

### Data Constraints

- **Idempotency required** — duplicate Load IDs must not create duplicate staging records (F8). CosmosDB tracks processed Load ID + timestamp.
- **IBM i staging table schema preserved** — no changes to PRKFLIB table structure from Informatica implementation (F7).
- **Polling reconciliation** — every 15 minutes, poll 3Gtms API, compare against CosmosDB log, process missed webhooks (F9, F10).

### Cost Constraints

- **Target monthly run cost: < ** — Consumption Plan for Functions, Service Bus Standard tier, CosmosDB optimized for throughput (NF13).

---

## Design Approach

### DDD: No

**Rationale:** This is a stateless, event-driven integration with simple transformation logic. No rich domain model, no bounded contexts, no aggregates, no domain events in the DDD sense. Classification signals:

| Signal | Value | DDD Implication |
|--------|-------|-----------------|
| Business logic complexity | Simple — parse XML, map fields, check duplicates, write to DB | No rich domain model needed |
| Bounded contexts | Single integration context | No multiple domains |
| Persistence tier | Enterprise (CosmosDB + IBM i DB2) | Would normally signal DDD, but... |
| Expected lifespan | Long-lived (replacing Informatica) | Would normally signal DDD, but... |
| **Overall** | **Simple ETL-style transformation** | **DDD: No** |

Per design-principles/SKILL.md, DDD is prescribed when business logic is rich and when there are multiple bounded contexts. This project is a straightforward data pipeline. Agents must NOT introduce:
- Aggregates or entities with behavior
- Domain events
- Bounded context separation
- Repository abstraction beyond basic data access

Use **procedural/functional transformation logic** — read message, validate, transform, write. Clean, testable, maintainable, but not DDD.

### Enterprise Service Architecture: No

Since **DDD: No**, the Enterprise Service Architecture pattern from service-architecture/SKILL.md does NOT apply. This integration is not decomposed into Business Services, Data Services, and Utility Services. It is a single-purpose integration function.

---

## Identity & Authorization

### Identity Provider

**N/A** — This is a system-to-system integration. No human users authenticate. 3Gtms authenticates to the Azure webhook endpoint via:
- **Inbound:** API key (validated against Key Vault secret) or OAuth bearer token
- **Outbound:** Azure Functions authenticate to 3Gtms REST API via OAuth 2.0 client credentials flow

### Authorization Mode

**API Key / OAuth Token Validation** — webhook endpoint validates incoming requests. No user roles or claims-based authorization.

---

## AI/GenAI Application

**No** — This project does not involve generative AI, language models, embeddings, or AI-powered features. Standard integration logic only.

---

## Technology Stack Summary

| Layer | Technology | Version / SKU |
|-------|-----------|---------------|
| **Compute** | Azure Functions | .NET 8 Isolated, Consumption Plan or Premium (if VNet needed) |
| **Queue** | Azure Service Bus | Standard tier |
| **State Persistence** | Azure CosmosDB | NoSQL (Core SQL API), autoscale RU |
| **Target Persistence** | IBM i DB2 | AS400 (existing PRKFLIB) |
| **Connectivity** | On-Premises Data Gateway | Latest version |
| **Observability** | Application Insights | Standard tier |
| **Secrets** | Azure Key Vault | Standard tier |
| **IaC** | Bicep | Latest |
| **Language** | C# | .NET 8+ |
| **ODBC Driver** | IBM i Access ODBC Driver | Licensed for Azure |

---

## Open Questions from SPEC.md

Several open questions from [SPEC.md](SPEC.md) affect platform decisions:

| # | Question | Impact on Platform | Resolution Needed By |
|---|----------|-------------------|----------------------|
| Q4 | Are IBM i DB2 ODBC drivers already installed and licensed for Azure compute? | If no, procurement delay. May need different driver or JDBC alternative. | Phase 4 (Plan) |
| Q5 | What is the IBM i DB2 connection string format, service account credentials, network access (VPN, ExpressRoute, public IP)? | Determines Data Gateway configuration and networking Bicep resources. | Phase 4 (Plan) |
| Q7 | Should the system support parallel processing of multiple loads, or must loads be processed sequentially to preserve order? | If sequential, Service Bus sessions required. If parallel, standard queue. | Phase 4 (Plan) |

🏗️ Platform Engineer and 🔌 Integrator must resolve these during Plan phase before Bicep templates and Function code can be finalized.

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-13 | 🏛️ Architect | Initial classification — Integration category, Azure Functions + Service Bus + CosmosDB validated against company standards |
