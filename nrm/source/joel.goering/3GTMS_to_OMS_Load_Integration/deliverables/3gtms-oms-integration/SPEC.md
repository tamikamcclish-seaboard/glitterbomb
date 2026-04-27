# 3Gtms to OMS Load Integration

> **Status:** Draft
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-13
> **Approved by:** {Pending User Approval}

---

## Overview

This project replaces the current Mercury Gate TMS load integration with a new 3Gtms-based integration system. The new system will receive load messages from 3Gtms via webhook and REST API, transform them to OMS format, and write load data to IBM i DB2 staging tables (AS400/OMS) for downstream processing by plant operations. The integration must handle domestic shipments for Seaboard Foods, processing approximately 5,000-6,000 load messages per day with high reliability and minimal latency.

---

## Domain & Capability

> Classification per enterprise capability map.

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Supply Chain Management |
| **Level 2 Capability** | Transportation & Logistics |
| **Rationale** | This integration manages outbound freight loads, carrier assignments, shipment tracking, and delivery coordination — core transportation management functions within supply chain execution. |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| Load Specialist | Mercury Gate/3Gtms user who creates and manages loads | Combine orders into optimized loads, assign carriers, generate load messages that trigger downstream processes |
| Plant Scheduler | Production scheduling staff at meat processing plants | Receive timely load information to schedule product readiness and coordinate dock appointments |
| Transportation Analyst | Analyzes freight spend and carrier performance | Access historical load data for reporting, cost analysis, and optimization |
| Integration Support | IT team responsible for data integrations | Monitor integration health, troubleshoot failures, ensure data quality |

---

## User Journeys

### Journey 1 — Load Creation and Processing (SBF Products Only)

**Persona:** Load Specialist
**Trigger:** Orders are combined into a load in 3Gtms, load is dispatched/tendered

1. Load Specialist finalizes load in 3Gtms (assigns carrier, confirms stops, sets status to trigger export)
2. 3Gtms generates load XML message and sends via webhook to Azure integration endpoint
3. Azure Logic App or Function receives webhook, validates payload, writes to queue
4. Integration processor retrieves load from queue, parses XML, determines routing rules
5. Load contains SBF products only → processor filters/transforms data for OMS schema
6. Processor writes load header, events, line items, services to IBM i DB2 staging tables (PRKFLIB)
7. AS400/OMS batch job picks up staged records, validates, and promotes to operational tables
8. Plant receives notification and load details appear in production scheduling system

**Success:** Load data available in OMS within 10 minutes of 3Gtms dispatch; all orders, stops, weights, and carrier details accurately reflect source system

### Journey 2 — Real-Time Status Updates (Webhook Push)

**Persona:** Integration System
**Trigger:** 3Gtms load status changes (picked, in-transit, delivered, exception)

1. 3Gtms detects status change event (e.g., driver checks in, delivery confirmed)
2. 3Gtms sends webhook notification with load ID and updated status
3. Azure webhook endpoint receives notification, queues for processing
4. Processor retrieves queued update, validates load exists in target systems
5. Processor updates OMS load status tables with new event timestamp and status code
6. For critical events (delivered, significantly late), processor triggers downstream notification (optional future enhancement)

**Success:** Status updates reflected in OMS within 5 minutes of event occurrence in 3Gtms; event sequence preserved (no out-of-order updates)

### Journey 3 — Polling for Missed Messages

**Persona:** Integration System (scheduled background process)
**Trigger:** Scheduled interval (e.g., every 15 minutes)

1. Polling service starts on schedule
2. Service calls 3Gtms REST API with query parameters: "loads updated since {last poll timestamp}"
3. 3Gtms API returns collection of load records matching criteria
4. Service compares API results against local database of processed loads
5. Service identifies any loads missing from local database (webhook delivery failed or network issue)
6. Service processes each missed load using same transformation logic as webhook path
7. Service updates "last poll timestamp" and logs reconciliation results

**Success:** No load messages permanently lost due to webhook failures; reconciliation process completes within 5 minutes; duplicate processing prevented via idempotency checks

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| F1 | The system MUST receive load messages from 3Gtms via HTTP webhook endpoint (POST) | Must |
| F2 | The system MUST authenticate incoming webhook requests using API key, OAuth token, or mutual TLS | Must |
| F3 | The system MUST parse 3Gtms load XML payload conforming to 3Gtms Integration Guide v25.2 schema | Must |
| F4 | The system MUST extract key load attributes: Load ID, Order IDs, Carrier SCAC, PRO number, stops (sequence, location, dates), line items (product, quantity, weight), services, reference numbers | Must |
| F5 | The system MUST write all load data to OMS staging tables (routing to M3 for Daily's products is out of scope) | Must |
| F6 | The system MUST write load data to IBM i DB2 staging tables in PRKFLIB library (tables: MG_Load_General, MG_Load_Event, MG_Load_Event_Shipment, MG_Load_Service, MG_Load_Invoice_Charge) | Must |
| F7 | The system MUST preserve existing staging table schema and data types (currently used by Informatica) to avoid breaking AS400 downstream jobs | Must |
| F8 | The system MUST implement idempotency: duplicate load messages (same Load ID + timestamp) must not create duplicate staging records | Must |
| F9 | The system MUST poll 3Gtms REST API on a scheduled interval (e.g., every 15 minutes) to retrieve loads updated since last poll | Must |
| F10 | The system MUST reconcile polled loads against local processing log to identify and process any missed webhook deliveries | Must |
| F11 | The system MUST log all received messages, processing outcomes (success/failure), and error details to Azure Application Insights or equivalent | Must |
| F12 | The system MUST handle peak load of 6,000 messages per day (~4 per minute average, ~20 per minute peak) | Must |
| F13 | The system SHOULD expose a health check endpoint for monitoring (returns HTTP 200 if all dependencies accessible) | Should |
| F14 | The system SHOULD retry failed IBM i DB2 writes up to 3 times with exponential backoff before dead-lettering | Should |
| F15 | The system SHOULD send alert notifications (email or Teams) when error rate exceeds threshold (e.g., >5% failures in 1-hour window) | Should |
| F16 | The system COULD expose a manual replay endpoint to reprocess specific load IDs on demand (for error recovery) | Could |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | Performance | Webhook processing latency: 95th percentile < 5 seconds from receipt to OMS staging write |
| NF2 | Performance | Polling cycle: complete reconciliation for 15-minute window within 2 minutes |
| NF3 | Availability | Integration endpoint: 99.5% uptime (excludes planned maintenance windows) |
| NF4 | Security | All API endpoints require authentication (API key or OAuth bearer token); no anonymous access |
| NF5 | Security | Credentials (DB connection strings, API keys) stored in Azure Key Vault; never in source code or config files |
| NF6 | Security | IBM i DB2 connection uses service account with least-privilege access (INSERT/UPDATE on staging tables only) |
| NF7 | Observability | All processing steps logged with correlation IDs; distributed tracing captured in Application Insights |
| NF8 | Observability | Dashboard displays: messages received (last 24h), success rate, average latency, error log, polling status |
| NF9 | Data Integrity | Referential integrity: Stop sequence numbers must be sequential; Order IDs must match line items |
| NF10 | Data Retention | Processing logs retained for 90 days; archived load XML retained for 7 years (compressed) |
| NF11 | Hosting | Deployed to Azure using serverless or container-based compute (Logic Apps, Functions, Container Apps, or App Service) |
| NF12 | Hosting | Infrastructure-as-code: All Azure resources provisioned via Bicep templates |
| NF13 | Cost | Target monthly run cost: < $200 (excluding IBM i connection licensing) |
| NF14 | Scalability | Architecture must support scaling to 10,000 loads/day with configuration changes only (no code rewrite) |

---

## Seed Data

> For local development and testing, the system must be testable with realistic sample data.

| # | Entity / Table | Volume | Description |
|---|---------------|--------|-------------|
| SD1 | 3Gtms Load XML Files | 50 | Representative samples from Supplmental_Files/Load_Message_Examples/ covering: various carriers, multi-stop routes, edge cases (missing fields, special characters) |
| SD2 | IBM i DB2 Test Tables | Schema only | Local SQL Server or Postgres mimicking PRKFLIB staging table schema for development (no live IBM i connection in dev) |
| SD3 | API Mock Responses | 20 | Sample 3Gtms REST API responses for polling endpoint (JSON or XML), including pagination scenarios |

**Seed data principles:**
- Load XML samples must be actual production files (PII-scrubbed) to ensure schema accuracy
- Test cases must include various load scenarios (single-stop, multi-stop, different carriers)
- Edge cases: loads with 20+ stops, weights >50K lbs, international addresses, null/empty reference numbers
- Mock API responses must match 3Gtms Integration Guide v25.2 documented schema

---

## Out of Scope

The following are explicitly NOT included in this project:

- **Replacement of AS400/OMS downstream batch jobs** — existing OMS jobs continue to read from staging tables; no changes to OMS logic
- **Daily's products and M3 integration** — scope limited to SBF products to OMS only; Daily's routing to M3 is a future enhancement
- **3Gtms configuration or user training** — assumes 3Gtms webhook and API endpoints are already configured by 3Gtms team
- **Historical data migration** — integration processes only new loads created after go-live; no backfill of old Mercury Gate data
- **Real-time alerting to plant users** — system logs events but does not send user-facing notifications (future enhancement)
- **Invoice processing** — current scope limited to load messages; freight bill/invoice integration remains separate
- **Mobile app or dashboard UI** — monitoring via standard Azure/Application Insights dashboards; no custom UI
- **Integration with other TMS modules** — scope limited to load messages; order tenders, quotes, and dock appointments excluded

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| S1 | All load message scenarios tested and validated (single-stop, multi-stop, various carriers, edge cases) | Manual test plan executed with 100% pass rate |
| S2 | Webhook endpoint processes 100 concurrent load messages without errors | Load test executed successfully |
| S3 | Polling reconciliation detects and replays missed messages within 15-minute SLA | Integration test passes with simulated webhook failure |
| S4 | IBM i DB2 staging tables populated with accurate, complete data matching source XML | Data validation queries confirm 100% field accuracy across 50 sample loads |
| S5 | No duplicate load records in staging tables after idempotency testing | Replay same load ID 5 times → only 1 staging record created |
| S6 | Integration deployed to Azure dev environment with IaC (Bicep) | Pipeline green, resources provisioned, endpoints accessible |
| S7 | Observability dashboard shows metrics for last 7 days of processing | Application Insights dashboard displays message count, latency, error rate |
| S8 | Security audit confirms no credentials in source code, all Key Vault references working | Snyk scan passes, manual code review passes |

---

## Architecture & Technical Constraints

| Aspect | Decision / Constraint |
|--------|----------------------|
| **Integration Pattern** | Hybrid: Webhook (push) as primary delivery mechanism + REST API polling (pull) for reconciliation |
| **Compute** | Azure serverless preferred (Logic Apps or Azure Functions); Container Apps acceptable if stateful processing required |
| **Message Queue** | Azure Service Bus queue for webhook ingestion (decouples receipt from processing, enables retry and DLQ) |
| **Database** | IBM i DB2 on AS400 (existing); connection via ODBC driver for .NET or JDBC for Java |
| **IBM i DB2 Tables** | PRKFLIB library: MG_Load_General, MG_Load_Event, MG_Load_Event_Shipment, MG_Load_Service, MG_Load_Invoice_Charge (schema preserved from Informatica implementation) |
| **IaC** | Bicep templates for all Azure resources (Resource Group, App Service/Function/Logic App, Service Bus, Key Vault, Application Insights) |
| **Language** | .NET (C#) or Node.js for Azure Functions; Expression Language for Logic Apps |
| **Observability** | Azure Application Insights for logging, tracing, and metrics; Azure Monitor for alerting |
| **Authentication** | Inbound: API key or bearer token validated against Key Vault secret; Outbound (to 3Gtms): OAuth 2.0 client credentials flow |
| **Cost Target** | < $200/month (consumptionbased pricing for Functions/Logic Apps, Service Bus Basic tier) |

---

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|
| Q1 | What is the exact 3Gtms webhook endpoint URL and authentication mechanism (API key, OAuth, mTLS)? | User / 3Gtms Team | Pending |
| Q2 | What is the 3Gtms REST API endpoint for polling loads, and what query parameters are supported (lastModifiedDate, status filters)? | User / 3Gtms Team | Pending |
| Q3 | Does 3Gtms webhook include retry logic, or must Azure integration handle all retries? | 3Gtms Team | Pending |
| Q4 | Are IBM i DB2 ODBC drivers already installed and licensed for Azure compute, or must they be procured? | Platform Engineer | Pending |
| Q5 | What is the IBM i DB2 connection string format, service account credentials, and network access (VPN, ExpressRoute, public IP)? | Platform Engineer / DBA | Pending |
| Q6 | Should polling interval be configurable (e.g., 10 min, 15 min, 30 min) or fixed at 15 minutes? | User | Pending |
| Q7 | Should the system support parallel processing of multiple loads, or must loads be processed sequentially to preserve order? | Architect | Pending |
| Q9 | Is there a test/QA environment for 3Gtms with webhook capability, or will testing use production with test loads? | 3Gtms Team | Pending |
| Q10 | What is the expected go-live date, and is there a parallel run period planned (Informatica + new Azure integration running simultaneously)? | User / Project Manager | Pending |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-13 | 🔍 Business Analyst | Initial draft synthesizing gathered context: Integration Guide analysis, Informatica baseline, Azure architecture recommendation, volume/cost requirements |
