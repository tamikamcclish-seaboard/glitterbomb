# 3Gtms to OMS Load Integration - Implementation Tasks

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Author:** 📌 Project Manager
> **Date:** 2026-04-13
> **Approved by:** {Pending User Approval}

---

## Progress

**Total Tasks:** 52
**Complete:** 0
**In Progress:** 0
**Blocked:** 0
**Remaining:** 52

---

## Milestone 1 — Infrastructure Setup (Week 1-2)

**Goal:** Provision all Azure resources, configure connectivity, validate foundational infrastructure

### Infrastructure Foundation

**001 — Create Bicep module structure**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** None
- **Effort:** S (1 day)
- **Done Criteria:**
  - Folder structure created: source/3gtms-oms-integration/infra/modules/
  - Files: main.bicep, parameter files (dev.parameters.json, prod.parameters.json)
  - Modules: unctionApp.bicep, serviceBus.bicep, cosmosDb.bicep, keyVault.bicep, ppInsights.bicep, storage.bicep

**002 — Write Service Bus Bicep module (Topic + 2 Subscriptions)**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 001
- **Effort:** M (2 days)
- **Done Criteria:**
  - Module creates: Service Bus namespace (Standard tier)
  - Topic: load-messages with duplicate detection (1-hour window)
  - Subscription 1: operational (Max Delivery Count: 10, Lock Duration: 5 min, DLQ enabled)
  - Subscription 2: nalytics (Max Delivery Count: 10, Lock Duration: 5 min, DLQ enabled)
  - Parameters: environment, namespace name, topic name
  - Outputs: namespace connection string, topic name

**003 — Write CosmosDB Bicep module (4 containers)**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 001
- **Effort:** M (2 days)
- **Done Criteria:**
  - Module creates: CosmosDB account (autoscale RU)
  - Database: 	ms-integration
  - Container 1: ProcessedLoads (partition key: /loadId, autoscale 400-4000 RU, composite index on loadId + timestamp)
  - Container 2: AnalyticsLog (partition key: /loadId, autoscale 400-4000 RU, composite index on loadId + timestamp)
  - Container 3: ErrorLog (partition key: /component, autoscale 400-2000 RU, TTL: 90 days)
  - Container 4: PollingState (partition key: /id, autoscale 400-1000 RU)
  - Outputs: CosmosDB endpoint, database name

**004 — Write Key Vault Bicep module**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 001
- **Effort:** S (1 day)
- **Done Criteria:**
  - Module creates: Key Vault (Standard tier)
  - Access policies: Grant "Get Secret" permissions via parameter (managed identity object IDs)
  - Outputs: Key Vault URI, Key Vault name

**005 — Write Function App Bicep module (reusable)**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 001
- **Effort:** M (2 days)
- **Done Criteria:**
  - Module creates: Function App (Consumption Plan, .NET 8 Isolated runtime)
  - Parameters: function name, storage account name, App Insights connection string, environment
  - System-assigned managed identity enabled
  - App Settings: ServiceBusConnection, CosmosDbEndpoint, KeyVaultUri, FabricApiEndpoint (parameterized)
  - Outputs: Function App name, managed identity principal ID

**006 — Write main.bicep orchestration template**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 002, 003, 004, 005
- **Effort:** M (2 days)
- **Done Criteria:**
  - Orchestrates: Storage Account, App Insights, Key Vault, Service Bus, CosmosDB
  - Instantiates Function App module 4 times: WebhookReceiver, OperationalProcessor, AnalyticsProcessor, PollingService
  - RBAC: Grants Function Apps "Key Vault Secrets User" role on Key Vault
  - RBAC: Grants Function Apps "Azure Service Bus Data Owner" role on Service Bus namespace
  - RBAC: Grants Function Apps "Cosmos DB Built-in Data Contributor" role on CosmosDB account
  - Parameter file references for dev and prod environments
  - Deploys at subscription scope, creates resource group

**007 — Deploy Bicep to Dev environment**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 006
- **Effort:** S (1 day)
- **Done Criteria:**
  - Run: z deployment sub create --location centralus --template-file main.bicep --parameters dev.parameters.json
  - All 14 resources created in dev resource group: g-3gtms-oms-dev
  - Validate: Function Apps exist, Service Bus namespace accessible, CosmosDB containers created, Key Vault created
  - Smoke test: Send HTTP GET to WebhookReceiver (expect HTTP 401 or 404 - app not deployed yet, just endpoint exists)

### External System Connectivity

**008 — Provision and configure On-Premises Data Gateway**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** None (can run parallel with Bicep tasks)
- **Effort:** M (3 days - includes coordination with DBA/network team)
- **Done Criteria:**
  - Windows Server VM provisioned (Azure or on-prem network)
  - On-Premises Data Gateway software installed and registered to Azure subscription
  - Test network connectivity to IBM i AS400: Test-NetConnection -ComputerName {ibmi-hostname} -Port 446
  - IBM i Access ODBC Driver installed on gateway VM
  - Test ODBC connection from gateway VM to IBM i DB2 (query SELECT * FROM PRKFLIB.MG_Load_General FETCH FIRST 1 ROWS ONLY)
  - Document gateway configuration in runbook

**009 — Create and configure Fabric Lakehouse**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** None (can run parallel)
- **Effort:** M (2 days - includes coordination with data engineering team)
- **Done Criteria:**
  - Fabric workspace identified or created: Seaboard-Transportation-Analytics (or equivalent)
  - Lakehouse created: Transportation_Lakehouse
  - Folder structure created: Files/Bronze/Transportation/Loads/
  - Delta table created: 	bl_loads_bronze with schema from PLAN.md Appendix B
  - Service Principal created in Entra ID: 3Gtms-Integration-ServicePrincipal
  - Service Principal granted "Contributor" role on Fabric workspace
  - Test write: Manual upload of sample Parquet file to Bronze folder via Fabric UI

**010 — Seed Key Vault with dev secrets**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 007, 008, 009
- **Effort:** S (1 day)
- **Done Criteria:**
  - Secret created: ibmi-db2-connection-string (dev: mock connection string for local SQL Server OR test IBM i connection)
  - Secret created: 3gtms-api-key (dev: test API key for webhook auth)
  - Secret created: 3gtms-oauth-client-id (dev: test OAuth client ID)
  - Secret created: 3gtms-oauth-client-secret (dev: test OAuth secret)
  - Secret created: abric-service-principal-id (Service Principal client ID from task 009)
  - Secret created: abric-service-principal-secret (Service Principal secret from task 009)
  - Secret created: servicebus-connection-string (if not using managed identity for local dev)
  - Validate: Function App managed identities can read secrets (run test using Function's identity)

**Milestone 1 Deliverable:** All Azure resources provisioned in dev; Data Gateway operational; Fabric Lakehouse configured; smoke test confirms infrastructure accessible.

---

## Milestone 2 — Core Functions Implementation (Week 3-4)

**Goal:** Implement 4 Azure Functions with transformation logic, idempotency, and unit tests

### Shared Libraries

**011 — Create shared library project (Domain Models)**
- **Agent:** 🔌 Integrator
- **Dependencies:** 007
- **Effort:** M (2 days)
- **Done Criteria:**
  - .NET Class Library project created: TmsIntegration.Domain
  - Classes: LoadMessage, LoadMetadata, Stop, LineItem, Service, Charge
  - Classes: StagingData (OMS staging table DTOs for 5 tables)
  - Classes: BronzeLoadRecord (Fabric Bronze table schema)
  - Classes: ProcessedLoadDocument, AnalyticsLogDocument, ErrorLogDocument, PollingStateDocument (CosmosDB document models)
  - NuGet package references: System.Text.Json, System.Xml.Linq
  - Published as NuGet package for consumption by 4 Function projects

**012 — Create shared library project (XML Parser)**
- **Agent:** 🔌 Integrator
- **Dependencies:** 011
- **Effort:** M (3 days)
- **Done Criteria:**
  - .NET Class Library project created: TmsIntegration.Parsers
  - Interface: IXmlParser with methods ParseAsync(string xmlContent) returns LoadMessage, ParseMetadataAsync(string xmlContent) returns LoadMetadata
  - Implementation: LinqToXmlParser (XPath-based parsing per PLAN Section 1.5)
  - XPath mappings for all fields (reference PLAN Appendix A and mercurygate-xpaths.txt)
  - Unit tests: 20 test cases (valid XML, missing optional fields, malformed XML, edge cases)
  - Test data: Use sample XMLs from Supplmental_Files/Load_Message_Examples/
  - All unit tests pass

**013 — Create shared library project (Idempotency Checker)**
- **Agent:** 🔌 Integrator
- **Dependencies:** 011
- **Effort:** S (1 day)
- **Done Criteria:**
  - Interface: IIdempotencyChecker with methods OperationalLoadExistsAsync(string loadId, DateTime timestamp), AnalyticsLoadExistsAsync(string loadId, DateTime timestamp)
  - Implementation: CosmosDbIdempotencyChecker (queries CosmosDB ProcessedLoads and AnalyticsLog containers)
  - Unit tests: Mock CosmosDB client, verify duplicate detection logic (10 test cases)
  - All unit tests pass

**014 — Create shared library project (DB2 Writer)**
- **Agent:** 🔌 Integrator
- **Dependencies:** 011
- **Effort:** M (3 days)
- **Done Criteria:**
  - Interface: IDb2Writer with method WriteLoadDataAsync(StagingData data)
  - Implementation: OdbcDb2Writer (ODBC connection, parameterized inserts to 5 staging tables)
  - Connection string retrieved from Key Vault
  - Transaction support (commit all 5 inserts or rollback)
  - Unit tests: Mock IDbConnection, verify SQL command structure (15 test cases)
  - All unit tests pass

**015 — Create shared library project (Fabric Writer)**
- **Agent:** 🔌 Integrator
- **Dependencies:** 011
- **Effort:** M (3 days)
- **Done Criteria:**
  - Interface: IFabricWriter with method WriteToBronzeAsync(string tableName, BronzeLoadRecord record)
  - Implementation: FabricRestApiWriter (Fabric REST API, OAuth authentication, Parquet format conversion)
  - API endpoint: https://api.fabric.microsoft.com/v1/workspaces/{workspaceId}/lakehouses/{lakehouseId}/tables/{tableName}/rows
  - Retry policy: 3 retries with exponential backoff (500ms, 1s, 2s)
  - Unit tests: Mock HttpClient, verify API request structure, retry logic (12 test cases)
  - All unit tests pass

### Function Apps

**016 — Implement WebhookReceiver Function**
- **Agent:** 🔌 Integrator
- **Dependencies:** 011, 012
- **Effort:** M (2 days)
- **Done Criteria:**
  - Azure Functions project created: WebhookReceiver
  - HTTP trigger function: [HttpTrigger(AuthorizationLevel.Function, "post")]
  - Authentication: Validate X-API-Key header OR OAuth bearer token against Key Vault secret
  - Parse XML payload: Extract Load ID, timestamp for logging
  - Publish to Service Bus Topic: Message body = XML string, CorrelationId = GUID, MessageId = GUID
  - Return HTTP 202 Accepted (or 401 Unauthorized, or 400 Bad Request per error cases)
  - Unit tests: 15 test cases (valid auth, invalid auth, valid XML, malformed XML, Service Bus publish failure)
  - All unit tests pass

**017 — Implement OperationalProcessor Function**
- **Agent:** 🔌 Integrator
- **Dependencies:** 011, 012, 013, 014
- **Effort:** L (4 days)
- **Done Criteria:**
  - Azure Functions project created: OperationalProcessor
  - Service Bus trigger: [ServiceBusTrigger("load-messages", "operational", Connection = "ServiceBusConnection")]
  - Parse XML using IXmlParser
  - Idempotency check using IIdempotencyChecker.OperationalLoadExistsAsync
  - If duplicate: Log warning, complete message, return
  - Transform to StagingData using mapping logic (PLAN Section 1.6)
  - Write to DB2 using IDb2Writer.WriteLoadDataAsync
  - Log success to CosmosDB ProcessedLoads
  - Error handling: Retry 3x on DB2 connection failure, dead-letter if max retries exceeded
  - Unit tests: 25 test cases (duplicate detection, transformation accuracy, DB2 write success/failure, error logging)
  - All unit tests pass

**018 — Implement AnalyticsProcessor Function**
- **Agent:** 🔌 Integrator
- **Dependencies:** 011, 012, 013, 015
- **Effort:** M (3 days)
- **Done Criteria:**
  - Azure Functions project created: AnalyticsProcessor
  - Service Bus trigger: [ServiceBusTrigger("load-messages", "analytics", Connection = "ServiceBusConnection")]
  - Parse XML metadata using IXmlParser.ParseMetadataAsync
  - Idempotency check using IIdempotencyChecker.AnalyticsLoadExistsAsync
  - If duplicate: Log warning, complete message, return
  - Create BronzeLoadRecord with LoadId, Timestamp, RawXml, ProcessedAt, CorrelationId, IngestionDate
  - Write to Fabric using IFabricWriter.WriteToBronzeAsync
  - Log success to CosmosDB AnalyticsLog (include Fabric path)
  - Error handling: Retry 3x on Fabric API failure (429 rate limit, network timeout), dead-letter if max retries
  - Unit tests: 20 test cases (duplicate detection, Fabric write success, Fabric 429 retry, error logging)
  - All unit tests pass

**019 — Implement PollingService Function**
- **Agent:** 🔌 Integrator
- **Dependencies:** 011, 012
- **Effort:** M (3 days)
- **Done Criteria:**
  - Azure Functions project created: PollingService
  - Timer trigger: [TimerTrigger("0 */15 * * * *")] (every 15 minutes)
  - Read PollingStateDocument from CosmosDB PollingState container
  - Call 3Gtms REST API: GET /loads?updatedSince={lastPollTimestamp} (mock API client for dev)
  - Authenticate via OAuth 2.0 client credentials flow (Key Vault secrets)
  - Parse API response (assume JSON array of load objects)
  - Compare each Load ID against CosmosDB ProcessedLoads
  - Publish missed loads to Service Bus Topic load-messages
  - Update CosmosDB PollingState with new timestamp
  - Unit tests: 18 test cases (API call success, missed load detection, Service Bus publish, PollingState update, API timeout)
  - All unit tests pass

**020 — Integration test: Local Testcontainers environment**
- **Agent:** 🧪 Tester
- **Dependencies:** 016, 017, 018, 019
- **Effort:** L (4 days)
- **Done Criteria:**
  - Testcontainers setup: Azurite (Service Bus emulator), Cosmos DB Emulator
  - Test scenario 1 (INT-01): Send HTTP POST to WebhookReceiver -> verify message in Service Bus Topic
  - Test scenario 2 (INT-05): Fan-out test -> message delivered to BOTH operational and analytics subscriptions, both processors complete
  - Test scenario 3 (INT-06): OperationalProcessor idempotency -> duplicate skipped
  - Test scenario 4 (INT-07): AnalyticsProcessor idempotency -> duplicate skipped
  - Test scenario 5 (INT-09): PollingService finds 2 missed loads -> publishes both to topic
  - All 5 integration test scenarios pass

**Milestone 2 Deliverable:** 4 Functions implemented with shared libraries; unit tests 100% pass (80+ tests); integration tests pass locally.

---

## Milestone 3 — Integration Testing (Week 5)

**Goal:** Deploy to dev environment, connect to real IBM i DB2 and Fabric, validate end-to-end flows

### Deployment

**021 — Deploy 4 Functions to Dev environment**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 020
- **Effort:** M (2 days)
- **Done Criteria:**
  - Build Function projects (dotnet publish)
  - Create ZIP deployment packages for each Function
  - Deploy to Function Apps via Azure CLI: z functionapp deployment source config-zip
  - Configure App Settings: Service Bus connection (managed identity), CosmosDB endpoint, Key Vault URI, Fabric API endpoint
  - Restart all 4 Function Apps
  - Smoke test: Send test webhook POST -> verify HTTP 202 -> check Service Bus Topic message count > 0

**022 — Connect OperationalProcessor to IBM i DB2**
- **Agent:** 🔌 Integrator
- **Dependencies:** 021, 008
- **Effort:** M (2 days - includes resolving Open Question Q5 from SPEC)
- **Done Criteria:**
  - Update ibmi-db2-connection-string in Key Vault with real IBM i connection string (coordinate with DBA)
  - Test OperationalProcessor: Send load via webhook -> verify 5 rows written to PRKFLIB staging tables
  - Query DB2: SELECT * FROM PRKFLIB.MG_Load_General WHERE LOAD_ID = '{test-load-id}'
  - Validate data accuracy: Compare DB2 data to source XML (field-by-field for 10 sample loads)
  - Test error handling: Disconnect Data Gateway -> verify retry + dead-letter queue behavior

**023 — Connect AnalyticsProcessor to Fabric Lakehouse**
- **Agent:** 🔌 Integrator
- **Dependencies:** 021, 009
- **Effort:** M (2 days - includes resolving Open Question Q11, Q12 from PLAN)
- **Done Criteria:**
  - Update Fabric API endpoint and Service Principal credentials in Function App settings
  - Test AnalyticsProcessor: Send load via webhook -> verify Parquet file written to Fabric Bronze
  - Query Fabric: SELECT * FROM tbl_loads_bronze WHERE LoadId = '{test-load-id}'
  - Validate data accuracy: Verify RawXml column matches source XML
  - Test error handling: Revoke Service Principal permissions -> verify retry + dead-letter queue behavior

**024 — E2E test: Webhook to dual processing (operational + analytics)**
- **Agent:** 🧪 Tester
- **Dependencies:** 022, 023
- **Effort:** M (2 days)
- **Done Criteria:**
  - Test scenario (PLAN Section 3.3 #1-2): Send 50 unique Load XMLs via webhook POST
  - Verify 50 rows in CosmosDB ProcessedLoads (operational path)
  - Verify 50 rows in CosmosDB AnalyticsLog (analytics path)
  - Verify 50 load headers in IBM i DB2 MG_Load_General table
  - Verify 50 Parquet files in Fabric Bronze (query Delta table)
  - Verify correlation IDs in Application Insights traces (distributed tracing working)
  - Compare DB2 data to source XML: 100% field accuracy for 10 sample loads
  - Document test results in spreadsheet

**025 — E2E test: Idempotency validation (dual path)**
- **Agent:** 🧪 Tester
- **Dependencies:** 024
- **Effort:** S (1 day)
- **Done Criteria:**
  - Test scenario (PLAN Section 3.3 #4): Send same Load XML 5 times (30 seconds apart)
  - Verify only 1 row in CosmosDB ProcessedLoads (duplicate logs show "skipped")
  - Verify only 1 row in CosmosDB AnalyticsLog
  - Verify only 1 load in IBM i DB2 MG_Load_General
  - Verify only 1 Parquet file in Fabric Bronze for that Load ID
  - Test passes (no duplicates)

**026 — E2E test: Polling reconciliation**
- **Agent:** 🧪 Tester
- **Dependencies:** 024
- **Effort:** M (2 days)
- **Done Criteria:**
  - Test scenario (PLAN Section 3.3 #5): Mock 3Gtms API to return 7 loads (2 new, 5 already processed)
  - Manually trigger PollingService Function (HTTP admin endpoint or override timer)
  - Verify PollingService publishes 2 new loads to Service Bus Topic
  - Verify fan-out delivers 2 loads to both subscriptions
  - Verify 2 new rows in ProcessedLoads and AnalyticsLog
  - Verify PollingState updated in CosmosDB with latest timestamp
  - Test passes

**027 — E2E test: Error recovery (operational DLQ)**
- **Agent:** 🧪 Tester
- **Dependencies:** 024
- **Effort:** M (2 days)
- **Done Criteria:**
  - Test scenario (PLAN Section 3.3 #7): Shut down On-Premises Data Gateway (simulate DB2 connection failure)
  - Send webhook POST with test load
  - Verify OperationalProcessor retries (check Application Insights logs for retry attempts)
  - After max retries (10), verify message moved to operational subscription dead-letter queue
  - Verify error logged to CosmosDB ErrorLog container (errorType = "Db2ConnectionError")
  - Restore Data Gateway
  - Manually replay message from DLQ via Service Bus Explorer
  - Verify successful processing on replay (row in ProcessedLoads, DB2 staging tables)
  - Test passes

**028 — E2E test: Error recovery (analytics DLQ)**
- **Agent:** 🧪 Tester
- **Dependencies:** 024
- **Effort:** M (2 days)
- **Done Criteria:**
  - Test scenario (PLAN Section 3.3 #8): Revoke Service Principal permissions on Fabric workspace (simulate Fabric API failure)
  - Send webhook POST with test load
  - Verify AnalyticsProcessor retries (check logs for Fabric API 403 errors)
  - After max retries (10), verify message moved to analytics subscription dead-letter queue
  - Verify operational path SUCCEEDS independently (ProcessedLoads + DB2 write complete)
  - Restore Service Principal permissions
  - Manually replay message from analytics DLQ
  - Verify successful Fabric write on replay (AnalyticsLog + Bronze table row)
  - Test passes (validates failure isolation)

**029 — Load test: 100 concurrent webhooks**
- **Agent:** 🧪 Tester
- **Dependencies:** 024
- **Effort:** M (2 days)
- **Done Criteria:**
  - Test scenario (PLAN Section 3.3 #6): Use JMeter or k6 to send 100 concurrent webhook POSTs (unique Load IDs)
  - All 100 requests return HTTP 202 Accepted
  - Wait 5 minutes for processing
  - Verify 100 rows in ProcessedLoads
  - Verify 100 rows in AnalyticsLog
  - Verify 100 loads in DB2 MG_Load_General
  - Verify 100 Parquet files in Fabric Bronze
  - Measure latency: 95th percentile < 10 seconds (target: <5s per SPEC NF1, allow buffer for dev environment)
  - No errors in Application Insights during test
  - Load test report generated (response times, throughput, error rate)
  - Test passes if: 100% success rate, p95 latency < 10s

**Milestone 3 Deliverable:** All functions deployed to dev and connected to real systems; E2E tests pass (7 scenarios); load test passes; dashboard shows live metrics.

---

## Milestone 4 — Documentation & Security Audit (Week 6)

**Goal:** Produce operational runbook, security audit, configure observability

### Observability

**030 — Configure Application Insights dashboard**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 021
- **Effort:** M (2 days)
- **Done Criteria:**
  - Azure Workbook created with 7 panels (per PLAN Section 5.1):
    1. Message Volume (last 24h) - line chart
    2. Success Rate (operational + analytics) - gauge
    3. Processing Latency (p95) - histogram
    4. Error Log (last 7 days) - table
    5. Dead-Letter Queue Depth - gauge
    6. Fabric Bronze Storage - count + size
    7. System Health - availability + resource consumption
  - Dashboard published to Azure Portal
  - Dashboard URL documented in runbook

**031 — Configure Application Insights alerts**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 030
- **Effort:** M (2 days)
- **Done Criteria:**
  - Azure Monitor Alert Rules created (7 alerts per PLAN Section 5.2):
    1. High Error Rate: >5% failures in 1h -> High severity -> Email + Teams
    2. Operational DLQ Depth: >10 messages -> Medium severity -> Email
    3. Analytics DLQ Depth: >10 messages -> Low severity -> Email
    4. DB2 Connection Failure: No successful write in 30 min -> High severity -> Email + Teams
    5. Fabric API Failure: >10 consecutive errors -> Medium severity -> Email
    6. Polling Service Failure: No successful run in 30 min -> Medium severity -> Email
    7. CosmosDB RU Throttling: >50 429 errors in 5 min -> Medium severity -> Email
  - Test alerts: Manually trigger each condition, verify alert fires and notification received
  - Alerts documented in runbook

**032 — Configure structured logging with correlation IDs**
- **Agent:** 🔌 Integrator
- **Dependencies:** 021
- **Effort:** S (1 day)
- **Done Criteria:**
  - Update all 4 Functions to use ILogger<T> with structured properties
  - Example: logger.LogInformation("Load processed. LoadId={LoadId}, CorrelationId={CorrelationId}, Processor={Processor}", loadId, correlationId, "OperationalProcessor");
  - Verify correlation IDs flow end-to-end: WebhookReceiver -> Service Bus -> Both Processors -> CosmosDB/DB2/Fabric
  - Application Insights query validation: Filter by correlation ID, trace single message through all components
  - Test: Send test load, query App Insights for correlation ID, verify 4 traces (WebhookReceiver, OperationalProcessor, AnalyticsProcessor, DB2/Fabric writes)

### Documentation

**033 — Write operational runbook**
- **Agent:** 📋 Documentor
- **Dependencies:** 030, 031
- **Effort:** L (4 days)
- **Done Criteria:**
  - Runbook created at deliverables/3gtms-oms-integration/docs/runbook.md
  - Sections (per PLAN Section 5.4):
    1. System Overview & Architecture Diagram
    2. Daily Operations Checklist
    3. How to Replay Message from DLQ (Operational Path)
    4. How to Replay Message from DLQ (Analytics Path)
    5. Troubleshooting: Polling Service Not Running
    6. Troubleshooting: DB2 Connection Failures
    7. Troubleshooting: Fabric API Rate Limiting (429 Errors)
    8. Troubleshooting: High Latency (p95 >10 seconds)
    9. Dashboard Access & Metrics Interpretation
    10. Alert Response Procedures
    11. On-Call Rotation & Escalation SLA
    12. Secret Rotation Procedure (90-day cycle)
  - Runbook reviewed by Integrator and Platform Engineer for technical accuracy

**034 — Document deployment procedures**
- **Agent:** 📋 Documentor
- **Dependencies:** 021
- **Effort:** M (2 days)
- **Done Criteria:**
  - Deployment guide created at deliverables/3gtms-oms-integration/docs/deployment-guide.md
  - Sections:
    1. Prerequisites (Azure subscription, permissions, tooling)
    2. Initial Setup (Key Vault secrets, Service Principal, Data Gateway)
    3. Bicep Deployment Steps (dev + prod)
    4. Function Deployment Steps (build, zip, deploy)
    5. Post-Deployment Validation (smoke tests)
    6. Rollback Procedures
    7. Secret Rotation
  - Guide reviewed and tested by Platform Engineer (deploy to test environment following guide)

**035 — Create data dictionary (Fabric Bronze table)**
- **Agent:** 📋 Documentor
- **Dependencies:** 023
- **Effort:** S (1 day)
- **Done Criteria:**
  - Data dictionary created at deliverables/3gtms-oms-integration/docs/data-dictionary.md
  - Documents 	bl_loads_bronze schema:
    - Column name, data type, description, nullable, sample value
    - Partitioning strategy (IngestionDate)
    - Retention policy (7 years)
    - Query examples (sample queries from PLAN Appendix B)
  - Sample data: 5 rows from Bronze table with anonymized Load IDs
  - Approved by data engineering team for Silver/Gold tier planning

### Security Audit

**036 — Run Snyk scan on Function projects**
- **Agent:** 🛡️ Auditor
- **Dependencies:** 020
- **Effort:** S (1 day)
- **Done Criteria:**
  - Snyk CLI installed and authenticated
  - Scan all 4 Function projects + 5 shared library projects: snyk test --all-projects
  - Report: List all vulnerabilities (Critical, High, Medium, Low) with CVE IDs, affected packages, remediation
  - Resolve Critical vulnerabilities: Upgrade packages or suppress with justification (documented in AUDIT.md)
  - Report saved to deliverables/3gtms-oms-integration/snyk-report.json

**037 — OWASP Top 10 validation checklist**
- **Agent:** 🛡️ Auditor
- **Dependencies:** 021, 022, 023
- **Effort:** M (2 days)
- **Done Criteria:**
  - Complete OWASP Top 10 checklist (per PLAN Section 6.2):
    - A01 Broken Access Control: Test webhook without API key -> verify HTTP 401; test with invalid key -> verify HTTP 401
    - A02 Cryptographic Failures: Code review -> verify no hardcoded secrets; verify Key Vault references in all Function App Settings
    - A03 Injection: Code review -> verify parameterized SQL queries in DB2Writer; no dynamic SQL
    - A07 Authentication Failures: Test webhook with expired OAuth token -> verify rejection
    - A09 Logging Failures: Verify all processing steps logged to Application Insights with correlation IDs
  - Validate TLS encryption: Test all HTTPS endpoints (webhook, 3Gtms API, Fabric API), verify TLS 1.2+
  - Validate least-privilege: IBM i DB2 service account has only INSERT/UPDATE permissions (coordinate with DBA to verify)
  - Checklist saved to deliverables/3gtms-oms-integration/owasp-checklist.md

**038 — Produce AUDIT.md**
- **Agent:** 🛡️ Auditor
- **Dependencies:** 036, 037
- **Effort:** M (2 days)
- **Done Criteria:**
  - AUDIT.md created at deliverables/3gtms-oms-integration/AUDIT.md
  - Sections:
    1. Executive Summary (security posture, critical findings count, recommendation)
    2. Snyk Scan Results (findings by severity, remediation status)
    3. OWASP Top 10 Validation (each risk assessed, control validated, test results)
    4. Secrets Management Validation (Key Vault usage, no hardcoded credentials)
    5. Network Security (Data Gateway, Fabric API, TLS enforcement)
    6. Least-Privilege Access (DB2 permissions, Fabric RBAC, managed identities)
    7. Data Retention & Privacy (PII handling, encryption at rest/transit)
    8. Open Findings (any unresolved Medium/Low findings with remediation plan)
    9. Sign-Off (Auditor approval for release OR findings requiring resolution before release)
  - If any Critical/High findings remain: Release blocked until resolved

**Milestone 4 Deliverable:** Runbook complete, deployment guide complete, data dictionary complete, AUDIT.md approved with zero Critical/High findings.

---

## Milestone 5 — User Acceptance Testing (Week 7)

**Goal:** Deploy to production, parallel run with Informatica, user validation

### Production Deployment

**039 — Provision Prod environment via Bicep**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 038
- **Effort:** M (2 days - includes manual approval gate)
- **Done Criteria:**
  - Deploy main.bicep to prod subscription with prod.parameters.json
  - All 14 resources created in g-3gtms-oms-prod
  - Validate: Resource naming follows convention (func-3gtms-oms-prod, sb-3gtms-oms-prod, etc.)
  - Configure Prod Key Vault secrets (coordinate with security team for production credentials):
    - ibmi-db2-connection-string (production IBM i)
    - 3gtms-api-key (production 3Gtms webhook auth - **requires resolution of Open Question Q1**)
    - 3gtms-oauth-client-id (production 3Gtms API - **requires resolution of Open Question Q2**)
    - 3gtms-oauth-client-secret
    - abric-service-principal-id (production Fabric workspace)
    - abric-service-principal-secret
  - Smoke test: Verify Function Apps accessible (HTTP GET returns 404 or 401 - expected, apps not deployed yet)

**040 — Deploy Functions to Prod environment**
- **Agent:** 🏗️ Platform Engineer
- **Dependencies:** 039
- **Effort:** M (2 days - includes manual approval gate)
- **Done Criteria:**
  - Build release-mode Function projects
  - Create ZIP packages for 4 Functions
  - Deploy to prod Function Apps: z functionapp deployment source config-zip
  - Configure production App Settings (Service Bus connection, CosmosDB endpoint, Key Vault URI, Fabric API endpoint)
  - Restart all 4 Function Apps
  - Post-deployment smoke test:
    - Send test webhook POST to WebhookReceiver (use test API key)
    - Verify HTTP 202 Accepted
    - Verify test load processed by both paths (query ProcessedLoads + AnalyticsLog)
    - Verify test load in IBM i DB2 production staging tables
    - Verify test Parquet file in Fabric Bronze production Lakehouse
  - Monitor Application Insights for 30 minutes post-deployment (no errors)

**041 — Configure 3Gtms production webhook endpoint**
- **Agent:** 🔌 Integrator
- **Dependencies:** 040
- **Effort:** S (1 day - **requires resolution of Open Question Q1**)
- **Done Criteria:**
  - Coordinate with 3Gtms team to register webhook endpoint: https://func-3gtms-oms-prod.azurewebsites.net/api/webhook
  - Provide authentication mechanism (API key or OAuth token)
  - Configure 3Gtms to send Load Created, Load Updated events to webhook endpoint
  - Test: Trigger test load event in 3Gtms -> verify webhook POST received by WebhookReceiver
  - Verify end-to-end: 3Gtms test load appears in DB2 staging tables + Fabric Bronze within 2 minutes

### Parallel Run & Validation

**042 — Parallel run: Informatica + Azure both active (2 weeks)**
- **Agent:** 🧪 Tester
- **Dependencies:** 041
- **Effort:** L (10 days - monitoring and comparison)
- **Done Criteria:**
  - Coordinate with DBA: Informatica integration remains active, Azure integration now also active
  - **Conflict mitigation:** Implement DB2 unique constraint on MG_Load_General.LOAD_ID OR coordinate write windows (Informatica writes during day, Azure at night) OR accept duplicates and manually compare
  - Collect 50 production loads processed during parallel run period
  - For each load, compare:
    - IBM i DB2 staging data (Informatica vs Azure) - field-by-field comparison
    - Record any discrepancies in spreadsheet (Load ID, Field Name, Informatica Value, Azure Value)
  - Success criteria: <5% discrepancy rate, all discrepancies explainable (e.g., timestamp differences due to processing delay)
  - Fabric Bronze validation: Verify all 50 loads also captured in Fabric (independent analytics path)
  - Report: Parallel run comparison results spreadsheet

**043 — User acceptance: OMS data validation**
- **Agent:** 🧪 Tester + User (stakeholder validation)
- **Dependencies:** 042
- **Effort:** M (3 days)
- **Done Criteria:**
  - User (Load Specialist or TMS Integration SME) reviews 20 sample loads in OMS
  - Compare OMS load details to source 3Gtms system:
    - Carrier SCAC, PRO number, stop sequence, line items (product, quantity, weight), charges
  - User confirms: Load data accurate and complete, no critical fields missing
  - User sign-off: Email confirmation or formal UAT approval document
  - If discrepancies found: Integrator fixes -> Tester re-tests -> user re-validates (repeat until approval)

**044 — Data engineering: Fabric Bronze data quality validation**
- **Agent:** 🧪 Tester (coordinate with data engineering team)
- **Dependencies:** 042
- **Effort:** M (2 days)
- **Done Criteria:**
  - Data engineering team queries Fabric Bronze table 	bl_loads_bronze
  - Validate 50 sample loads:
    - RawXml column populated and parseable
    - LoadId and Timestamp match source 3Gtms
    - Partitioning working (files distributed across daily folders)
    - No schema drift (all rows conform to Delta table schema)
  - Data engineering confirms: Bronze data suitable for Silver tier transformations
  - Sign-off: Email confirmation from data engineering lead

**Milestone 5 Deliverable:** Production deployment complete; 3Gtms webhook configured; parallel run complete with <5% discrepancy; user sign-off; data engineering sign-off.

---

## Milestone 6 — Go-Live & Knowledge Transfer (Week 8)

**Goal:** Cutover from Informatica to Azure, monitor production, train support team

### Go-Live

**045 — Disable Informatica integration**
- **Agent:** 🏗️ Platform Engineer (coordinate with DBA and Informatica team)
- **Dependencies:** 043, 044
- **Effort:** S (1 day)
- **Done Criteria:**
  - Coordinate with DBA team: Disable Informatica TMS integration workflow
  - Verify Informatica no longer writing to PRKFLIB staging tables (monitor DB2 for 1 hour, no new inserts from Informatica)
  - Azure integration now sole source of load data
  - Announce cutover to stakeholders (email notification to Load Specialists, Plant Schedulers, Integration Support)

**046 — Monitor production for 48 hours post-cutover**
- **Agent:** 🔌 Integrator (on-call support)
- **Dependencies:** 045
- **Effort:** M (2 days - intensive monitoring)
- **Done Criteria:**
  - Monitor Application Insights dashboard every 2 hours (24x7 rotation if needed)
  - Watch for:
    - Error rate (target: <1%)
    - DLQ depth (target: <5 messages)
    - Processing latency (target: p95 <5 seconds)
    - Webhook success rate (target: >99%)
  - Respond to any High severity alerts within 15 minutes
  - Document any incidents: timestamp, root cause, resolution, duration
  - Success criteria: No Critical errors in 48 hours, <3 Medium errors, all resolved within 1 hour

**047 — Resolve any production issues**
- **Agent:** 🔌 Integrator (with Platform Engineer and Tester as needed)
- **Dependencies:** 046
- **Effort:** Variable (M - 2 days budget for hotfixes)
- **Done Criteria:**
  - If issues identified during 48-hour monitoring:
    - Triage: Determine severity, impact, root cause
    - Fix: Code changes, configuration adjustments, or infrastructure tweaks
    - Test: Verify fix in dev environment first
    - Deploy: Hotfix to production (emergency approval process)
    - Validate: Confirm issue resolved, no regression
  - If no issues: Task completes immediately (0 hours)
  - All production issues resolved and documented in runbook as "Known Issues" with workarounds

### Knowledge Transfer

**048 — Knowledge transfer session with Integration Support team**
- **Agent:** 📋 Documentor (facilitates session; Integrator and Platform Engineer present content)
- **Dependencies:** 047
- **Effort:** M (2 days - preparation + 2-hour live session + follow-up Q&A)
- **Done Criteria:**
  - Schedule 2-hour knowledge transfer session with Integration Support team (TMS Integration Specialist, Plant IT leads)
  - Agenda:
    1. System architecture overview (15 min)
    2. Dashboard walkthrough (15 min)
    3. Runbook review: DLQ replay procedures (20 min)
    4. Runbook review: Troubleshooting common issues (30 min)
    5. Alert response procedures (15 min)
    6. Hands-on exercise: Replay test message from DLQ (15 min)
    7. Q&A (10 min)
  - Runbook and deployment guide provided to team in advance
  - Session recorded and saved to shared drive
  - Post-session survey: Support team confirms readiness to operate system

**049 — Handoff to on-call rotation**
- **Agent:** 📋 Documentor
- **Dependencies:** 048
- **Effort:** S (1 day)
- **Done Criteria:**
  - On-call rotation schedule created (per PLAN Section 5.5):
    - Primary: TMS Integration Specialist
    - Secondary: Platform Engineer
    - Escalation: Lead Architect
    - Hours: 8 AM - 8 PM Central (business hours)
  - Alert notification channels configured (email + Teams)
  - On-call team has access to:
    - Application Insights dashboard
    - Service Bus Explorer (for DLQ replay)
    - Azure Portal (Function Apps, Key Vault)
    - Runbook and deployment guide
  - First on-call shift starts (week of go-live)
  - Integrator remains on standby for escalations during first 2 weeks

### Final Deliverables

**050 — Pre-release full test suite verification**
- **Agent:** 🧪 Tester
- **Dependencies:** 040
- **Effort:** M (2 days)
- **Done Criteria:**
  - Run ALL unit tests: dotnet test --filter Category=Unit -> 100% pass (80+ tests)
  - Run ALL integration tests: dotnet test --filter Category=Integration -> 100% pass (15-20 tests)
  - Run ALL E2E tests: dotnet test --filter Category=E2E -> 100% pass (10-12 tests)
  - Generate code coverage report -> target: >80% coverage
  - Test summary report:
    - Total tests run: ~110
    - Pass rate: 100%
    - Coverage: X%
    - Blockers: None
  - Report saved to deliverables/3gtms-oms-integration/test-summary.md

**051 — Commit all artifacts to source control**
- **Agent:** 🚀 Release Manager
- **Dependencies:** 038, 033, 034, 035, 050
- **Effort:** S (1 day)
- **Done Criteria:**
  - Git repository structure validated:
    - source/3gtms-oms-integration/infra/ (Bicep templates)
    - source/3gtms-oms-integration/WebhookReceiver/ (Function project + tests)
    - source/3gtms-oms-integration/OperationalProcessor/ (Function project + tests)
    - source/3gtms-oms-integration/AnalyticsProcessor/ (Function project + tests)
    - source/3gtms-oms-integration/PollingService/ (Function project + tests)
    - source/3gtms-oms-integration/TmsIntegration.Domain/ (Shared library)
    - source/3gtms-oms-integration/TmsIntegration.Parsers/ (Shared library)
    - source/3gtms-oms-integration/TmsIntegration.IdempotencyChecker/ (Shared library)
    - source/3gtms-oms-integration/TmsIntegration.Db2Writer/ (Shared library)
    - source/3gtms-oms-integration/TmsIntegration.FabricWriter/ (Shared library)
    - deliverables/3gtms-oms-integration/ (SPEC, PLATFORM, PLAN, TASKS, AUDIT, docs/)
  - Commit message: "feat: 3Gtms to OMS Load Integration - Production release v1.0"
  - Push to main branch
  - Tag release: git tag -a v1.0.0 -m "3Gtms to OMS Load Integration - Production Go-Live"
  - Git history clean: No secrets committed, .gitignore excludes appsettings.local.json and Key Vault secrets

**052 — Project retrospective and close**
- **Agent:** 📌 Project Manager
- **Dependencies:** 051
- **Effort:** S (1 day)
- **Done Criteria:**
  - Retrospective meeting scheduled with all agents (Integrator, Platform Engineer, Tester, Documentor, Auditor, Release Manager)
  - Agenda:
    1. What went well (celebrate wins)
    2. What could be improved (process, tooling, communication)
    3. Lessons learned (technical debt, architecture decisions, testing strategies)
    4. Future enhancements (backlog items deferred from SPEC "Out of Scope")
  - Retrospective notes documented at deliverables/3gtms-oms-integration/retrospective.md
  - PM updates final task status in TASKS.md: 52/52 complete ✅
  - Project declared complete

**Milestone 6 Deliverable:** Informatica disabled, Azure integration live as sole source, 48 hours of stable production operation, support team trained, all artifacts committed, project closed.

---

## Blocker Log

> Blockers identified during implementation that require external resolution.

| ID | Task | Blocker Description | Owner | Status | Resolution Date |
|----|------|---------------------|-------|--------|----------------|
| B1 | 041 | 3Gtms production webhook endpoint URL and auth mechanism unknown (Open Question Q1 from SPEC) | 🔌 Integrator | 🚫 Blocked | Pending 3Gtms team response |
| B2 | 041 | 3Gtms production REST API endpoint and credentials unknown (Open Question Q2 from SPEC) | 🔌 Integrator | 🚫 Blocked | Pending 3Gtms team response |
| B3 | 022 | IBM i DB2 production connection details and credentials unknown (Open Question Q5 from SPEC/PLAN) | 🏗️ Platform Engineer | 🚫 Blocked | Pending DBA team response |
| B4 | 009 | Fabric production workspace ID and lakehouse ID unknown (Open Question Q11 from PLAN) | 🏗️ Platform Engineer | 🚫 Blocked | Pending data engineering team response |
| B5 | 009 | Fabric Service Principal creation and permissions coordination (Open Question Q12 from PLAN) | 🏗️ Platform Engineer | 🚫 Blocked | Pending identity team response |

> **Blocker Resolution Process:**
> 1. PM tracks blockers in this log
> 2. PM escalates to stakeholders weekly (or immediately if Critical task blocked)
> 3. When blocker resolved, update Status to ✅ and record Resolution Date
> 4. Unblock dependent tasks and resume implementation

---

## Risk Register

> Risks identified during planning that may impact timeline or deliverables.

| ID | Risk | Probability | Impact | Mitigation | Owner | Status |
|----|------|-------------|--------|------------|-------|--------|
| R1 | 3Gtms webhook schema changes without notice | Medium | High | Implement schema version detection; maintain backward compatibility for 2 versions; alert on parse failures | 🔌 Integrator | ⬜ Active |
| R2 | IBM i DB2 connection instability (network timeouts) | Medium | High | Retry logic (3x exponential backoff), DLQ, monitor alerts | 🔌 Integrator | ⬜ Active |
| R3 | On-Premises Data Gateway failure | Low | High | Deploy redundant gateway (active-passive), monitor service health | 🏗️ Platform Engineer | ⬜ Active |
| R4 | Fabric API rate limiting during peak loads | Medium | Medium | Best-effort analytics path, exponential backoff retry, isolated DLQ | 🔌 Integrator | ⬜ Active |
| R5 | Parallel run: Informatica + Azure both writing to DB2 causes conflicts | High | Medium | Unique constraint on LOAD_ID OR coordinated write windows OR manual comparison | 🏗️ Platform Engineer | ⬜ Active |
| R6 | CosmosDB RU throttling (429 errors) | Low | Medium | Autoscale RU with headroom (max 8000 RU prod), monitor consumption | 🏗️ Platform Engineer | ⬜ Active |

> **Risk Monitoring:**
> - PM reviews risk register weekly
> - If risk materializes (Status = 🚨 Triggered), execute mitigation immediately
> - Update Status to ✅ Mitigated when resolved

---

## Dependencies

> External dependencies required for tasks to proceed.

| ID | Dependency | Required By | Provider | Status |
|----|------------|-------------|----------|--------|
| D1 | 3Gtms webhook endpoint configuration | Task 041 | 3Gtms team | ⬜ Pending |
| D2 | 3Gtms REST API credentials (OAuth) | Task 041 | 3Gtms team | ⬜ Pending |
| D3 | IBM i DB2 service account credentials | Task 022 | DBA team | ⬜ Pending |
| D4 | IBM i network access from Data Gateway | Task 008 | Network team | ⬜ Pending |
| D5 | Fabric production workspace provisioned | Task 009 | Data engineering team | ⬜ Pending |
| D6 | Fabric Service Principal created | Task 009 | Identity team | ⬜ Pending |
| D7 | Informatica disable coordination | Task 045 | Informatica team + DBA | ⬜ Pending |

> **Dependency Tracking:**
> - PM sends weekly status request to providers
> - When dependency fulfilled, update Status to ✅ Ready
> - Notify assigned agent that dependent task can begin

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-13 | 📌 Project Manager | Initial task breakdown - 52 tasks across 6 milestones, 6-8 week timeline |

---

**Next Steps:**
1. User reviews and approves this TASKS.md
2. PM begins Milestone 1 implementation starting with Task 001

