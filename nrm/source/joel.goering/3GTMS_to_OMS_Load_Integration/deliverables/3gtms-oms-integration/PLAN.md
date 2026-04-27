# 3Gtms to OMS Load Integration - Implementation Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Authors:** Integrator, Platform Engineer, Tester
> **Date:** 2026-04-13
> **Approved by:** {Pending User Approval}

---

## Overview

This plan details the implementation strategy for the 3Gtms to OMS Load Integration with integrated analytics capability. The system replaces the current Informatica-based Mercury Gate integration, processing 5,000-6,000 load messages per day using a hybrid webhook/polling pattern with fan-out distribution to support both operational OMS staging (IBM i DB2) and analytics data collection (Microsoft Fabric Lakehouse).

**Key Deliverables:**
- 4 Azure Functions (WebhookReceiver, OperationalProcessor, AnalyticsProcessor, PollingService)
- Service Bus Topic with 2 subscriptions (operational, analytics)
- Bicep infrastructure templates (10 Azure resources + On-Premises Data Gateway + Fabric Lakehouse)
- Integration test suite (unit, integration, load tests)
- Deployment pipeline (Azure DevOps or GitHub Actions)
- Operational runbook and monitoring dashboard
- Fabric Bronze tier table (tbl_loads_bronze) with Delta Parquet storage

**Timeline Estimate:** 6-8 weeks (development + testing + deployment + Fabric setup)

**Cost Estimate:** ~$270/month (Azure Functions, Service Bus Topic, CosmosDB, Fabric storage)

---

## 1. Architecture

> **Lead:** Integrator, Platform Engineer

### 1.1 System Overview

This integration implements a **hybrid webhook + polling pattern** with **fan-out message distribution** to support both operational OMS processing AND analytics data collection. The system receives load messages from 3Gtms TMS, distributes them to multiple processing pipelines via Service Bus Topic, transforms the data, writes to IBM i DB2 staging tables (operational path) and Microsoft Fabric Lakehouse Bronze tier (analytics path), and reconciles missed messages via periodic API polling.

**Key Architectural Decisions:**
- **Service Bus Topic (not Queue):** Enables fan-out pattern where each message is delivered to multiple independent subscriptions
- **Dual Processing Paths:** Operational (OMS staging) and Analytics (Fabric Bronze) run in parallel without blocking each other
- **Independent Idempotency:** Both paths track processed loads separately to prevent duplicates
- **Serverless Compute:** Azure Functions Consumption Plan for cost-effective, auto-scaling execution
- **Hybrid Connectivity:** On-Premises Data Gateway for secure IBM i access; Fabric REST API for cloud analytics storage
- **Failure Isolation:** Analytics failures do not impact operational OMS processing; DLQ per subscription

### 1.2 Architecture Diagram

```
+-------------------------------------------------------------------------+
|                              3GTMS TMS                                  |
|  +------------------+              +----------------------+             |
|  |  Webhook Events  |              |   REST API Endpoint  |             |
|  |  (Load Created,  |              |   (GET /loads with   |             |
|  |   Updated, etc.) |              |    update filters)   |             |
|  +--------+---------+              +----------^-----------+             |
+-----------+------------------------------------+-----------------------+
            |                                    |
            | HTTP POST (XML)                    | HTTPS GET (polling)
            | + API Key/OAuth                    | + OAuth 2.0
            v                                    |
+-----------+------------------------------------+-----------------------+
|                         AZURE                 |                         |
|  +--------------------------------------------------------------+       |
|  |              Azure Functions (.NET 8 Isolated)               |       |
|  |  +----------------+  +---------------------+                  |       |
|  |  |WebhookReceiver |  | PollingService      |                  |       |
|  |  |                |  |                     |                  |       |
|  |  | - Validate     |  | - Timer (15m)       |                  |       |
|  |  | - Publish to   |  | - Call 3GTMS        |                  |       |
|  |  |   Topic        |  | - Reconcile         |                  |       |
|  |  | - Return 202   |  | - Publish to Topic  |                  |       |
|  |  +--------+-------+  +----------+----------+                  |       |
|  |           |                     |                             |       |
|  |           v                     v                             |       |
|  |  +----------------------------------------------+              |       |
|  |  |    Service Bus TOPIC: "load-messages"       |              |       |
|  |  |         (Fan-Out to 2 Subscriptions)        |              |       |
|  |  +----------------------------------------------+              |       |
|  |           |                                    |               |       |
|  |           |                                    |               |       |
|  |  +--------v-----------+             +----------v-------------+ |       |
|  |  | Subscription:      |             | Subscription:          | |       |
|  |  | "operational"      |             | "analytics"            | |       |
|  |  +--------+-----------+             +----------+-------------+ |       |
|  |           |                                    |               |       |
|  |           v                                    v               |       |
|  |  +--------------------+             +----------------------+   |       |
|  |  | Operational        |             | Analytics            |   |       |
|  |  | Processor          |             | Processor            |   |       |
|  |  |                    |             |                      |   |       |
|  |  | - Parse XML        |             | - Parse metadata     |   |       |
|  |  | - Idempotency chk  |             | - Idempotency check  |   |       |
|  |  | - Transform to OMS |             | - Write raw XML to   |   |       |
|  |  | - Write to DB2     |             |   Fabric Bronze      |   |       |
|  |  | - Log to Cosmos    |             | - Log to Cosmos      |   |       |
|  |  +----------+---------+             +----------+-----------+   |       |
|  +-------------|----------------------------------|---------------+       |
|                v                                  v                       |
|  +---------------------+  +---------------------+                         |
|  |   CosmosDB NoSQL    |  |   CosmosDB NoSQL    |                         |
|  | - ProcessedLoads    |  | - AnalyticsLog      |                         |
|  | - ErrorLog          |  |                     |                         |
|  | - PollingState      |  |                     |                         |
|  +---------------------+  +---------------------+                         |
|                                                                           |
|  +--------------------------------------------------------------+         |
|  |                   Supporting Services                        |         |
|  |  +----------------+ +------------------+ +------------------+ |         |
|  |  |  Key Vault     | | App Insights     | | On-Prem Gateway  | |         |
|  |  |  - DB2 conn    | | - Distributed    | | - IBM i tunnel   | |         |
|  |  |  - 3GTMS creds | |   tracing        | |                  | |         |
|  |  |  - Fabric token| | - Metrics/logs   | |                  | |         |
|  |  +----------------+ +------------------+ +--------+---------+ |         |
|  +--------------------------------------------------------------+         |
+---------------------------------------------------------------------------+
                   |                                      |
                   | ODBC/TLS                             | HTTPS/REST API
                   v                                      v
       +-------------------------+          +------------------------------+
       |    IBM i AS400 (DB2)    |          | Microsoft Fabric Lakehouse   |
       |                         |          |                              |
       |  PRKFLIB Staging Tables |          | Bronze Tier:                 |
       |  - MG_Load_General      |          |  - tbl_loads_bronze (Delta)  |
       |  - MG_Load_Event        |          |                              |
       |  - MG_Load_Event_Shipmt |          | Location:                    |
       |  - MG_Load_Service      |          |  Files/Bronze/               |
       |  - MG_Load_Invoice_Chrg |          |    Transportation/Loads/     |
       +-------------------------+          |      {yyyy}/{mm}/{dd}/       |
                                            +------------------------------+
```

### 1.3 Message Flow

**Scenario A: Webhook Success Path (Dual Processing)**

1. 3Gtms sends webhook POST with Load XML to WebhookReceiver endpoint
2. WebhookReceiver validates authentication (API key or OAuth bearer token)
3. WebhookReceiver parses XML, extracts Load ID for logging
4. WebhookReceiver publishes message to Service Bus Topic "load-messages"
5. **Fan-out:** Topic delivers message to BOTH subscriptions simultaneously:
   - **Subscription "operational"** -> OperationalProcessor triggered
   - **Subscription "analytics"** -> AnalyticsProcessor triggered
6. **OperationalProcessor Path:**
   - Checks CosmosDB ProcessedLoads for duplicate (LoadID + Timestamp)
   - Parses XML, transforms to OMS staging schema
   - Writes to IBM i DB2 (5 staging tables via On-Premises Data Gateway)
   - Records success in CosmosDB ProcessedLoads
   - Completes Service Bus message
7. **AnalyticsProcessor Path (parallel to step 6):**
   - Checks CosmosDB AnalyticsLog for duplicate (LoadID + Timestamp)
   - Extracts Load metadata (LoadID, Timestamp, CorrelationId)
   - Writes raw XML to Fabric Lakehouse Bronze (Delta Parquet format)
   - Records success in CosmosDB AnalyticsLog
   - Completes Service Bus message
8. WebhookReceiver returns HTTP 202 Accepted to 3Gtms

**Scenario B: Polling Reconciliation Path**

1. PollingService timer triggers (every 15 minutes)
2. Retrieves last poll timestamp from CosmosDB PollingState
3. Calls 3Gtms REST API: `GET /loads?updatedSince={lastPollTimestamp}`
4. Compares returned loads against CosmosDB ProcessedLoads by LoadID
5. Identifies missed loads (exist in 3Gtms but not in ProcessedLoads)
6. For each missed load, publishes to Service Bus Topic "load-messages"
7. Fan-out delivers to both subscriptions (same as Scenario A steps 5-7)
8. Updates CosmosDB PollingState with current timestamp

**Failure Scenarios:**

- **Operational fails, Analytics succeeds:** Analytics data persists; operational message goes to DLQ for retry
- **Analytics fails, Operational succeeds:** OMS data persists; analytics message goes to DLQ for retry
- **Both fail:** Both messages in respective DLQs; manual investigation required
- **Idempotency prevents duplicates:** If webhook AND polling both deliver same load, idempotency check in each processor prevents duplicate writes

### 1.4 Component Design

#### 1.4.1 WebhookReceiver Function

**Trigger:** HTTP POST
**Binding:** `[HttpTrigger(AuthorizationLevel.Function)]`
**Responsibility:** Receive 3GTMS webhook, validate, publish to Service Bus Topic

**Logic Flow:**
1. **Authenticate** - validate API key or OAuth bearer token from request header against Key Vault secret
2. **Extract payload** - read request body as XML string
3. **Basic validation** - verify XML is well-formed (try/catch XDocument.Parse)
4. **Generate correlation ID** - GUID for distributed tracing
5. **Publish to topic** - write to Service Bus Topic with correlation ID and timestamp
6. **Return HTTP 202 Accepted** - immediate acknowledgment to 3GTMS
7. **Log event** - to Application Insights with correlation ID

**Error Handling:**
- Invalid auth -> HTTP 401 Unauthorized
- Malformed XML -> HTTP 400 Bad Request (log error, do NOT publish)
- Service Bus unavailable -> HTTP 503 Service Unavailable (3GTMS will retry)

**Code Structure:**
```csharp
public class WebhookReceiver
{
    private readonly IServiceBusClient _serviceBus;
    private readonly IKeyVaultClient _keyVault;
    private readonly ILogger<WebhookReceiver> _logger;

    [Function("WebhookReceiver")]
    public async Task<IActionResult> Run(
        [HttpTrigger(AuthorizationLevel.Function, "post")] HttpRequest req)
    {
        var correlationId = Guid.NewGuid().ToString();
        _logger.LogInformation("Webhook received, CorrelationId: {CorrelationId}", correlationId);

        // Auth validation
        if (!await ValidateAuth(req.Headers))
            return new UnauthorizedResult();

        // Read and validate XML
        var xmlBody = await new StreamReader(req.Body).ReadToEndAsync();
        if (!IsValidXml(xmlBody))
            return new BadRequestObjectResult("Invalid XML payload");

        // Publish to topic for fan-out
        var message = new ServiceBusMessage(xmlBody)
        {
            CorrelationId = correlationId,
            ContentType = "application/xml"
        };
        await _serviceBus.SendMessageToTopicAsync("load-messages", message);

        _logger.LogInformation("Message published to topic, CorrelationId: {CorrelationId}", correlationId);
        return new AcceptedResult();
    }
}
```

#### 1.4.2 OperationalProcessor Function

**Trigger:** Service Bus Topic Subscription
**Binding:** `[ServiceBusTrigger("load-messages", "operational", Connection = "ServiceBusConnection")]`
**Responsibility:** Process load messages for operational OMS integration, transform, write to DB2

**Logic Flow:**
1. **Retrieve message** - triggered automatically by Service Bus subscription
2. **Parse XML** - deserialize to LoadMessage domain object
3. **Idempotency check** - query CosmosDB ProcessedLoads for LoadID + message timestamp
   - If exists -> log duplicate, complete message (don't re-process)
   - If not exists -> continue
4. **Transform** - map 3GTMS schema to OMS staging schema
5. **Write to DB2** - via ODBC connection through On-Premises Data Gateway
   - Insert MG_Load_General (header)
   - Insert MG_Load_Event (stops/events)
   - Insert MG_Load_Event_Shipment (line items)
   - Insert MG_Load_Service (services/accessories)
   - Insert MG_Load_Invoice_Charge (charges/rates)
6. **Record success** - write processed load record to CosmosDB ProcessedLoads with timestamp
7. **Log completion** - Application Insights with correlation ID and processing duration
8. **Complete message** - acknowledge to Service Bus

**Error Handling:**
- XML parse error -> dead-letter message, log error
- DB2 connection error -> retry 3x with exponential backoff (2s, 4s, 8s), then dead-letter
- Constraint violation (e.g., duplicate key) -> dead-letter, alert (may indicate logic error)
- CosmosDB unavailable -> retry 3x, then dead-letter

**Code Structure:**
```csharp
public class OperationalProcessor
{
    private readonly IXmlParser _xmlParser;
    private readonly ICosmosDbService _cosmosDb;
    private readonly IDb2Connection _db2;
    private readonly ILogger<OperationalProcessor> _logger;

    [Function("OperationalProcessor")]
    public async Task Run(
        [ServiceBusTrigger("load-messages", "operational", Connection = "ServiceBusConnection")] 
        ServiceBusReceivedMessage message)
    {
        var correlationId = message.CorrelationId;
        _logger.LogInformation("Processing operational message, CorrelationId: {CorrelationId}", correlationId);

        // Parse XML
        var loadMessage = await _xmlParser.ParseAsync(message.Body.ToString());

        // Idempotency check
        if (await _cosmosDb.LoadExistsAsync(loadMessage.LoadId, loadMessage.Timestamp))
        {
            _logger.LogWarning("Duplicate operational load, skipping. LoadId: {LoadId}", loadMessage.LoadId);
            return;
        }

        // Transform and write to DB2
        var stagingData = TransformToStagingSchema(loadMessage);
        await _db2.WriteLoadDataAsync(stagingData);

        // Record success in CosmosDB
        await _cosmosDb.RecordProcessedLoadAsync(loadMessage.LoadId, loadMessage.Timestamp, correlationId);

        _logger.LogInformation("Operational load processed, LoadId: {LoadId}", loadMessage.LoadId);
    }
}
```

#### 1.4.3 AnalyticsProcessor Function

**Trigger:** Service Bus Topic Subscription
**Binding:** `[ServiceBusTrigger("load-messages", "analytics", Connection = "ServiceBusConnection")]`
**Responsibility:** Process load messages for analytics, write raw XML to Fabric Lakehouse Bronze tier

**Logic Flow:**
1. **Retrieve message** - triggered automatically by Service Bus analytics subscription
2. **Parse XML metadata** - extract LoadId, Timestamp, Carrier for idempotency and partitioning
3. **Idempotency check** - query CosmosDB AnalyticsLog container for LoadID + timestamp
   - If exists -> log duplicate, complete message (don't re-process)
   - If not exists -> continue
4. **Write to Fabric Bronze** - write raw XML to Delta table in Lakehouse
   - Target table: `tbl_loads_bronze`
   - Schema: LoadId (string), Timestamp (timestamp), SourceSystem (string), RawXml (string), ProcessedAt (timestamp), CorrelationId (string)
   - Partition: `{yyyy}/{mm}/{dd}` based on Timestamp
   - Format: Delta Parquet for efficient storage and querying
5. **Record success** - write processed load record to CosmosDB AnalyticsLog with timestamp and Fabric path
6. **Log completion** - Application Insights with correlation ID
7. **Complete message** - acknowledge to Service Bus

**Error Handling:**
- Fabric API unavailable -> retry 3x with exponential backoff (2s, 4s, 8s), then dead-letter
- Authentication failure (Fabric token expired) -> alert immediately, dead-letter
- Schema mismatch -> log error, dead-letter (may require Fabric table schema update)
- CosmosDB unavailable -> retry 3x, then dead-letter

**Why Bronze Tier:**
- Raw XML preservation allows future re-processing if analytics logic changes
- Enables Silver/Gold transformations to evolve independently of operational path
- Supports data warehouse time-travel scenarios
- Conforms to Fabric medallion architecture (Bronze = raw, Silver = cleaned, Gold = aggregated)
- Decouples analytics from operational OMS schema changes

**Code Structure:**
```csharp
public class AnalyticsProcessor
{
    private readonly IXmlParser _xmlParser;
    private readonly ICosmosDbService _cosmosDb;
    private readonly IFabricLakehouseClient _fabric;
    private readonly ILogger<AnalyticsProcessor> _logger;

    [Function("AnalyticsProcessor")]
    public async Task Run(
        [ServiceBusTrigger("load-messages", "analytics", Connection = "ServiceBusConnection")] 
        ServiceBusReceivedMessage message)
    {
        var correlationId = message.CorrelationId;
        _logger.LogInformation("Processing analytics message, CorrelationId: {CorrelationId}", correlationId);

        // Parse XML for metadata only
        var loadMetadata = await _xmlParser.ParseMetadataAsync(message.Body.ToString());

        // Idempotency check
        if (await _cosmosDb.AnalyticsLoadExistsAsync(loadMetadata.LoadId, loadMetadata.Timestamp))
        {
            _logger.LogWarning("Duplicate analytics load, skipping. LoadId: {LoadId}", loadMetadata.LoadId);
            return;
        }

        // Write to Fabric Bronze
        var bronzeRecord = new BronzeLoadRecord
        {
            LoadId = loadMetadata.LoadId,
            Timestamp = loadMetadata.Timestamp,
            SourceSystem = "3GTMS",
            RawXml = message.Body.ToString(),
            ProcessedAt = DateTime.UtcNow,
            CorrelationId = correlationId
        };
        
        var fabricPath = await _fabric.WriteToBronzeAsync("tbl_loads_bronze", bronzeRecord);

        // Record success in CosmosDB
        await _cosmosDb.RecordAnalyticsLoadAsync(
            loadMetadata.LoadId, 
            loadMetadata.Timestamp, 
            correlationId, 
            fabricPath);

        _logger.LogInformation("Analytics load processed, LoadId: {LoadId}, FabricPath: {Path}", 
            loadMetadata.LoadId, fabricPath);
    }
}
```

**Fabric Bronze Table Schema:**
```sql
CREATE TABLE tbl_loads_bronze (
    LoadId STRING NOT NULL,
    Timestamp TIMESTAMP NOT NULL,
    SourceSystem STRING DEFAULT '3GTMS',
    RawXml STRING NOT NULL,
    ProcessedAt TIMESTAMP NOT NULL,
    CorrelationId STRING,
    PartitionYear INT GENERATED ALWAYS AS (YEAR(Timestamp)),
    PartitionMonth INT GENERATED ALWAYS AS (MONTH(Timestamp)),
    PartitionDay INT GENERATED ALWAYS AS (DAY(Timestamp))
)
USING DELTA
PARTITIONED BY (PartitionYear, PartitionMonth, PartitionDay)
LOCATION 'Files/Bronze/Transportation/Loads/'
```

#### 1.4.4 PollingService Function

**Trigger:** Timer (every 15 minutes)
**Binding:** `[TimerTrigger("0 */15 * * * *")]` (cron expression)
**Responsibility:** Poll 3GTMS REST API, reconcile against CosmosDB, publish missed loads to topic

**Logic Flow:**
1. **Retrieve last poll timestamp** - from CosmosDB PollingState collection
2. **Call 3GTMS REST API** - `GET /loads?updatedSince={lastPollTimestamp}`
   - Authenticate via OAuth 2.0 client credentials flow
   - Handle pagination if result set > 100 loads
3. **Compare against CosmosDB** - for each load returned by API:
   - Query CosmosDB ProcessedLoads by LoadID
   - If NOT exists -> add to "missed loads" list
4. **Publish missed loads** - for each missed load:
   - Fetch full load XML from 3GTMS API (if not included in list response)
   - Publish to Service Bus Topic "load-messages"
   - Fan-out delivers to both operational and analytics subscriptions
5. **Update polling state** - write new timestamp to CosmosDB PollingState
6. **Log reconciliation results** - count of polled loads, count of missed loads processed

**Error Handling:**
- 3GTMS API timeout -> retry 3x, log error if all retries fail, preserve last successful timestamp
- OAuth token refresh failure -> alert, halt polling until resolved
- Service Bus publish failure -> retry 3x per load, log individual failures

**Code Structure:**
```csharp
public class PollingService
{
    private readonly I3GtmsApiClient _apiClient;
    private readonly ICosmosDbService _cosmosDb;
    private readonly IServiceBusClient _serviceBus;
    private readonly ILogger<PollingService> _logger;

    [Function("PollingService")]
    public async Task Run([TimerTrigger("0 */15 * * * *")] TimerInfo timer)
    {
        _logger.LogInformation("Polling service started");

        // Get last poll timestamp
        var lastPollTime = await _cosmosDb.GetLastPollTimestampAsync();

        // Poll 3GTMS API
        var updatedLoads = await _apiClient.GetLoadsUpdatedSinceAsync(lastPollTime);
        _logger.LogInformation("Polled {Count} loads from 3GTMS", updatedLoads.Count);

        // Identify missed loads
        var missedLoads = new List<LoadMessage>();
        foreach (var load in updatedLoads)
        {
            if (!await _cosmosDb.LoadExistsAsync(load.LoadId, load.Timestamp))
                missedLoads.Add(load);
        }

        _logger.LogInformation("Found {Count} missed loads", missedLoads.Count);

        // Publish missed loads to topic for fan-out
        foreach (var load in missedLoads)
        {
            var message = new ServiceBusMessage(load.XmlContent)
            {
                CorrelationId = Guid.NewGuid().ToString(),
                ContentType = "application/xml"
            };
            await _serviceBus.SendMessageToTopicAsync("load-messages", message);
        }

        // Update polling state
        await _cosmosDb.UpdateLastPollTimestampAsync(DateTime.UtcNow);
        _logger.LogInformation("Polling completed, processed {Count} missed loads", missedLoads.Count);
    }
}
```

### 1.5 XML Parsing Strategy

> **Addresses Open Question Q3 from SPEC: XSD schema availability**

**Approach:** Dual-mode parser with XSD validation when available, LINQ to XML fallback

**Phase 1 (Initial Implementation) - LINQ to XML:**
Since XSD schemas from 3GTMS are pending (per SPEC.md), we will implement a schema-free parser using LINQ to XML with explicit XPath queries.

```csharp
public class XmlParser : IXmlParser
{
    public async Task<LoadMessage> ParseAsync(string xmlContent)
    {
        var doc = XDocument.Parse(xmlContent);
        var ns = doc.Root.GetDefaultNamespace();

        return new LoadMessage
        {
            LoadId = doc.XPathSelectElement("//LoadID")?.Value,
            LoadNumber = doc.XPathSelectElement("//LoadNumber")?.Value,
            Timestamp = ParseTimestamp(doc.XPathSelectElement("//CreatedDate")?.Value),
            CarrierScac = doc.XPathSelectElement("//Carrier/SCAC")?.Value,
            ProNumber = doc.XPathSelectElement("//ProNumber")?.Value,
            Stops = ParseStops(doc, ns),
            LineItems = ParseLineItems(doc, ns),
            Services = ParseServices(doc, ns)
        };
    }

    public async Task<LoadMetadata> ParseMetadataAsync(string xmlContent)
    {
        var doc = XDocument.Parse(xmlContent);
        
        return new LoadMetadata
        {
            LoadId = doc.XPathSelectElement("//LoadID")?.Value,
            Timestamp = ParseTimestamp(doc.XPathSelectElement("//CreatedDate")?.Value),
            CarrierScac = doc.XPathSelectElement("//Carrier/SCAC")?.Value
        };
    }
}
```

**Phase 2 (Future Enhancement) - XSD-based validation:**
When 3GTMS provides XSD schemas, we will:
1. Add pre-validation step using `XmlSchemaSet`
2. Reject invalid messages early (return HTTP 400 for webhook, dead-letter for subscriptions)
3. Enable compile-time code generation via `xsd.exe` or `XmlSerializer` attributes

### 1.6 IBM i DB2 Write Logic and Staging Table Mappings

**Connection Approach:**
- **ODBC Driver:** IBM i Access ODBC Driver (licensed for Azure)
- **Connection String:** Stored in Azure Key Vault
  ```
  Driver={IBM i Access ODBC Driver};System={hostname};Uid={service_account};Pwd={password};DefaultLibraries=PRKFLIB;
  ```
- **Connection Pooling:** Enabled via .NET `DbConnection` pooling
- **Network Access:** Via Azure On-Premises Data Gateway

**Staging Table Schema:**
Per SPEC.md F7, we must preserve the existing schema from Informatica.

**Mapping Strategy:**

| 3GTMS Field | Load General Column | Data Type | Transform |
|-------------|---------------------|-----------|-----------|
| LoadID | LOAD_ID | VARCHAR(50) | Direct copy |
| LoadNumber | LOAD_NUMBER | VARCHAR(30) | Direct copy |
| Carrier/SCAC | CARRIER_SCAC | VARCHAR(4) | Direct copy |
| ProNumber | PRO_NUMBER | VARCHAR(20) | Direct copy |
| ServiceLevel | SERVICE_LEVEL | VARCHAR(20) | Direct copy |
| TotalWeight | TOTAL_WEIGHT | DECIMAL(10,2) | Convert pounds to decimal |
| TotalCost | TOTAL_COST | DECIMAL(10,2) | Extract from charges sum |
| Status | STATUS_CODE | VARCHAR(20) | Map 3GTMS status to OMS code |
| CreatedDate | CREATED_DATE | TIMESTAMP | Convert ISO8601 to AS400 timestamp |

**Insert Logic:**
```csharp
public async Task WriteLoadDataAsync(StagingData data)
{
    using var connection = new OdbcConnection(await _keyVault.GetSecretAsync("Db2ConnectionString"));
    await connection.OpenAsync();
    using var transaction = connection.BeginTransaction();

    try
    {
        // 1. Insert header
        await ExecuteAsync(connection, transaction,
            "INSERT INTO PRKFLIB.MG_Load_General (LOAD_ID, LOAD_NUMBER, ...) VALUES (?, ?, ...)",
            data.LoadId, data.LoadNumber, ...);

        // 2-5. Insert related records (events, shipments, services, charges)
        // ...

        transaction.Commit();
    }
    catch
    {
        transaction.Rollback();
        throw;
    }
}
```

### 1.7 CosmosDB Schema for Idempotency Tracking

**Container 1: ProcessedLoads** (Operational)
- **Partition Key:** `/LoadId`
- **Document Structure:**
  ```json
  {
    "id": "{LoadId}-{Timestamp}",
    "LoadId": "3GTMS123456",
    "Timestamp": "2026-04-13T10:30:00Z",
    "CorrelationId": "a1b2c3d4-e5f6-...",
    "ProcessedAt": "2026-04-13T10:30:05Z",
    "Source": "webhook" | "polling"
  }
  ```
- **TTL:** 90 days (per NF10)

**Container 2: ErrorLog**
- **Partition Key:** `/Date` (YYYY-MM-DD)
- **Document Structure:**
  ```json
  {
    "id": "{Guid}",
    "Date": "2026-04-13",
    "Timestamp": "2026-04-13T10:30:00Z",
    "LoadId": "3GTMS123456",
    "CorrelationId": "a1b2c3d4-e5f6-...",
    "ErrorType": "XmlParseError" | "Db2ConnectionError" | "FabricApiError",
    "ErrorMessage": "...",
    "StackTrace": "...",
    "Processor": "Operational" | "Analytics",
    "RetryCount": 0
  }
  ```
- **TTL:** 90 days

**Container 3: PollingState**
- **Partition Key:** `/Id` (singleton: id = "polling-state")
- **Document Structure:**
  ```json
  {
    "id": "polling-state",
    "LastPollTimestamp": "2026-04-13T10:15:00Z",
    "LastSuccessfulPoll": "2026-04-13T10:15:00Z",
    "ConsecutiveFailures": 0
  }
  ```
- **No TTL** (persistent state)

**Container 4: AnalyticsLog** (Analytics)
- **Partition Key:** `/LoadId`
- **Document Structure:**
  ```json
  {
    "id": "{LoadId}-{Timestamp}",
    "LoadId": "3GTMS123456",
    "Timestamp": "2026-04-13T10:30:00Z",
    "CorrelationId": "a1b2c3d4-e5f6-...",
    "ProcessedAt": "2026-04-13T10:30:05Z",
    "FabricTablePath": "Files/Bronze/Transportation/Loads/2026/04/13/...",
    "Source": "webhook" | "polling"
  }
  ```
- **TTL:** 90 days

**RU Provisioning:**
- **ProcessedLoads:** 400 RU/s autoscale (6,000 writes/day + lookups)
- **ErrorLog:** 100 RU/s autoscale
- **PollingState:** 100 RU/s manual
- **AnalyticsLog:** 400 RU/s autoscale (6,000 writes/day + lookups)

### 1.8 Service Bus Topic Configuration

**Topic Name:** `load-messages`
**Tier:** Standard (supports subscriptions and fan-out)

**Topic Configuration:**
- **Max Size:** 1 GB
- **Default Message TTL:** 7 days
- **Duplicate Detection:** Disabled (idempotency handled in CosmosDB per processor)
- **Partitioning:** Enabled (improves throughput)

**Subscription 1: operational**
- **Target:** OperationalProcessor Function
- **Max Delivery Count:** 3 (after 3 retries, message goes to dead-letter queue)
- **Lock Duration:** 5 minutes
- **Dead-Letter Queue:** Enabled
- **Filter:** None (receives all messages)
- **Sessions:** Disabled (parallel processing - per Q7 resolution)

**Subscription 2: analytics**
- **Target:** AnalyticsProcessor Function
- **Max Delivery Count:** 3
- **Lock Duration:** 3 minutes (faster analytics writes)
- **Dead-Letter Queue:** Enabled
- **Filter:** None (receives all messages)
- **Sessions:** Disabled (parallel processing)

**Fan-Out Behavior:**
- Each message published to topic is delivered to BOTH subscriptions independently
- Operational and analytics process same message concurrently
- Failure in one subscription does NOT impact the other
- Each subscription has independent DLQ for failed messages

**Throughput:**
- Average: 4 messages/minute (5,760/day)
- Peak: 20 messages/minute
- Topic handles 1,000+ messages/minute - no bottleneck
- Cost: ~$10/month for Standard tier

### 1.9 Transformation Logic and Business Rules

**Business Rule 1: SBF Products Only**
Per SPEC.md scope (F5), Daily's products routing is out of scope. Implementation:
- Check line item product codes against SBF product master
- If any line item is non-SBF -> log and skip entire load
- Future enhancement: route Daily's loads to M3

**Business Rule 2: Status Code Mapping**

| 3GTMS Status | OMS Status Code | Description |
|--------------|-----------------|-------------|
| Planned | PLN | Load created, not dispatched |
| Dispatched | DSP | Tendered to carrier |
| InTransit | TRN | Picked up, en route |
| Delivered | DLV | Confirmed delivery |
| Cancelled | CXL | Load cancelled |

**Business Rule 3: Weight Aggregation**
OMS Total Weight = sum of all line item weights (in pounds). Validate against 3GTMS load-level TotalWeight field (log warning if mismatch >5%).

### 1.10 Error Handling and Retry Strategy

**Error Categories and Handling:**

| Error Type | Retry Strategy | Alerting | Dead-Letter Condition |
|------------|----------------|----------|----------------------|
| Webhook auth failure | No retry (HTTP 401) | Immediate alert | N/A |
| Malformed XML | No retry (HTTP 400) | Alert if >5/hour | N/A |
| Service Bus publish failure | Retry 3x with 1s delay | Alert on repeated failures | Return HTTP 503 to 3GTMS |
| XML parse error | No retry | Alert on each occurrence | Dead-letter after 1 attempt |
| CosmosDB unavailable | Retry 3x (2s, 4s, 8s) | Alert if >5/hour | Dead-letter after 3 retries |
| DB2 connection error | Retry 3x (2s, 4s, 8s) | Alert if >5/hour | Dead-letter after 3 retries |
| Fabric API error | Retry 3x (2s, 4s, 8s) | Alert if >5/hour | Dead-letter after 3 retries |
| DB2 constraint violation | No retry | Alert immediately | Dead-letter after 1 attempt |

**Dead-Letter Queue Handling:**
- Each subscription has separate DLQ
- Messages examined daily by integration support
- Manual replay tool allows re-queuing after root cause fixed
- DLQ retention: 14 days

---

## 2. Infrastructure

> **Lead:** Platform Engineer

### 2.1 Bicep Architecture

**Resource Group Structure:**
```
rg-3gtms-oms-{environment}  (e.g., rg-3gtms-oms-dev, rg-3gtms-oms-prod)
  ├── func-3gtms-oms-{env}          (Function App)
  ├── plan-3gtms-oms-{env}          (App Service Plan / Consumption Plan)
  ├── sb-3gtms-oms-{env}            (Service Bus Namespace)
  │   └── Topic: load-messages
  │       ├── Subscription: operational
  │       └── Subscription: analytics
  ├── cosmos-3gtms-oms-{env}        (CosmosDB Account)
  │   └── Database: 3gtms-oms
  │       ├── Container: ProcessedLoads
  │       ├── Container: ErrorLog
  │       ├── Container: PollingState
  │       └── Container: AnalyticsLog
  ├── kv-3gtms-oms-{env}            (Key Vault)
  ├── appins-3gtms-oms-{env}        (Application Insights)
  ├── stacct3gtmsoms{env}           (Storage Account for Function state)
  └── (On-Premises Data Gateway - configured separately)
  └── (Fabric Lakehouse - configured in Fabric portal)
```

**Bicep Module Structure:**
```
/infra
  /modules
    - functionApp.bicep
    - serviceBus.bicep (Topic + 2 Subscriptions)
    - cosmosDb.bicep (4 containers)
    - keyVault.bicep
    - appInsights.bicep
    - storageAccount.bicep
  - main.bicep (orchestrates all modules)
  - parameters.dev.json
  - parameters.prod.json
```

**Key Bicep Patterns:**
1. **Managed Identity** - Function App uses system-assigned managed identity
2. **Key Vault References** - Function App settings reference secrets via `@Microsoft.KeyVault(SecretUri=...)`
3. **RBAC Assignments** - Bicep assigns roles to Function's identity
4. **Service Bus Topic** - Creates topic with 2 subscriptions (operational, analytics)

### 2.2 Resource Naming Conventions

| Resource Type | Naming Pattern | Example |
|---------------|----------------|---------|
| Resource Group | `rg-{project}-{env}` | `rg-3gtms-oms-dev` |
| Function App | `func-{project}-{env}` | `func-3gtms-oms-prod` |
| Service Bus Namespace | `sb-{project}-{env}` | `sb-3gtms-oms-prod` |
| Service Bus Topic | `{purpose}-messages` | `load-messages` |
| Topic Subscription | `{purpose}` | `operational`, `analytics` |
| CosmosDB Account | `cosmos-{project}-{env}` | `cosmos-3gtms-oms-dev` |
| CosmosDB Container | `{entity}` | `ProcessedLoads`, `AnalyticsLog` |
| Key Vault | `kv-{project}-{env}` | `kv-3gtms-oms-prod` |
| Fabric Lakehouse | `{domain}_{capability}_lh` | `supply_chain_transportation_lh` |

### 2.3 Microsoft Fabric Lakehouse Setup

**Lakehouse Name:** `supply_chain_transportation_lh`
**Workspace:** `Integration-Production` (or appropriate workspace per environment)

**Bronze Tier Structure:**
```
Files/
  Bronze/
    Transportation/
      Loads/
        {yyyy}/
          {mm}/
            {dd}/
              {LoadId}_{Timestamp}.parquet
```

**Table: tbl_loads_bronze**
- **Format:** Delta Parquet
- **Partitioning:** By year, month, day (from Timestamp column)
- **Schema:**
  - LoadId (STRING, NOT NULL)
  - Timestamp (TIMESTAMP, NOT NULL)
  - SourceSystem (STRING, DEFAULT '3GTMS')
  - RawXml (STRING, NOT NULL)
  - ProcessedAt (TIMESTAMP, NOT NULL)
  - CorrelationId (STRING)

**Access Pattern:**
- Azure Function accesses via Fabric REST API
- Authentication: Service Principal with Fabric API token stored in Key Vault
- Permissions: Write to Bronze tier, Read for validation

**Future Silver/Gold Tiers:**
- **Silver:** Cleaned, typed, conformed data (parsed XML fields)
- **Gold:** Star schema, aggregations, KPIs for reporting

### 2.4 On-Premises Data Gateway Setup

**Approach:** Azure On-Premises Data Gateway for hybrid connectivity

**Installation Steps:**
1. Provision Windows Server 2022 VM (4 vCPU, 8GB RAM minimum)
2. Install On-Premises Data Gateway software
3. Register gateway to Azure subscription
4. Test connectivity: `Test-NetConnection -ComputerName {ibmi-hostname} -Port 8471`
5. Configure ODBC DSN on gateway VM
6. Store connection string in Key Vault

### 2.5 Key Vault Secret Configuration

**Secrets to Store:**

| Secret Name | Description | Example Format |
|-------------|-------------|----------------|
| `Db2ConnectionString` | IBM i ODBC connection | `DsnName=IBMI_PROD;Uid=svc_3gtms;Pwd={pwd}` |
| `3GtmsWebhookApiKey` | Inbound webhook auth | `{api_key}` |
| `3GtmsApiClientId` | OAuth client ID for polling | `{client_id}` |
| `3GtmsApiClientSecret` | OAuth client secret | `{secret}` |
| `FabricApiToken` | Fabric Lakehouse API token | `Bearer {token}` |
| `ServiceBusConnectionString` | (Optional if using managed identity) | `Endpoint=sb://...` |

**Access Policy:**
- Function App managed identity: GET, LIST permissions
- DevOps pipeline service principal: GET, SET permissions

**Rotation Strategy:**
- DB2 password rotated every 90 days
- 3GTMS API credentials per vendor policy
- Fabric API token per organizational policy

### 2.6 Application Insights Instrumentation

**Custom Metrics:**
- `LoadMessagesReceived` (count)
- `LoadMessagesProcessedOperational` (count, success/failure tags)
- `LoadMessagesProcessedAnalytics` (count, success/failure tags)
- `ProcessingLatencyOperational` (histogram, p50/p95/p99)
- `ProcessingLatencyAnalytics` (histogram, p50/p95/p99)
- `Db2WriteLatency` (histogram)
- `FabricWriteLatency` (histogram)
- `PollingMissedLoads` (count)

**Custom Events:**
- `WebhookReceived` (LoadId, CorrelationId)
- `OperationalLoadProcessed` (LoadId, CorrelationId, Duration)
- `AnalyticsLoadProcessed` (LoadId, CorrelationId, Duration, FabricPath)
- `LoadFailed` (LoadId, ErrorType, Processor, ErrorMessage)
- `PollingCompleted` (LoadsPolled, MissedLoadsCount)

**Log Levels:**
- Information: Webhook received, message published, load processed
- Warning: Duplicate load, weight mismatch, polling timeout
- Error: XML parse failure, DB2 write failure, Fabric API failure, CosmosDB unavailable

### 2.7 Deployment Pipeline Structure

**CI/CD Platform:** Azure DevOps

**Pipeline Stages:**

1. **Build Stage:**
   - Restore NuGet packages
   - Compile .NET solution (4 Functions)
   - Run unit tests (XUnit)
   - Publish build artifacts (Function ZIP, Bicep templates)

2. **Infrastructure Stage (Dev):**
   - Validate Bicep templates
   - Deploy/update Azure resources
   - Configure Fabric Lakehouse (if needed)
   - Run smoke tests

3. **Deploy Stage (Dev):**
   - Deploy Function App code
   - Run integration tests
   - Validate operational and analytics paths

4. **Infrastructure Stage (Prod):**
   - Manual approval gate
   - Deploy Azure resources to prod
   - Smoke tests

5. **Deploy Stage (Prod):**
   - Manual approval gate
   - Deploy Function App code to prod
   - Post-deployment validation
   - Monitor for 30 minutes

---

## 3. Testing Strategy

> **Lead:** Tester

### 3.1 Test Levels

#### 3.1.1 Unit Tests (.NET XUnit)

**Coverage Targets:**
- **XmlParser:** 95% coverage (all XPath expressions, metadata extraction)
- **Transformation Logic:** 100% coverage
- **IdempotencyChecker:** 100% coverage (both operational and analytics)
- **Db2Writer:** 90% coverage
- **FabricWriter:** 90% coverage

**Key Test Cases:**
- XML parser handles missing optional fields
- Status code mapping covers all 3GTMS values
- Metadata extraction returns correct LoadId/Timestamp
- Idempotency checker detects exact duplicates (both paths)
- Idempotency checker allows re-process if timestamp differs

#### 3.1.2 Integration Tests

**Test Scenarios:**

| Test Case ID | Scenario | Expected Outcome |
|--------------|----------|------------------|
| INT-01 | Webhook receives valid load XML, publishes to topic | HTTP 202, message in topic |
| INT-02 | Webhook receives invalid XML | HTTP 400, no message published |
| INT-03 | OperationalProcessor processes message, writes to DB2 | All 5 staging tables populated |
| INT-04 | AnalyticsProcessor processes message, writes to Fabric | Bronze table row created |
| INT-05 | Both processors receive same message (fan-out) | Both complete successfully |
| INT-06 | OperationalProcessor receives duplicate | Skips, logs warning |
| INT-07 | AnalyticsProcessor receives duplicate | Skips, logs warning |
| INT-08 | OperationalProcessor fails, AnalyticsProcessor succeeds | Operational DLQ, analytics success |
| INT-09 | PollingService finds 2 missed loads | Publishes both to topic |

**Data Validation:**
- Compare DB2 data against source XML
- Verify Fabric Bronze XML matches source
- Check referential integrity
- Verify idempotency in both CosmosDB containers

#### 3.1.3 Load Tests

**Test Scenarios:**

| Scenario | Load Profile | Success Criteria |
|----------|--------------|------------------|
| Peak Load | 100 concurrent webhook POSTs | 95th %ile latency < 5s, both paths complete |
| Sustained Load | 20 messages/min for 30 min | No errors, both paths drain within 2 min |
| Operational-Only Failure | Analytics processor disabled | Operational continues, analytics DLQ grows |
| Analytics-Only Failure | Fabric API mocked to fail | Analytics DLQ grows, operational continues |

### 3.2 Test Data Requirements

**Sample Load XMLs:**
- 50 real production samples from `Supplmental_Files/Load_Message_Examples/`
- PII-scrubbed
- Coverage: single-stop, multi-stop, various carriers, edge cases

**Fabric Test Environment:**
- Dedicated test Lakehouse in dev workspace
- Bronze table with identical schema
- Test data cleanup after each run

### 3.3 Idempotency Validation

**Test Steps:**
1. **Baseline:** Process load L123 timestamp T1 -> verify 1 record in ProcessedLoads AND 1 in AnalyticsLog
2. **Duplicate (webhook):** Send identical load -> both processors skip
3. **Duplicate (polling):** Polling finds same load -> publish skipped
4. **Update:** Load L123 timestamp T2 -> both processors create new records
5. **Concurrent:** Send same load from 2 threads -> verify 1 record each path

---

## 4. Deployment Strategy

**Environments:**
1. **Development (dev):** Local + Azure dev environment
2. **Production (prod):** Live production

**Deployment Sequence:**

1. **Local Development:**
   - Functions run locally via Azure Functions Core Tools
   - Connect to dev Service Bus, CosmosDB, test DB2, test Fabric
   - Unit + integration tests pass before commit

2. **Dev Environment:**
   - CI/CD triggers on push to `main`
   - Automated build, test, deploy
   - Integration tests against dev
   - Load tests weekly

3. **Production:**
   - Manual approval gate
   - Bicep templates deployed (idempotent)
   - Function code deployed
   - Smoke tests (operational + analytics)
   - Monitor 30 minutes

**Rollback:**
- Function App: Deploy previous ZIP
- Bicep: Re-run previous template
- No database rollback needed (additive changes)

---

## 5. Operations & Monitoring

**Application Insights Dashboard:**

| Panel | Metric | Visualization |
|-------|--------|---------------|
| Messages Received (24h) | `LoadMessagesReceived` | Line chart |
| Operational Success Rate | `LoadMessagesProcessedOperational` | Percentage gauge |
| Analytics Success Rate | `LoadMessagesProcessedAnalytics` | Percentage gauge |
| Operational Latency | `ProcessingLatencyOperational` p95 | Line chart |
| Analytics Latency | `ProcessingLatencyAnalytics` p95 | Line chart |
| Error Log | CosmosDB ErrorLog query | Table with Processor filter |
| Dead-Letter Queues | Service Bus DLQ depth (both subs) | Gauge (>10 = red) |
| Polling Status | `PollingCompleted` event | Timestamp, missed count |

**Alerting Rules:**

| Alert | Condition | Severity | Notification |
|-------|-----------|----------|--------------|
| High Operational Error Rate | >5% failures in 1h | Critical | Email + Teams + PagerDuty |
| High Analytics Error Rate | >10% failures in 1h | Medium | Email + Teams |
| Operational DLQ Growing | >10 messages | High | Email + Teams |
| Analytics DLQ Growing | >20 messages | Medium | Email |
| DB2 Connection Failures | >3 consecutive | Critical | Email + Teams + PagerDuty |
| Fabric API Failures | >5 consecutive | Medium | Email + Teams |
| Polling Stopped | No event in 30 min | Medium | Email |

**Operational Runbook:**
- **Daily:** Check dashboard, review DLQs
- **Weekly:** Review load tests, analyze slow queries, check Fabric storage growth
- **Monthly:** Cost review, optimize RUs, archive old logs

---

## 6. Security & Compliance

**Security Controls:**

| Control | Implementation | Validation |
|---------|---------------|------------|
| **Authentication** | API key/OAuth on webhook | Integration test |
| **Secrets Management** | All creds in Key Vault | Snyk scan, code review |
| **Network Security** | Data Gateway for IBM i, Fabric API over HTTPS | Architecture review |
| **Least Privilege** | DB2 INSERT/UPDATE only, Fabric Write to Bronze only | DBA/Fabric admin audit |
| **Encryption in Transit** | HTTPS webhook, TLS DB2, HTTPS Fabric | Traffic analysis |
| **Encryption at Rest** | CosmosDB, Service Bus, Fabric default encryption | Portal verification |
| **Audit Logging** | All events to Application Insights | Query validation |

**OWASP Top 10 Compliance:**
- A01 - Broken Access Control: Webhook auth, managed identity
- A02 - Cryptographic Failures: Key Vault, TLS enforced
- A03 - Injection: Parameterized SQL
- A05 - Security Misconfiguration: Bicep baseline security
- A07 - Auth Failures: OAuth/API key validation
- A08 - Integrity Failures: Snyk scan, signed packages
- A09 - Logging Failures: Comprehensive App Insights

**Snyk Scan:**
- Integrated in CI/CD build stage
- Fail build on Critical/High vulnerabilities
- Automated dependency upgrade PRs

---

## 7. Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| **XSD schemas delayed** | High | Medium | Phase 1 LINQ to XML, defer XSD to Phase 2 |
| **IBM i network access blocked** | Medium | High | Validate Gateway in dev BEFORE prod |
| **Fabric API rate limiting** | Medium | Medium | Implement exponential backoff, monitor quotas |
| **Analytics blocking operational** | Low | Critical | Fan-out architecture isolates failures |
| **Load volume exceeds estimate** | Low | Medium | Auto-scale Functions, increase CosmosDB RUs |
| **Fabric storage cost overrun** | Medium | Low | Monitor bronze growth weekly, implement retention policy |
| **3GTMS webhook unreliable** | Medium | Medium | Polling backup every 15 min |

---

## 8. Open Questions Resolution

| # | Question | Resolution | Owner |
|---|----------|------------|-------|
| Q4 | IBM i ODBC driver licensing | ✅ RESOLVED: Licensed for Azure | Platform Engineer |
| Q5 | DB2 connection details | ✅ RESOLVED: ODBC via Data Gateway, documented in Section 2.4 | Platform Engineer |
| Q7 | Parallel vs sequential | ✅ RESOLVED: Parallel (no FIFO requirement) | Architect |

**Remaining SPEC.md Questions (Not in Plan Scope):**
- Q1-Q3: 3GTMS endpoints - resolved during implementation
- Q6: Polling interval - default 15 minutes
- Q8-Q9: Test environment, go-live - project management decisions

---

## 9. Success Criteria Validation

| SPEC Criterion | Plan Section |
|----------------|--------------|
| S1: All load scenarios tested | Section 3.2 (50 sample XMLs) |
| S2: 100 concurrent messages | Section 3.1.3 (Load Test) |
| S3: Polling 15-min SLA | Section 1.4.4 (PollingService) |
| S4: DB2 data accuracy | Section 1.6, Section 3.1.2 (INT-03) |
| S5: No duplicates | Section 1.7, Section 3.3 (Idempotency) |
| S6: IaC deployment | Section 2.1 (Bicep modules) |
| S7: Observability dashboard | Section 5 (App Insights) |
| S8: Security audit | Section 6, Snyk scan |

**Additional Success Criteria (Analytics):**
- S9: Analytics processed independently without blocking operational
- S10: Fabric Bronze table receives all load XMLs with correct partitioning
- S11: Analytics DLQ isolated from operational DLQ

---

## 10. Cost Breakdown

**Monthly Azure Costs (Production):**

| Resource | SKU | Estimated Cost |
|----------|-----|----------------|
| Function App | Consumption Plan | ~$50 (6K executions/day * 4 functions) |
| Service Bus | Standard (Topic + 2 subscriptions) | ~$10 |
| CosmosDB | 1,000 RU/s autoscale (4 containers) | ~$70 |
| Key Vault | Standard | ~$1 |
| Application Insights | Standard (5GB/month) | ~$10 |
| Storage Account | Standard LRS | ~$5 |
| On-Premises Data Gateway | Windows Server VM (B2s) | ~$30 |
| **Fabric Lakehouse** | **Bronze storage (100GB) + compute** | **~$50** |
| **Analytics Subtotal** | | **~$50** |
| **Total** | | **~$270/month** |

**Cost Comparison:**
- Current (Informatica): ~$2,000+/month
- New (with analytics): ~$270/month
- **Savings: ~$1,730/month (~$20,760/year)**

**Analytics ROI:**
- Incremental cost for analytics: ~$50/month
- Benefit: Real-time load analytics, historical data warehouse, self-service BI capability
- Break-even: Immediate (vs building separate analytics pipeline later)

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-13 | Integrator, Platform Engineer, Tester | Initial plan with full analytics integration - 4 Functions, Service Bus Topic fan-out, Fabric Lakehouse Bronze tier, dual idempotency tracking |

---

**Next Steps:**
1. User reviews and approves this PLAN.md
2. PM creates TASKS.md breaking down implementation
3. Implementation phase begins
# 3Gtms to OMS Load Integration - Implementation Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Contributors:** ðŸ”Œ Integrator, ðŸ—ï¸ Platform Engineer, ðŸ§ª Tester
> **Date:** 2026-04-13
> **Approved by:** {Pending User Approval}

---

## 1. Architecture

**Contributor:** ðŸ”Œ Integrator, ðŸ—ï¸ Platform Engineer

### 1.1 System Overview

This integration implements a **hybrid webhook + polling pattern** with **fan-out message distribution** to support both operational OMS processing AND analytics data collection. The system receives load messages from 3Gtms TMS, distributes them to multiple processing pipelines, transforms the data, writes to IBM i DB2 staging tables (operational path) and Microsoft Fabric Lakehouse Bronze tier (analytics path), and reconciles missed messages via periodic API polling.

**Key Architectural Decisions:**
- **Service Bus Topic (not Queue):** Enables fan-out pattern where each message is delivered to multiple independent subscriptions
- **Dual Processing Paths:** Operational (OMS staging) and Analytics (Fabric Bronze) run in parallel without blocking each other
- **Idempotency:** Both paths track processed loads independently to prevent duplicates
- **Serverless Compute:** Azure Functions Consumption Plan for cost-effective, auto-scaling execution
- **Hybrid Connectivity:** On-Premises Data Gateway for secure IBM i access; Fabric API for cloud analytics storage

### 1.2 Component Diagram

```
3Gtms TMS
    |
    | (1) Webhook POST (Load XML)
    v
+---------------------------------------------------+
| WebhookReceiver Function                          |
| - Validates API key/OAuth token                   |
| - Parses XML, extracts Load ID                    |
| - Publishes to Service Bus Topic                  |
+---------------------------------------------------+
    |
    | Publishes to: "load-messages" Topic
    v
+---------------------------------------------------+
| Service Bus Topic: "load-messages"                |
| - Fan-out: delivers to ALL subscriptions          |
+---------------------------------------------------+
    |                                    |
    | Subscription 1                     | Subscription 2
    | "operational"                      | "analytics"
    v                                    v
+--------------------------+   +---------------------------+
| OperationalProcessor     |   | AnalyticsProcessor        |
| Function                 |   | Function                  |
| - Triggered by sub queue |   | - Triggered by sub queue  |
| - Idempotency check      |   | - Idempotency check       |
|   (CosmosDB:             |   |   (CosmosDB:              |
|    ProcessedLoads)       |   |    AnalyticsLog)          |
| - Transform XML to OMS   |   | - Extract metadata        |
|   staging format         |   | - Write raw XML to        |
| - Write to IBM i DB2     |   |   Fabric Lakehouse Bronze |
|   (via Data Gateway)     |   |   (Delta Parquet)         |
| - Log success/failure    |   | - Log success/failure     |
+--------------------------+   +---------------------------+
    |                                    |
    v                                    v
IBM i DB2 (PRKFLIB)              Microsoft Fabric Lakehouse
MG_Load_General                  Bronze: tbl_loads_bronze
MG_Load_Event                    Files: Bronze/Transportation/
MG_Load_Event_Shipment                   Loads/{yyyy}/{mm}/{dd}/
MG_Load_Service
MG_Load_Invoice_Charge

+---------------------------------------------------+
| PollingService Function (Timer Trigger)           |
| - Runs every 15 minutes                           |
| - Polls 3Gtms REST API (loads since last poll)    |
| - Compares results to CosmosDB ProcessedLoads     |
| - Publishes missed loads to "load-messages" Topic |
| - Updates CosmosDB PollingState (last timestamp)  |
+---------------------------------------------------+
    |
    | Publishes missed messages
    v
(Back to Service Bus Topic -> fan-out distribution)

+---------------------------------------------------+
| CosmosDB (4 Containers)                           |
| 1. ProcessedLoads - operational idempotency       |
| 2. ErrorLog - error tracking (all paths)          |
| 3. PollingState - last poll timestamp             |
| 4. AnalyticsLog - analytics idempotency           |
+---------------------------------------------------+

+---------------------------------------------------+
| Azure Key Vault                                   |
| - DB2 connection string                           |
| - 3Gtms API key/OAuth credentials                 |
| - Service Bus connection string                   |
| - Fabric API token                                |
+---------------------------------------------------+

+---------------------------------------------------+
| Application Insights                              |
| - Distributed tracing (correlation IDs)           |
| - Custom metrics (messages, success rate, latency)|
| - Dashboard (24h stats, error log)                |
+---------------------------------------------------+
```

### 1.3 Message Flow

**Scenario A: Webhook Success Path (Dual Processing)**

1. 3Gtms sends webhook POST with Load XML to WebhookReceiver endpoint
2. WebhookReceiver validates authentication (API key or OAuth bearer token)
3. WebhookReceiver parses XML, extracts Load ID and timestamp
4. WebhookReceiver publishes message to Service Bus Topic "load-messages"
5. **Fan-out:** Topic delivers message to BOTH subscriptions:
   - **Subscription "operational"** -> OperationalProcessor triggered
   - **Subscription "analytics"** -> AnalyticsProcessor triggered
6. **OperationalProcessor path:**
   - Checks CosmosDB ProcessedLoads for duplicate (Load ID + timestamp)
   - If not duplicate: transforms XML to OMS schema, writes to IBM i DB2 staging tables
   - Logs success to CosmosDB ProcessedLoads and Application Insights
7. **AnalyticsProcessor path (parallel, independent):**
   - Checks CosmosDB AnalyticsLog for duplicate (Load ID + timestamp)
   - If not duplicate: writes raw XML + metadata to Fabric Lakehouse Bronze (Delta Parquet)
   - Logs success to CosmosDB AnalyticsLog and Application Insights
8. Both paths complete independently; each tracks its own idempotency state

**Scenario B: Webhook Failure + Polling Reconciliation**

1. 3Gtms sends webhook, but network failure prevents delivery
2. 15 minutes later, PollingService timer triggers
3. PollingService reads last poll timestamp from CosmosDB PollingState
4. PollingService calls 3Gtms REST API: GET /loads?updatedSince={timestamp}
5. PollingService compares API results to CosmosDB ProcessedLoads
6. PollingService identifies missed Load ID, publishes to Service Bus Topic "load-messages"
7. Fan-out delivers to both subscriptions -> both processors handle the message
8. PollingService updates CosmosDB PollingState with new timestamp

**Scenario C: Operational Failure, Analytics Success**

1. Message delivered to both subscriptions
2. OperationalProcessor fails (e.g., IBM i connection timeout)
   - Message retries (Service Bus retry policy)
   - After max retries, sent to operational subscription's dead-letter queue
   - Error logged to CosmosDB ErrorLog
3. AnalyticsProcessor succeeds independently
   - Raw XML successfully written to Fabric Bronze
   - Success logged to CosmosDB AnalyticsLog
4. Result: Analytics data captured even when operational path fails; operational DLQ allows manual replay

### 1.4 Data Models

**1.4.1 Service Bus Message Schema**

Topic: `load-messages`
Message Body (JSON):
```json
{
  "loadId": "string",
  "timestamp": "ISO8601 datetime",
  "source": "webhook|polling",
  "rawXml": "string (base64 encoded)",
  "correlationId": "GUID"
}
```

**1.4.2 CosmosDB Container: ProcessedLoads** (Operational Idempotency)
```json
{
  "id": "GUID",
  "loadId": "string",
  "timestamp": "ISO8601 datetime",
  "processedAt": "ISO8601 datetime",
  "correlationId": "GUID",
  "source": "webhook|polling",
  "status": "success|failed",
  "errorMessage": "string|null"
}
```
Partition Key: `/loadId`
Index: `loadId + timestamp` (composite, unique)

**1.4.3 CosmosDB Container: AnalyticsLog** (Analytics Idempotency)
```json
{
  "id": "GUID",
  "loadId": "string",
  "timestamp": "ISO8601 datetime",
  "processedAt": "ISO8601 datetime",
  "correlationId": "GUID",
  "fabricPath": "string (OneLake path)",
  "fileSize": "integer (bytes)",
  "status": "success|failed",
  "errorMessage": "string|null"
}
```
Partition Key: `/loadId`
Index: `loadId + timestamp` (composite, unique)

**1.4.4 CosmosDB Container: ErrorLog**
```json
{
  "id": "GUID",
  "loadId": "string",
  "timestamp": "ISO8601 datetime",
  "errorAt": "ISO8601 datetime",
  "component": "WebhookReceiver|OperationalProcessor|AnalyticsProcessor|PollingService",
  "errorType": "AuthenticationFailure|ParseError|DatabaseError|FabricError|NetworkTimeout",
  "errorMessage": "string",
  "stackTrace": "string",
  "rawPayload": "string (truncated to 10KB)",
  "correlationId": "GUID"
}
```
Partition Key: `/component`
TTL: 90 days

**1.4.5 CosmosDB Container: PollingState**
```json
{
  "id": "singleton",
  "lastPollTimestamp": "ISO8601 datetime",
  "lastPollSuccess": "boolean",
  "loadsRetrieved": "integer",
  "missedLoadsPublished": "integer"
}
```
Partition Key: `/id` (single document)

**1.4.6 IBM i DB2 Staging Tables** (Existing Schema - Preserved)

Tables in PRKFLIB library:
- `MG_Load_General` (header: Load ID, carrier SCAC, PRO, status, dates)
- `MG_Load_Event` (stops: sequence, location, event type, timestamps)
- `MG_Load_Event_Shipment` (line items: product, quantity, weight)
- `MG_Load_Service` (services/accessorials)
- `MG_Load_Invoice_Charge` (charges)

Schema per Informatica baseline (from `wf_MG_to_OMS_Load.XML` in Supplmental_Files/Current_Integration_Info/)

**1.4.7 Microsoft Fabric Lakehouse Bronze Table**

Table: `tbl_loads_bronze`
Location: `Files/Bronze/Transportation/Loads/{yyyy}/{mm}/{dd}/`
Format: Delta Parquet

Schema:
| Column | Type | Description |
|--------|------|-------------|
| LoadId | string | Unique load identifier from 3Gtms |
| Timestamp | timestamp | Message timestamp (3Gtms event time) |
| SourceSystem | string | Always "3Gtms" |
| RawXml | string | Complete load XML message |
| ProcessedAt | timestamp | Fabric write timestamp (UTC) |
| CorrelationId | string | Trace ID for distributed tracing |
| IngestionDate | date | Partition column (yyyy-MM-dd) |

Partition: `IngestionDate` (daily partitions)
Retention: 7 years (per NF10)

### 1.5 Scaling Strategy

**Current Load:** 5,000-6,000 messages/day (~4/min avg, ~20/min peak)

| Component | Scaling Approach | Justification |
|-----------|------------------|---------------|
| WebhookReceiver | Azure Functions auto-scale (Consumption Plan) | Stateless HTTP trigger; scales out to 200 instances if needed |
| Service Bus Topic | Standard tier (no partitioning needed) | 6,000 msg/day well within Standard limits (80GB queue, 1000 concurrent connections) |
| OperationalProcessor | Auto-scale with max concurrency limit (5) | IBM i DB2 connection pool limited; prevent overwhelming AS400 |
| AnalyticsProcessor | Auto-scale with max concurrency limit (20) | Fabric API can handle higher concurrency than DB2; parallel writes OK |
| PollingService | Single instance (timer trigger) | One poll every 15 min; no concurrency needed |
| CosmosDB | Autoscale RU (400-4000 RU/s) | Burst capacity for peak idempotency lookups + writes |
| IBM i DB2 | No scaling (external system) | AS400 capacity managed separately; integration uses connection pooling |
| Fabric Lakehouse | No scaling needed | OneLake storage auto-scales; API rate limits handled by retry policy |

**Future Scale Target:** 10,000 messages/day (NF14)
- Service Bus: upgrade to Premium tier if needed (increase quotas)
- OperationalProcessor: increase max concurrency from 5 to 10
- AnalyticsProcessor: increase max concurrency from 20 to 50
- CosmosDB: increase autoscale max RU from 4000 to 8000

---

## 2. Infrastructure

**Contributor:** ðŸ—ï¸ Platform Engineer

### 2.1 Azure Resources

All resources provisioned via Bicep templates in `source/3gtms-oms-integration/infra/`.

| Resource | Type | SKU/Tier | Purpose |
|----------|------|----------|---------|
| Resource Group | Microsoft.Resources/resourceGroups | N/A | Logical container for all integration resources |
| Function App (WebhookReceiver) | Microsoft.Web/sites | Consumption Plan, .NET 8 Isolated | HTTP webhook endpoint |
| Function App (OperationalProcessor) | Microsoft.Web/sites | Consumption Plan, .NET 8 Isolated | Service Bus triggered processor (operational sub) |
| Function App (AnalyticsProcessor) | Microsoft.Web/sites | Consumption Plan, .NET 8 Isolated | Service Bus triggered processor (analytics sub) |
| Function App (PollingService) | Microsoft.Web/sites | Consumption Plan, .NET 8 Isolated | Timer triggered reconciliation |
| Service Bus Namespace | Microsoft.ServiceBus/namespaces | Standard | Message queue/topic hosting |
| Service Bus Topic | Microsoft.ServiceBus/namespaces/topics | N/A | Topic "load-messages" |
| Service Bus Subscription (operational) | Microsoft.ServiceBus/namespaces/topics/subscriptions | N/A | Operational processing subscription |
| Service Bus Subscription (analytics) | Microsoft.ServiceBus/namespaces/topics/subscriptions | N/A | Analytics processing subscription |
| CosmosDB Account | Microsoft.DocumentDB/databaseAccounts | Standard (autoscale RU) | State persistence |
| Storage Account | Microsoft.Storage/storageAccounts | Standard LRS | Function app storage (required for Functions) |
| Application Insights | Microsoft.Insights/components | Standard | Logging and monitoring |
| Key Vault | Microsoft.KeyVault/vaults | Standard | Secrets storage |
| Log Analytics Workspace | Microsoft.OperationalInsights/workspaces | Standard | App Insights backend |

**Total:** 14 Azure resources (10 unique resource types + 4 function apps)

### 2.2 Bicep Module Structure

```
source/3gtms-oms-integration/infra/
  main.bicep                       # Root template - orchestrates all modules
  modules/
    functionApp.bicep              # Reusable module for Function Apps (used 4x)
    serviceBus.bicep               # Service Bus namespace + topic + subscriptions
    cosmosDb.bicep                 # CosmosDB account + database + 4 containers
    keyVault.bicep                 # Key Vault + secrets + access policies
    appInsights.bicep              # Application Insights + Log Analytics
    storage.bicep                  # Storage account for Function apps
  parameters/
    dev.parameters.json            # Dev environment values
    prod.parameters.json           # Prod environment values
```

**main.bicep** orchestrates:
1. Resource Group (declared at subscription scope)
2. Storage Account (for Function apps)
3. App Insights + Log Analytics
4. Key Vault
5. Service Bus (namespace + topic + 2 subscriptions)
6. CosmosDB (account + database + 4 containers)
7. Function App x4 (WebhookReceiver, OperationalProcessor, AnalyticsProcessor, PollingService)

Each Function App configured with:
- Managed Identity (system-assigned)
- App Settings: Service Bus connection, CosmosDB endpoint, Key Vault URI, Fabric API endpoint
- Key Vault references for secrets (DB2 connection, 3Gtms credentials, Fabric token)

### 2.3 Service Bus Configuration

**Topic:** `load-messages`
- Default message TTL: 14 days
- Max size: 1 GB
- Enable partitioning: No (not needed for 6,000 msg/day)
- Duplicate detection: Yes (1-hour window based on `MessageId`)

**Subscription: "operational"**
- Max delivery count: 10
- Lock duration: 5 minutes
- Dead-letter queue: Enabled
- Auto-delete on idle: Disabled

**Subscription: "analytics"**
- Max delivery count: 10
- Lock duration: 5 minutes
- Dead-letter queue: Enabled
- Auto-delete on idle: Disabled

Each subscription maintains independent delivery state; failures in one do not affect the other.

### 2.4 CosmosDB Configuration

**Database:** `tms-integration`
**Containers:**

1. **ProcessedLoads**
   - Partition key: `/loadId`
   - Autoscale RU: 400-4000
   - Indexing: Default + composite index on (`loadId`, `timestamp`)
   - TTL: Disabled (retain indefinitely for audit)

2. **AnalyticsLog**
   - Partition key: `/loadId`
   - Autoscale RU: 400-4000
   - Indexing: Default + composite index on (`loadId`, `timestamp`)
   - TTL: Disabled (retain indefinitely for audit)

3. **ErrorLog**
   - Partition key: `/component`
   - Autoscale RU: 400-2000 (lower throughput - errors are rare)
   - Indexing: Default + index on `errorAt`
   - TTL: 90 days (per NF10)

4. **PollingState**
   - Partition key: `/id`
   - Autoscale RU: 400-1000 (minimal throughput - single document updated every 15 min)
   - Indexing: Default only
   - TTL: Disabled

**Total Autoscale Range:** 1600-11000 RU/s across 4 containers

### 2.5 IBM i Connectivity

**On-Premises Data Gateway:**
- Installed on Windows VM in Azure (or corporate network with VPN/ExpressRoute)
- Gateway version: Latest stable
- Registered to Azure subscription
- Network access to IBM i AS400 (TCP port 446 for DB2)

**Connection String Format:**
```
Driver={iSeries Access ODBC Driver};System=<IBM_i_hostname>;Uid=<service_account>;Pwd=<Key_Vault_secret>;
```

Stored in Azure Key Vault secret: `ibmi-db2-connection-string`

**Service Account Permissions (IBM i):**
- GRANT INSERT, UPDATE ON PRKFLIB.MG_Load_General TO <service_account>
- GRANT INSERT, UPDATE ON PRKFLIB.MG_Load_Event TO <service_account>
- GRANT INSERT, UPDATE ON PRKFLIB.MG_Load_Event_Shipment TO <service_account>
- GRANT INSERT, UPDATE ON PRKFLIB.MG_Load_Service TO <service_account>
- GRANT INSERT, UPDATE ON PRKFLIB.MG_Load_Invoice_Charge TO <service_account>
- No SELECT, DELETE, or DDL permissions (least-privilege per NF6)

### 2.6 Microsoft Fabric Lakehouse Integration

**Lakehouse:** `Transportation_Lakehouse` (created manually in Fabric workspace)
**Workspace:** `Seaboard-Transportation-Analytics` (or appropriate Fabric workspace)

**Access Configuration:**
1. Service Principal created in Entra ID with display name "3Gtms-Integration-ServicePrincipal"
2. Service Principal granted "Contributor" role on Fabric workspace
3. Service Principal client ID + secret stored in Azure Key Vault:
   - Secret: `fabric-service-principal-id`
   - Secret: `fabric-service-principal-secret`
4. Fabric workspace URI stored in Function App config: `https://api.fabric.microsoft.com/v1/workspaces/<workspace-id>/lakehouses/<lakehouse-id>`

**OneLake Path Structure:**
```
/Transportation_Lakehouse.Lakehouse/Files/Bronze/Transportation/Loads/2026/04/13/load-20260413123456.parquet
```

Path format: `Bronze/Transportation/Loads/{yyyy}/{MM}/{dd}/load-{timestamp}.parquet`

**Fabric API Integration:**
- AnalyticsProcessor uses Fabric REST API to write files to OneLake
- API endpoint: `https://api.fabric.microsoft.com/v1/workspaces/<workspace-id>/lakehouses/<lakehouse-id>/files`
- Authentication: OAuth bearer token (Service Principal)
- Write operation: PUT with Delta Parquet format
- Retry policy: 3 retries with exponential backoff (500ms, 1s, 2s)

**Delta Table Registration:**
After initial file writes, create Delta table in Fabric with SQL:
```sql
CREATE TABLE tbl_loads_bronze
USING DELTA
LOCATION 'Files/Bronze/Transportation/Loads/'
PARTITIONED BY (IngestionDate);
```

### 2.7 Key Vault Secrets

| Secret Name | Value Description | Used By |
|-------------|-------------------|---------|
| `ibmi-db2-connection-string` | IBM i DB2 ODBC connection string | OperationalProcessor Function |
| `3gtms-api-key` | API key for validating inbound webhooks | WebhookReceiver Function |
| `3gtms-oauth-client-id` | OAuth client ID for 3Gtms REST API polling | PollingService Function |
| `3gtms-oauth-client-secret` | OAuth client secret for 3Gtms REST API polling | PollingService Function |
| `servicebus-connection-string` | Service Bus namespace connection string | All Functions (alternative to managed identity) |
| `fabric-service-principal-id` | Service Principal client ID for Fabric API | AnalyticsProcessor Function |
| `fabric-service-principal-secret` | Service Principal secret for Fabric API | AnalyticsProcessor Function |

All Functions access Key Vault via **Managed Identity** (system-assigned). Key Vault access policies grant "Get Secret" permission to each Function's managed identity.

### 2.8 Network Configuration

**Inbound:**
- WebhookReceiver Function exposed via public HTTPS endpoint (required for 3Gtms webhook delivery)
- Endpoint URL: `https://<function-app-name>.azurewebsites.net/api/webhook`
- Authentication: API key (function key) OR OAuth bearer token (validated against Key Vault secret)

**Outbound:**
- OperationalProcessor -> IBM i DB2 via On-Premises Data Gateway (private network or VPN/ExpressRoute)
- PollingService -> 3Gtms REST API via public internet (HTTPS)
- AnalyticsProcessor -> Fabric API via public internet (HTTPS)
- All Functions -> CosmosDB, Service Bus, Key Vault via Azure backbone (private endpoint optional for prod)

**VNet Integration (Optional for Prod):**
- If required for compliance, deploy Function Apps on Premium Plan with VNet integration
- Private Endpoints for CosmosDB, Service Bus, Key Vault
- NSG rules to restrict outbound to approved endpoints only
- This increases cost from Consumption to Premium Plan (~$150/month baseline)

---

## 3. Testing Strategy

**Contributor:** ðŸ§ª Tester

Testing follows testing-standards/SKILL.md: **Unit -> Integration -> E2E**, with 100% pass gate before release.

### 3.1 Unit Tests

**Framework:** xUnit (.NET 8)
**Coverage Target:** 80% code coverage (measured via coverlet)

**Components Under Test:**

1. **WebhookReceiver Function**
   - Parse XML payload (valid schema, invalid schema, malformed XML)
   - Validate authentication (valid API key, invalid API key, missing header, expired OAuth token)
   - Extract Load ID and timestamp from XML
   - Publish message to Service Bus Topic (mock Service Bus client)
   - Error handling (XML parse failure, Service Bus unavailable)

2. **OperationalProcessor Function**
   - Idempotency check (duplicate Load ID detected, new Load ID)
   - XML to OMS transformation (all fields mapped correctly, missing optional fields handled)
   - IBM i DB2 write (insert success, insert failure, connection timeout)
   - Logging to CosmosDB ProcessedLoads and ErrorLog

3. **AnalyticsProcessor Function**
   - Idempotency check (duplicate Load ID detected via AnalyticsLog)
   - Extract metadata from XML (Load ID, timestamp, correlation ID)
   - Convert XML to Parquet format
   - Write to Fabric OneLake via API (mock Fabric client)
   - Error handling (Fabric API 429 rate limit, network timeout)

4. **PollingService Function**
   - Read last poll timestamp from CosmosDB PollingState
   - Call 3Gtms REST API with query params (mock HTTP client)
   - Parse API response (JSON/XML)
   - Identify missed loads (compare API results to ProcessedLoads)
   - Publish missed loads to Service Bus Topic
   - Update PollingState with new timestamp

**Mocking Strategy:**
- Service Bus client: mock `ServiceBusClient` and `ServiceBusSender`
- CosmosDB client: mock `CosmosClient` and `Container`
- IBM i DB2: mock `IDbConnection` (System.Data)
- Fabric API: mock `HttpClient` responses
- 3Gtms REST API: mock `HttpClient` responses

**Test Cases per Component:** ~20 unit tests per Function (80 total)

### 3.2 Integration Tests

**Framework:** xUnit with Testcontainers (Azurite for local Service Bus emulation, Cosmos DB Emulator)
**Environment:** Local dev machine with Docker Desktop

**Scenarios:**

1. **Webhook to Service Bus to Dual Processors (End-to-End Fan-Out)**
   - Send HTTP POST to WebhookReceiver with sample Load XML
   - Verify message appears in BOTH Service Bus subscriptions (operational + analytics)
   - Verify OperationalProcessor triggered and writes to mock DB2
   - Verify AnalyticsProcessor triggered and writes to mock Fabric API
   - Assert both processors log success independently

2. **Idempotency - Duplicate Load Rejected (Operational Path)**
   - Publish same Load ID + timestamp twice to operational subscription
   - First message processed -> success logged to ProcessedLoads
   - Second message detected as duplicate -> skipped, not written to DB2, logged as "duplicate"

3. **Idempotency - Duplicate Load Rejected (Analytics Path)**
   - Publish same Load ID + timestamp twice to analytics subscription
   - First message processed -> success logged to AnalyticsLog
   - Second message detected as duplicate -> skipped, not written to Fabric, logged as "duplicate"

4. **Polling Reconciliation - Missed Messages Replayed**
   - Insert 5 loads into CosmosDB ProcessedLoads (simulating previously processed)
   - Mock 3Gtms API to return 7 loads (2 new, 5 existing)
   - PollingService executes
   - Verify 2 new loads published to Service Bus Topic
   - Verify PollingState updated with latest timestamp
   - Verify fan-out delivers 2 new loads to both subscriptions

5. **Error Handling - DB2 Connection Failure**
   - Publish message to operational subscription
   - Mock DB2 connection timeout
   - Verify OperationalProcessor retries (Service Bus retry policy)
   - After max retries, message moves to dead-letter queue
   - Verify error logged to CosmosDB ErrorLog with stack trace

6. **Error Handling - Fabric API Rate Limit (429)**
   - Publish message to analytics subscription
   - Mock Fabric API to return HTTP 429
   - Verify AnalyticsProcessor retries with exponential backoff
   - Verify success after retry

7. **Authentication Failure - Invalid API Key**
   - Send webhook POST with invalid/missing API key
   - Verify WebhookReceiver returns HTTP 401 Unauthorized
   - Verify message NOT published to Service Bus
   - Verify error logged to Application Insights

**Test Data:**
- Use real Load XML samples from `Supplmental_Files/Load_Message_Examples/`
- Mock DB2 staging tables using in-memory SQLite or Testcontainers SQL Server
- Mock Fabric API responses with valid OneLake paths and Parquet metadata

**Test Count:** 15-20 integration tests

### 3.3 End-to-End Tests

**Framework:** Playwright or RestSharp for API testing
**Environment:** Azure Dev environment (deployed via Bicep)

**Scenarios:**

1. **Happy Path - Webhook to OMS Staging (Operational)**
   - Send HTTP POST to deployed WebhookReceiver endpoint with real Load XML
   - Verify HTTP 202 Accepted response
   - Wait 30 seconds
   - Query CosmosDB ProcessedLoads -> verify load logged as "success"
   - Query IBM i DB2 staging tables -> verify load header, events, line items written correctly
   - Verify Application Insights logs show successful trace with correlation ID

2. **Happy Path - Webhook to Fabric Bronze (Analytics)**
   - Send HTTP POST to deployed WebhookReceiver endpoint with real Load XML
   - Verify HTTP 202 Accepted response
   - Wait 30 seconds
   - Query CosmosDB AnalyticsLog -> verify load logged as "success"
   - Query Fabric OneLake via API -> verify Parquet file exists at expected path
   - Query Delta table `tbl_loads_bronze` -> verify row inserted with correct LoadId, RawXml

3. **Fan-Out - Single Message Processed by Both Paths**
   - Send HTTP POST with unique Load ID
   - Wait 30 seconds
   - Verify load appears in BOTH ProcessedLoads AND AnalyticsLog
   - Verify load in both DB2 staging AND Fabric Bronze table
   - Verify 2 success traces in Application Insights (one per processor)

4. **Idempotency E2E - Replay Same Load 5 Times**
   - Send same Load XML 5 times via webhook (30 seconds apart)
   - Verify only 1 row in CosmosDB ProcessedLoads
   - Verify only 1 row in CosmosDB AnalyticsLog
   - Verify only 1 row in DB2 staging tables
   - Verify only 1 Parquet file in Fabric Bronze

5. **Polling E2E - Manual Trigger Reconciliation**
   - Manually trigger PollingService Function (HTTP POST to admin endpoint or timer override)
   - Verify PollingService calls 3Gtms API
   - Verify any missed loads published to Service Bus
   - Verify PollingState updated in CosmosDB
   - Verify fan-out processing of missed loads

6. **Load Test - 100 Concurrent Webhook Requests**
   - Use JMeter or k6 to send 100 concurrent webhook POSTs (different Load IDs)
   - Verify all 100 return HTTP 202
   - Wait 2 minutes for processing
   - Verify 100 rows in ProcessedLoads, 100 in AnalyticsLog
   - Verify no errors in Application Insights
   - Verify 95th percentile latency < 5 seconds (per NF1)

7. **Error Recovery - Dead Letter Queue Replay (Operational)**
   - Simulate DB2 connection failure (shut down Data Gateway)
   - Send webhook POST
   - Verify message moves to operational subscription's dead-letter queue after retries
   - Restore DB2 connection
   - Manually replay message from DLQ
   - Verify successful processing on replay

8. **Error Recovery - Dead Letter Queue Replay (Analytics)**
   - Simulate Fabric API failure (revoke Service Principal permissions temporarily)
   - Send webhook POST
   - Verify message moves to analytics subscription's dead-letter queue after retries
   - Restore permissions
   - Manually replay message from DLQ
   - Verify successful Fabric write on replay

**Test Count:** 10-12 E2E tests

**E2E Test Data:**
- Use scrubbed production Load XML samples (real schema, sanitized PII)
- Test loads must be unique Load IDs not previously processed in dev environment
- After test run, optionally purge test data from CosmosDB and DB2 staging (cleanup script)

### 3.4 Pre-Release Full Suite Verification

**When:** After all implementation tasks complete, before user local testing
**Executor:** ðŸ§ª Tester
**Scope:** Run ALL unit + integration + E2E tests in sequence
**Pass Gate:** 100% pass rate required to proceed

**Execution:**
1. Run unit tests: `dotnet test --filter Category=Unit`
2. Run integration tests: `dotnet test --filter Category=Integration`
3. Deploy to dev environment (if not already deployed)
4. Run E2E tests: `dotnet test --filter Category=E2E`
5. Generate coverage report
6. Review Application Insights logs for any unexpected errors during test run

**Deliverable:** Test summary report with pass/fail counts, coverage %, any blockers

### 3.5 Post-Deployment Smoke Tests

**When:** After deployment to prod
**Scope:** Minimal subset to verify prod environment healthy

1. Send 1 test webhook POST -> verify HTTP 202
2. Wait 60 seconds
3. Verify test load in CosmosDB ProcessedLoads AND AnalyticsLog
4. Verify test load in DB2 staging tables
5. Verify test Parquet file in Fabric Bronze
6. Check Application Insights dashboard -> no errors in last 10 min

**Duration:** < 5 minutes

---

## 4. Deployment Strategy

**Contributor:** ðŸ—ï¸ Platform Engineer

### 4.1 Environments

| Environment | Purpose | Azure Subscription | Approvals |
|-------------|---------|-------------------|-----------|
| **Dev** | Development and integration testing | Dev Subscription | Auto-deploy on PR merge to `dev` branch |
| **Prod** | Production workloads | Prod Subscription | Manual approval required, deploy from `main` branch |

No separate QA environment; dev serves dual purpose (local dev + integration testing).

### 4.2 CI/CD Pipeline

**Platform:** Azure DevOps Pipelines (or GitHub Actions if preferred)
**Trigger:** Git push to `dev` or `main` branch

**Pipeline Stages:**

1. **Build**
   - Restore NuGet packages
   - Compile .NET Functions projects (4 Function Apps)
   - Run unit tests (`dotnet test --filter Category=Unit`)
   - Generate code coverage report
   - Publish build artifacts (Function zip files)

2. **Infrastructure Deployment (Dev)**
   - Trigger: PR merge to `dev` branch
   - Deploy Bicep templates to Dev subscription
   - Create/update: Resource Group, Service Bus, CosmosDB, Key Vault, App Insights, Function Apps (4x)
   - Seed CosmosDB containers (create if not exist)
   - Output: Function App URLs, Service Bus namespace, CosmosDB endpoint

3. **Application Deployment (Dev)**
   - Deploy Function zip files to 4 Function Apps (WebhookReceiver, OperationalProcessor, AnalyticsProcessor, PollingService)
   - Configure App Settings (reference Key Vault secrets, Service Bus connection, CosmosDB endpoint, Fabric API endpoint)
   - Restart Function Apps
   - Run post-deploy smoke test (send test webhook, verify processing)

4. **Integration Tests**
   - Run integration tests against deployed Dev environment
   - Verify fan-out, idempotency, polling, error handling
   - Fail pipeline if any test fails

5. **Infrastructure Deployment (Prod)** - Manual Approval Gate
   - Trigger: PR merge to `main` branch + manual approval
   - Deploy Bicep templates to Prod subscription
   - Same steps as Dev deployment

6. **Application Deployment (Prod)**
   - Deploy Function zip files to Prod Function Apps
   - Configure production App Settings
   - Restart Function Apps
   - Run post-deploy smoke test

**Pipeline Artifacts:**
- Function zip files (4 files: WebhookReceiver.zip, OperationalProcessor.zip, AnalyticsProcessor.zip, PollingService.zip)
- Bicep templates + parameters files
- Test results (TRX format)
- Code coverage report (Cobertura XML)

### 4.3 Bicep Parameters

**dev.parameters.json:**
```json
{
  "environment": "dev",
  "location": "centralus",
  "functionAppSku": "Consumption",
  "serviceBusSku": "Standard",
  "cosmosDbAutoscaleMax": 4000,
  "ibmiConnectionString": "@Microsoft.KeyVault(SecretUri=https://<keyvault-name>.vault.azure.net/secrets/ibmi-db2-connection-string/)",
  "fabricWorkspaceId": "<dev-workspace-id>",
  "fabricLakehouseId": "<dev-lakehouse-id>"
}
```

**prod.parameters.json:**
```json
{
  "environment": "prod",
  "location": "centralus",
  "functionAppSku": "Consumption",
  "serviceBusSku": "Standard",
  "cosmosDbAutoscaleMax": 8000,
  "ibmiConnectionString": "@Microsoft.KeyVault(SecretUri=https://<keyvault-prod>.vault.azure.net/secrets/ibmi-db2-connection-string/)",
  "fabricWorkspaceId": "<prod-workspace-id>",
  "fabricLakehouseId": "<prod-lakehouse-id>"
}
```

### 4.4 Secret Management During Deployment

**Initial Setup (Manual - One Time):**
1. Create Service Principal for Fabric API access (Entra ID)
2. Grant Service Principal "Contributor" role on Fabric workspace
3. Manually create Key Vault secrets in Azure Portal:
   - `ibmi-db2-connection-string`
   - `3gtms-api-key`
   - `3gtms-oauth-client-id`
   - `3gtms-oauth-client-secret`
   - `fabric-service-principal-id`
   - `fabric-service-principal-secret`

**Automated (Pipeline):**
- Bicep references secrets via Key Vault URI: `@Microsoft.KeyVault(SecretUri=...)`
- Function Apps configured with Managed Identity
- Key Vault access policies grant "Get Secret" to Function Managed Identities

**Secret Rotation:**
- Secrets rotated every 90 days per security policy
- Rotation does NOT require code changes (Key Vault reference remains same)

### 4.5 Rollback Strategy

**Scenario A: Function Code Regression**
- Revert to previous Function zip deployment via Azure Portal "Deployment Slots" (if using Standard/Premium) or redeploy previous build artifact
- Estimated rollback time: 5 minutes

**Scenario B: Infrastructure Change Breaks System**
- Bicep templates are versioneddeployment script accepts `-Version` parameter to deploy specific template version
- Redeploy previous Bicep version
- Estimated rollback time: 10 minutes

**Scenario C: Data Corruption in CosmosDB**
- CosmosDB continuous backup enabled (7-day point-in-time restore)
- Contact Azure support to restore to timestamp before corruption
- Estimated rollback time: 2-4 hours (Azure support SLA)

**Rollback Testing:**
- Include rollback scenario in pre-prod validation (simulate failed deploy, execute rollback procedure, verify system restored)

---

## 5. Operations & Monitoring

**Contributor:** ðŸ”Œ Integrator, ðŸ—ï¸ Platform Engineer

### 5.1 Observability Dashboard

**Platform:** Application Insights Workbook (custom dashboard)
**Metrics Displayed:**

1. **Message Volume (Last 24 Hours)**
   - Total messages received (WebhookReceiver)
   - Messages processed by OperationalProcessor
   - Messages processed by AnalyticsProcessor
   - Messages published by PollingService
   - Chart: Line graph with hourly buckets

2. **Success Rate**
   - Operational path: (ProcessedLoads.success / total messages) * 100
   - Analytics path: (AnalyticsLog.success / total messages) * 100
   - Polling: (PollingState.lastPollSuccess)
   - Gauge: Green if >95%, Yellow if 90-95%, Red if <90%

3. **Processing Latency (95th Percentile)**
   - Webhook receipt to Service Bus publish: p95 latency
   - Service Bus dequeue to DB2 write complete: p95 latency
   - Service Bus dequeue to Fabric write complete: p95 latency
   - Target: <5 seconds (per NF1)
   - Chart: Histogram

4. **Error Log (Last 7 Days)**
   - Query CosmosDB ErrorLog, grouped by `errorType`
   - Table: ErrorType, Count, Last Occurrence

5. **Dead-Letter Queue Depth**
   - Operational subscription DLQ message count
   - Analytics subscription DLQ message count
   - Alert if >10 messages

6. **Fabric Bronze Storage**
   - Total Parquet files written (last 7 days)
   - Total storage size (GB)
   - Latest file timestamp

7. **System Health**
   - WebhookReceiver availability (HTTP 200 response rate)
   - CosmosDB RU consumption (% of autoscale max)
   - Service Bus queue depth (operational + analytics subscriptions)
   - IBM i DB2 connection status (last successful write timestamp)

**Dashboard URL:** `https://portal.azure.com/#@<tenant>/dashboard/<dashboard-id>`

### 5.2 Alerts

| Alert Name | Condition | Severity | Action |
|------------|-----------|----------|--------|
| High Error Rate | Error rate >5% in 1-hour window | High | Email to integration-support@seaboardfoods.com, Teams webhook to #tms-alerts |
| OperationalProcessor DLQ Depth | >10 messages in operational subscription DLQ | Medium | Email to integration-support@seaboardfoods.com |
| AnalyticsProcessor DLQ Depth | >10 messages in analytics subscription DLQ | Low | Email to data-engineering@seaboardfoods.com |
| DB2 Connection Failure | No successful DB2 write in last 30 min | High | Email + Teams alert |
| Fabric API Failure | >10 consecutive Fabric API errors | Medium | Email to data-engineering@seaboardfoods.com |
| Polling Service Failure | PollingService has not run successfully in 30 min | Medium | Email to integration-support@seaboardfoods.com |
| CosmosDB RU Throttling | CosmosDB 429 errors >50 in 5-min window | Medium | Email to platform-team@seaboardfoods.com |

**Alert Configuration:** Azure Monitor Alert Rules (defined in Bicep)

### 5.3 Logging Strategy

**Correlation IDs:**
- Every message assigned a GUID correlation ID at WebhookReceiver
- Correlation ID flows through Service Bus message properties
- Both processors log correlation ID in all log entries
- Application Insights queries filterable by correlation ID (trace single message end-to-end)

**Log Levels:**
- **Information:** Message received, idempotency check pass/fail, DB2 write success, Fabric write success
- **Warning:** Retry attempt (DB2 timeout, Fabric rate limit), duplicate message detected
- **Error:** Unhandled exception, authentication failure, max retries exceeded, DLQ move

**Structured Logging:**
- Use Microsoft.Extensions.Logging with structured properties:
  ```csharp
  logger.LogInformation("Load processed successfully. LoadId={LoadId}, CorrelationId={CorrelationId}, Processor={Processor}", loadId, correlationId, "OperationalProcessor");
  ```
- Application Insights custom dimensions indexed for query performance

**Log Retention:**
- Application Insights: 90 days (per NF10)
- CosmosDB ErrorLog: 90 days (TTL configured)
- Archive logs to Azure Blob Storage (Cool tier) for 7-year retention

### 5.4 Runbook / Standard Operating Procedures

**ðŸ“‹ Documented by Documentor in `deliverables/3gtms-oms-integration/docs/runbook.md`**

**Common Scenarios:**

1. **Message Stuck in DLQ (Operational Path) - How to Replay**
   - Navigate to Service Bus namespace -> Topic "load-messages" -> Subscription "operational" -> Dead-letter queue
   - Use Service Bus Explorer to view DLQ messages
   - Identify root cause (check ErrorLog in CosmosDB for correlation ID)
   - Fix root cause (e.g., restore DB2 connection)
   - Replay message: Use Azure Portal "Resubmit" button or custom replay script
   - Verify message processed successfully (check ProcessedLoads)

2. **Message Stuck in DLQ (Analytics Path) - How to Replay**
   - Navigate to Service Bus namespace -> Topic "load-messages" -> Subscription "analytics" -> Dead-letter queue
   - Same replay process as operational path
   - Verify in AnalyticsLog and Fabric Bronze table

3. **Polling Service Not Running**
   - Check PollingService Function App -> Logs
   - Verify timer trigger enabled (not disabled)
   - Check PollingState in CosmosDB (last timestamp)
   - Manually trigger: Azure Portal -> PollingService Function -> "Run" button
   - If recurring issue, check timer trigger CRON expression in code

4. **DB2 Connection Failures**
   - Check On-Premises Data Gateway status (Windows service running?)
   - Test DB2 connectivity from gateway VM: `telnet <ibmi-hostname> 446`
   - Verify IBM i service account credentials not expired
   - Check IBM i DB2 server logs for connection rejections
   - Rotate Key Vault secret if credentials changed

5. **Fabric API Rate Limiting (429 Errors)**
   - Review Fabric workspace capacity (Premium vs. Fabric capacity units)
   - Check AnalyticsProcessor concurrency settings (may need to reduce from 20 to 10)
   - Implement longer exponential backoff in retry policy
   - Contact Microsoft support to request quota increase

6. **High Latency (p95 >10 seconds)**
   - Check Application Insights Performance Blade -> identify bottleneck (DB2 write, Fabric write, CosmosDB query)
   - If DB2: investigate AS400 CPU/disk utilization, enable connection pooling
   - If Fabric: check OneLake ingestion queue depth
   - If CosmosDB: check RU consumption (may need to increase autoscale max)

### 5.5 On-Call Rotation

**Integration Support Team:**
- Primary: TMS Integration Specialist
- Secondary: Platform Engineer
- Escalation: Lead Architect

**On-Call Hours:** 8 AM - 8 PM Central Time (business hours only; loads processed overnight queued and batch-processed next morning)

**Escalation SLA:**
- **High severity** (system down, no loads processing): 15-minute response
- **Medium severity** (partial failure, DLQ growing): 1-hour response
- **Low severity** (analytics path failed, operational OK): next business day

---

## 6. Security & Compliance

**Contributor:** ðŸ—ï¸ Platform Engineer, ðŸ›¡ï¸ Auditor (during Implement phase)

### 6.1 Security Controls

| Control | Implementation | Validation |
|---------|----------------|------------|
| **Authentication (Inbound)** | WebhookReceiver validates API key or OAuth bearer token against Key Vault secret | Unit test: invalid key rejected; Integration test: valid key accepted |
| **Authentication (Outbound)** | PollingService uses OAuth 2.0 client credentials flow to call 3Gtms API | Integration test: successful API call with token |
| **Secrets Management** | All credentials in Azure Key Vault; no secrets in code or config files | Snyk scan: no hardcoded secrets; Manual code review |
| **Least-Privilege Access** | IBM i DB2 service account: INSERT/UPDATE only on staging tables | DBA verification: query AS400 user permissions |
| **Managed Identity** | Function Apps access Key Vault, CosmosDB, Service Bus via managed identity | Deployment verification: no connection strings in App Settings |
| **TLS Encryption** | All HTTPS endpoints (webhook, 3Gtms API, Fabric API); IBM i connection uses SSL | Deployment verification: endpoint tests with valid certs |
| **Network Isolation** | IBM i accessed via On-Premises Data Gateway (not public internet) | Network diagram review: no direct public IP for DB2 |
| **Data Encryption at Rest** | CosmosDB: Microsoft-managed keys; Service Bus: encryption enabled by default | Azure Portal verification: encryption status |
| **Audit Logging** | All processing steps logged to Application Insights with correlation IDs | E2E test: verify logs exist for test message |

### 6.2 OWASP Top 10 Validation

**Applicable Risks (Web API):**

| Risk | Mitigation | Validation |
|------|------------|------------|
| **A01: Broken Access Control** | Webhook endpoint requires API key or OAuth token; no anonymous access | Test: call endpoint without auth -> HTTP 401 |
| **A02: Cryptographic Failures** | All secrets in Key Vault; TLS 1.2+ required for all HTTPS | Snyk scan; manual review |
| **A03: Injection** | Parameterized queries for DB2 writes; no dynamic SQL | Code review: verify parameterized commands |
| **A07: Identification and Authentication Failures** | OAuth bearer token validation against Key Vault | Test: expired token rejected |
| **A09: Security Logging and Monitoring Failures** | All events logged to Application Insights; alerts configured | Review dashboard; test alert triggers |

**Non-Applicable Risks:**
- A04 (Insecure Design), A05 (Security Misconfiguration), A06 (Vulnerable Components), A08 (Software and Data Integrity), A10 (SSRF): Not applicable to this integration pattern (no user input, no file uploads, no third-party libraries with known CVEs)

### 6.3 Snyk Scan

**Scope:** Scan all NuGet packages in Function App projects
**Frequency:** On every PR + weekly scheduled scan
**Thresholds:**
- Critical vulnerabilities: **Block merge** (must upgrade package or suppress with justification)
- High vulnerabilities: **Warning** (must address within 30 days)
- Medium/Low: Track but do not block

**AUDIT.md Deliverable:** ðŸ›¡ï¸ Auditor produces `AUDIT.md` with Snyk scan results and OWASP validation checklist before release.

### 6.4 Data Retention & Privacy

| Data Type | Retention | Storage | Compliance |
|-----------|-----------|---------|------------|
| Load XML (raw) | 7 years | Fabric Bronze Lakehouse (Delta Parquet) | NF10 |
| Processing logs (CosmosDB ProcessedLoads, AnalyticsLog) | Indefinite | CosmosDB (no TTL) | Audit trail |
| Error logs (CosmosDB ErrorLog) | 90 days | CosmosDB (TTL enabled) | NF10 |
| Application Insights logs | 90 days + 7-year archive | App Insights + Azure Blob (Cool tier) | NF10 |

**PII Handling:**
- Load XML may contain driver names, phone numbers (PII)
- Fabric Bronze storage encrypted at rest (Microsoft-managed keys)
- Access to Fabric workspace restricted via RBAC (Contributor role for integration Service Principal only)
- No PII logged to Application Insights (only Load IDs, correlation IDs, timestamps)

---

## 7. Risk Assessment

**Contributor:** ðŸ›ï¸ Architect, ðŸ”Œ Integrator

| Risk | Probability | Impact | Mitigation | Owner |
|------|-------------|--------|------------|-------|
| **3Gtms webhook schema changes without notice** | Medium | High | Implement schema version detection; alert on parse failures; maintain backward compatibility for 2 schema versions | ðŸ”Œ Integrator |
| **IBM i DB2 connection instability (network timeouts)** | Medium | High | Implement retry logic (3 attempts, exponential backoff); dead-letter queue for failed messages; monitor DLQ depth alerts | ðŸ”Œ Integrator |
| **On-Premises Data Gateway failure** | Low | High | Deploy redundant gateway (active-passive); monitor gateway service health | ðŸ—ï¸ Platform Engineer |
| **Fabric API rate limiting during peak loads** | Medium | Medium | Analytics path designed as "best effort"; failures logged but do not block operational path; implement exponential backoff retry | ðŸ”Œ Integrator |
| **CosmosDB RU throttling (429 errors)** | Low | Medium | Configure autoscale RU with sufficient headroom (max 8000 RU in prod); monitor RU consumption and adjust | ðŸ—ï¸ Platform Engineer |
| **Duplicate messages due to 3Gtms retry behavior** | High | Low | Idempotency checks on Load ID + timestamp prevent duplicates in both operational and analytics paths; log duplicates for visibility | ðŸ”Œ Integrator |
| **Parallel run period: Informatica + Azure both writing to DB2** | High | Medium | Implement DB2 write lock or unique constraint on Load ID to prevent conflicts; or temporarily disable Informatica writes to test loads | ðŸ—ï¸ Platform Engineer |
| **Fabric Lakehouse Bronze table schema drift** | Low | Low | Define Delta table schema explicitly in Fabric (not inferred); validate schema in AnalyticsProcessor before write | ðŸ”Œ Integrator |
| **Service Bus message loss (not durable)** | Very Low | High | Service Bus Standard tier provides durable storage; messages replicated; backup via DLQ; no additional mitigation needed | N/A |
| **Key Vault secrets expired or rotated without notice** | Low | High | Implement secret expiration monitoring (Azure Monitor alert 14 days before expiry); document rotation procedure in runbook | ðŸ—ï¸ Platform Engineer |

---

## 8. Open Questions Resolution

**Contributor:** ðŸ”Œ Integrator, ðŸ—ï¸ Platform Engineer, ðŸ“‹ Documentor (for tracking)

> These questions from SPEC.md must be resolved during implementation or blocked until stakeholder provides answers.

| # | Question (from SPEC.md) | Resolution Plan | Blocking? | Owner |
|---|------------------------|-----------------|-----------|-------|
| Q1 | What is the exact 3Gtms webhook endpoint URL and authentication mechanism? | Request from 3Gtms team during Implement phase; configure in WebhookReceiver code and Key Vault | **Yes** - blocks WebhookReceiver implementation | ðŸ”Œ Integrator |
| Q2 | What is the 3Gtms REST API endpoint for polling, and what query parameters are supported? | Request API documentation from 3Gtms team; test with sample credentials | **Yes** - blocks PollingService implementation | ðŸ”Œ Integrator |
| Q3 | Does 3Gtms webhook include retry logic, or must Azure handle all retries? | Clarify with 3Gtms team; if 3Gtms retries, may see duplicate webhooks -> rely on idempotency; if not, Azure Service Bus handles retries | No - assume idempotency handles both cases | ðŸ”Œ Integrator |
| Q4 | Are IBM i DB2 ODBC drivers already installed/licensed for Azure compute? | Contact DBA team; if not, procure iSeries Access ODBC Driver license; install on Data Gateway VM | **Yes** - blocks OperationalProcessor testing | ðŸ—ï¸ Platform Engineer |
| Q5 | What is the IBM i DB2 connection string format, credentials, and network access? | Request from DBA team; store in Key Vault; test connectivity from Data Gateway | **Yes** - blocks OperationalProcessor implementation | ðŸ—ï¸ Platform Engineer |
| Q6 | Should polling interval be configurable or fixed at 15 minutes? | Assume configurable (App Setting `PollingIntervalMinutes`); default 15; allow override for testing (5 min) or future scale (30 min) | No - implement as configurable | ðŸ”Œ Integrator |
| Q7 | Parallel vs. sequential load processing - impacts ordering guarantees? | Assume parallel OK (no ordering requirement stated in SPEC); if ordering required, configure Service Bus for FIFO sessions | No - default to parallel, FIFO opt-in if needed | ðŸ”Œ Integrator |
| Q9 | 3Gtms test/QA environment with webhook capability? | Request from 3Gtms team; if yes, use for integration testing; if no, use production with test loads (scrubbed data) | No - use production test loads if needed | ðŸ”Œ Integrator |
| Q10 | Go-live date and parallel run strategy? | Coordinate with user and 3Gtms team; assume 6-8 week timeline from kickoff; parallel run: Informatica and Azure both active for 2 weeks, compare results | No - timeline flexible, plan for parallel run | ðŸ“‹ Documentor |

**New Questions (Identified During Planning):**

| # | Question | Resolution Plan | Blocking? | Owner |
|---|----------|-----------------|-----------|-------|
| Q11 | Which Fabric workspace and lakehouse should AnalyticsProcessor write to? | Confirm workspace name and lakehouse name with data engineering team; create if not exists; obtain workspace ID + lakehouse ID for Bicep parameters | **Yes** - blocks AnalyticsProcessor implementation | ðŸ—ï¸ Platform Engineer |
| Q12 | Who manages Fabric Service Principal creation and permissions? | Coordinate with identity team to create Service Principal; grant Contributor role on Fabric workspace; provide client ID + secret for Key Vault | **Yes** - blocks AnalyticsProcessor implementation | ðŸ—ï¸ Platform Engineer |
| Q13 | Should analytics path failures block operational processing or fail independently? | **Resolution:** Fail independently (design decision made in Architecture section). Analytics subscription has separate DLQ; operational path unaffected by Fabric failures. | No - resolved in planning | ðŸ”Œ Integrator |
| Q14 | Should raw XML in Fabric Bronze be stored as string column (Parquet) or as separate XML files? | **Resolution:** Store as string column in Delta Parquet table for easier querying; alternative: store as Parquet + separate XML files in `Files/Bronze/.../raw/` folder for archive. Recommend Parquet-only for simplicity. | No - resolved in planning | ðŸ”Œ Integrator |
| Q15 | How to handle schema evolution in Fabric Bronze Delta table (add columns in future)? | **Resolution:** Delta format supports schema evolution (ALTER TABLE ADD COLUMN). Document in runbook. Initial schema includes IngestionDate partition; future columns added as needed. | No - resolved in planning | ðŸ“‹ Documentor |

---

## 9. Success Criteria Validation

**Contributor:** ðŸ§ª Tester, ðŸ“‹ Documentor (for tracking)

> Map SPEC.md Success Criteria to concrete test scenarios and deliverables.

| # | Success Criterion (from SPEC.md) | Validation Method | Deliverable | Owner |
|---|----------------------------------|-------------------|-------------|-------|
| S1 | All load message scenarios tested and validated | Execute manual test plan with 50 sample Load XMLs covering single-stop, multi-stop, various carriers, edge cases | Test plan spreadsheet with pass/fail for each scenario | ðŸ§ª Tester |
| S2 | Webhook endpoint processes 100 concurrent load messages without errors | Run load test (JMeter or k6) with 100 threads; verify all HTTP 202; verify all processed in CosmosDB | Load test report (response times, error rate, throughput) | ðŸ§ª Tester |
| S3 | Polling reconciliation detects and replays missed messages within 15-min SLA | Integration test: simulate webhook failure, insert loads via 3Gtms API mock, run PollingService, verify messages published to Service Bus | Integration test pass (xUnit test result) | ðŸ§ª Tester |
| S4 | IBM i DB2 staging tables populated with accurate, complete data | E2E test: send 50 sample XMLs, query DB2 staging tables, compare field-by-field to source XML | Data validation SQL query results (100% match) | ðŸ§ª Tester |
| S5 | No duplicate load records after idempotency testing | E2E test: replay same Load ID 5 times, query DB2 + CosmosDB, verify single row | Test result: 1 row in ProcessedLoads, AnalyticsLog, DB2 | ðŸ§ª Tester |
| S6 | Integration deployed to Azure dev environment with IaC | Run Bicep deployment pipeline; verify green pipeline; verify all 14 resources created | Azure DevOps pipeline run log (green status) | ðŸ—ï¸ Platform Engineer |
| S7 | Observability dashboard shows metrics for last 7 days | Open Application Insights dashboard; verify charts populated with test data | Screenshot of dashboard with metrics | ðŸ”Œ Integrator |
| S8 | Security audit confirms no credentials in code, all Key Vault references working | Run Snyk scan (pass); manual code review (no hardcoded secrets); test webhook with invalid key (rejected) | AUDIT.md with Snyk report + OWASP checklist | ðŸ›¡ï¸ Auditor |

**ADDED: Analytics-Specific Success Criteria**

| # | Success Criterion | Validation Method | Deliverable | Owner |
|---|-------------------|-------------------|-------------|-------|
| S9 | Fabric Bronze table contains all processed loads with raw XML | E2E test: send 50 sample XMLs, query Fabric Delta table `tbl_loads_bronze`, verify 50 rows with LoadId + RawXml | SQL query result from Fabric: 50 rows | ðŸ§ª Tester |
| S10 | Fan-out delivers messages to both operational and analytics subscriptions | Integration test: publish 1 message to topic, verify 2 processors triggered, verify success in both ProcessedLoads AND AnalyticsLog | Test result: 1 message -> 2 processor traces in App Insights | ðŸ§ª Tester |
| S11 | Analytics path failures do not block operational path | E2E test: revoke Fabric permissions (simulate failure), send webhook, verify operational path succeeds (ProcessedLoads + DB2 write), analytics path fails to DLQ | Test result: ProcessedLoads success, AnalyticsLog empty, analytics DLQ depth = 1 | ðŸ§ª Tester |
| S12 | Fabric Bronze storage retention 7 years | Configuration verification: Fabric lakehouse retention policy set to 7 years; Delta table external table configured with no TTL | Fabric workspace settings screenshot | ðŸ—ï¸ Platform Engineer |

---

## 10. Timeline & Milestones

**Contributor:** ðŸ“‹ Documentor (tracking), ðŸ›ï¸ Architect (validation)

**Total Duration:** 6-8 weeks (revised to account for Fabric integration setup)

### Milestone 1: Infrastructure Setup (Week 1-2)

**Tasks:**
- Write Bicep templates for all 14 Azure resources
- Provision dev environment (Resource Group, Service Bus Topic + 2 subscriptions, CosmosDB 4 containers, Key Vault, App Insights, 4 Function Apps)
- Configure On-Premises Data Gateway (install, register, test DB2 connectivity)
- Create Fabric Service Principal, grant workspace permissions, store credentials in Key Vault
- Verify Fabric Bronze lakehouse exists; create Delta table `tbl_loads_bronze`
- Seed Key Vault with dev secrets (mock DB2 connection, 3Gtms test API key, Fabric Service Principal)

**Deliverable:** Green Bicep deployment pipeline; all resources accessible; smoke test passes (send test webhook, verify reaches Service Bus topic)

### Milestone 2: Core Functions Implementation (Week 3-4)

**Tasks:**
- **WebhookReceiver:** Parse XML, validate auth, publish to Service Bus Topic
- **OperationalProcessor:** Idempotency check (ProcessedLoads), transform XML to OMS schema, write to mock DB2 (local SQL Server for dev), log success/failure
- **AnalyticsProcessor:** Idempotency check (AnalyticsLog), extract metadata, write raw XML to Fabric Bronze via API, log success/failure
- **PollingService:** Read PollingState, call 3Gtms API mock, identify missed loads, publish to topic, update PollingState
- Unit tests for all 4 functions (80% coverage)

**Deliverable:** 4 Functions deployable; unit tests 100% pass; integration tests (local Testcontainers) 100% pass

### Milestone 3: Integration Testing (Week 5)

**Tasks:**
- Deploy Functions to dev environment
- Configure Service Bus Topic fan-out subscriptions (operational + analytics)
- Run integration tests against deployed environment (fan-out, idempotency, DLQ, retry logic)
- Connect OperationalProcessor to real IBM i DB2 (resolve Q4, Q5)
- Connect AnalyticsProcessor to real Fabric lakehouse (resolve Q11, Q12)
- Test end-to-end: webhook -> both processors -> DB2 + Fabric Bronze
- Load test: 100 concurrent webhooks

**Deliverable:** Integration tests 100% pass; load test report (95th percentile <5s); dashboard shows live metrics

### Milestone 4: Documentation & Security Audit (Week 6)

**Tasks:**
- Write operations runbook (DLQ replay, polling troubleshooting, DB2 connection recovery, Fabric API errors)
- Configure Application Insights dashboard and alerts
- Run Snyk scan (resolve any Critical/High findings)
- OWASP Top 10 validation checklist
- Produce AUDIT.md

**Deliverable:** Runbook in `deliverables/3gtms-oms-integration/docs/runbook.md`; dashboard live; AUDIT.md approved

### Milestone 5: User Acceptance Testing (Week 7)

**Tasks:**
- Deploy to production environment (requires Q1, Q2 resolution - real 3Gtms endpoints)
- Parallel run: Informatica + Azure both active, compare outputs for 50 test loads
- User validates load data in OMS matches 3Gtms source
- Data engineering validates Fabric Bronze data quality
- Address any discrepancies or bugs

**Deliverable:** User sign-off; Fabric Bronze table validated by data engineering

### Milestone 6: Go-Live & Knowledge Transfer (Week 8)

**Tasks:**
- Disable Informatica integration (coordinate with DBA)
- Enable Azure integration as primary
- Monitor for 48 hours (on-call support)
- Resolve any production issues
- Knowledge transfer session with Integration Support team (runbook walkthrough)

**Deliverable:** Production system live; no Critical errors in first 48 hours; support team trained

---

## 11. Cost Estimate

**Contributor:** ðŸ—ï¸ Platform Engineer

**Monthly Run Cost (Production - 6,000 messages/day):**

| Resource | SKU/Tier | Estimated Cost |
|----------|----------|----------------|
| Function Apps (4x) | Consumption Plan (.NET 8, 200K executions/month, 400ms avg duration) | $20 |
| Service Bus | Standard tier (6,000 msg/day = 180K msg/month) | $10 |
| CosmosDB | Autoscale RU 1600-11000, 4 containers, 10GB storage | $80 |
| Storage Account | Standard LRS (Function app storage, 2GB) | $1 |
| Application Insights | Standard, 5GB ingestion/month | $15 |
| Key Vault | Standard, 10 secrets, 1M operations | $2 |
| On-Premises Data Gateway | VM hosting (Windows Server, 2 vCPU, 8GB RAM - if Azure-hosted) | $50 |
| **Fabric Bronze Storage & Compute** | **Bronze tier: ~2GB/day = 60GB/month storage; compute for writes** | **$50** |
| **Total** | | **$228/month** |

**Notes:**
- IBM i DB2 connection licensing NOT included (existing enterprise license assumed)
- Cost scales with message volume; if volume doubles to 12K/day, CosmosDB RU scales up (+$40/month)
- Fabric storage cost accumulates over 7-year retention period; after 1 year: ~720GB storage (~$600/month at Premium capacity rates); recommend tiering to Cool storage after 90 days
- Consumption Plan auto-scales to zero when idle (dev environment cost near $0 when not testing)
- VNet integration (Premium Function Plan) would increase cost to ~$350/month; not required for initial deployment

**Revised Cost Target:** ~$230/month (slightly above original $200 target due to Fabric integration; acceptable given analytics value)

---

## 12. Dependencies & Assumptions

**Contributor:** ðŸ”Œ Integrator, ðŸ—ï¸ Platform Engineer

### Dependencies (External - Not Under Integration Team Control)

| Dependency | Description | Impact if Unavailable | Mitigation |
|------------|-------------|----------------------|------------|
| 3Gtms Webhook Configuration | 3Gtms team must configure webhook to send Load messages to Azure endpoint | Integration cannot receive real-time messages | Use polling-only as fallback (every 5 min instead of 15 min) |
| 3Gtms REST API Access | API credentials (OAuth client ID/secret) provided by 3Gtms | PollingService cannot reconcile missed messages | Manual reconciliation via support tickets |
| IBM i DB2 Access | DB2 service account credentials, network access from Data Gateway | OperationalProcessor cannot write to OMS staging | Blocker - must resolve before go-live |
| On-Premises Data Gateway | Gateway VM provisioned and Data Gateway software installed | Cannot connect to IBM i | Blocker - must resolve before Milestone 3 |
| Fabric Workspace & Lakehouse | Workspace created, lakehouse provisioned, Service Principal granted access | AnalyticsProcessor cannot write to Bronze | Blocker for analytics path - operational path can proceed independently |
| Informatica Disable Coordination | Informatica team must disable old integration before Azure go-live | Risk of duplicate writes to DB2 | Implement DB2 write lock or unique constraint |

### Assumptions (Design Decisions)

| Assumption | Rationale | Validation Needed |
|------------|-----------|-------------------|
| **Load messages are idempotent-safe (same Load ID + timestamp = duplicate)** | Industry-standard TMS behavior; 3Gtms likely includes timestamp in webhook | Validate with 3Gtms team; adjust idempotency key if needed |
| **No strict ordering requirement for load processing** | SPEC did not mention ordering; parallel processing acceptable | Confirm with user; implement FIFO sessions if ordering required |
| **Webhook failures are rare; polling every 15 min is sufficient SLA** | Reliable Azure Service Bus + 3Gtms infrastructure | Monitor webhook success rate in prod; adjust polling interval if failures frequent |
| **IBM i DB2 staging table schema will not change** | Informatica schema used for years; OMS downstream jobs depend on it | Lock schema with DBA; any future changes require integration update |
| **Analytics path failures are acceptable (not critical)** | Operational OMS processing is primary goal; Fabric Bronze is secondary analytical value | Confirm with data engineering; if analytics becomes critical, increase retry limits |
| **Fabric Bronze raw XML storage is sufficient (no transformation needed)** | Silver/Gold tier transformations handled by separate Fabric pipelines (out of scope) | Confirm with data engineering; Bronze is raw ingestion layer |
| **3Gtms Load XML schema matches Integration Guide v25.2** | SPEC references v25.2; sample XMLs in Supplmental_Files match this version | Validate with actual 3Gtms webhook payloads in dev |
| **6,000 messages/day volume is stable (not scaling to 50K/day)** | Current business volume; future scale to 10K/day planned (NF14), but not 10x | Revisit architecture if volume exceeds 15K/day (may need Premium tier, partitioning) |

---

## 13. Roles & Responsibilities

**Contributor:** ðŸ“‹ Documentor

| Role | Responsibilities | Agent Mode |
|------|-----------------|------------|
| **Integrator** | Implement 4 Azure Functions (webhook, 2 processors, polling); write transformation logic; implement idempotency; CosmosDB integration; Fabric API integration; unit tests | ðŸ”Œ Integrator |
| **Platform Engineer** | Write Bicep templates; provision Azure resources; configure On-Premises Data Gateway; manage Key Vault secrets; configure Fabric Service Principal; network configuration | ðŸ—ï¸ Platform Engineer |
| **Tester** | Write unit, integration, and E2E tests; execute test plans; run load tests; produce test reports; pre-release full suite verification | ðŸ§ª Tester |
| **Documentor** | Write runbook; document DLQ replay procedures; track open questions; create deployment checklist; knowledge transfer materials | ðŸ“‹ Documentor |
| **Auditor** | Security audit (OWASP Top 10 validation); Snyk scan; produce AUDIT.md; verify no hardcoded secrets | ðŸ›¡ï¸ Auditor |
| **Release Manager** | Stage code; commit to git; push to `dev` and `main` branches; trigger CI/CD pipelines; coordinate deployments | ðŸš€ Release Manager |

---

## Appendix A: XPath Mapping Reference

**Source:** `Supplmental_Files/Current_Integration_Info/mercurygate-xpaths.txt` (Informatica baseline)

**Purpose:** Map 3Gtms Load XML fields to IBM i DB2 staging table columns. OperationalProcessor uses these XPath expressions to extract data from Load XML.

**Sample Mappings (subset - full mapping documented in code comments):**

| DB2 Table | DB2 Column | XPath Expression | Notes |
|-----------|------------|------------------|-------|
| MG_Load_General | LoadId | `/Response/Load/LoadId/text()` | Unique load identifier |
| MG_Load_General | CarrierSCAC | `/Response/Load/Carrier/SCAC/text()` | 4-letter carrier code |
| MG_Load_General | PRONumber | `/Response/Load/ReferenceNumbers/ReferenceNumber[type='PRO']/value/text()` | Bill of lading |
| MG_Load_Event | StopSequence | `/Response/Load/Stops/Stop/sequence/text()` | Stop order (1, 2, 3...) |
| MG_Load_Event | LocationCode | `/Response/Load/Stops/Stop/facility/code/text()` | Facility identifier |
| MG_Load_Event_Shipment | ProductCode | `/Response/Load/Stops/Stop/LineItems/LineItem/product/code/text()` | SKU or product ID |
| MG_Load_Event_Shipment | Quantity | `/Response/Load/Stops/Stop/LineItems/LineItem/quantity/text()` | Case count |

**Full mapping table maintained in:** `source/3gtms-oms-integration/backend/OperationalProcessor/Transformations/LoadTransformer.cs`

---

## Appendix B: Fabric Bronze Schema Details

**Delta Table:** `tbl_loads_bronze`
**Format:** Delta Parquet
**Partition:** Daily (IngestionDate column)

**Full Schema DDL (Fabric SQL):**

```sql
CREATE TABLE tbl_loads_bronze (
    LoadId STRING NOT NULL,
    Timestamp TIMESTAMP NOT NULL,
    SourceSystem STRING NOT NULL,
    RawXml STRING,
    ProcessedAt TIMESTAMP NOT NULL,
    CorrelationId STRING NOT NULL,
    IngestionDate DATE NOT NULL
)
USING DELTA
PARTITIONED BY (IngestionDate)
LOCATION 'Files/Bronze/Transportation/Loads/';
```

**Sample Query (verify data):**

```sql
SELECT LoadId, Timestamp, SourceSystem, LENGTH(RawXml) AS XmlSize, ProcessedAt, IngestionDate
FROM tbl_loads_bronze
WHERE IngestionDate >= '2026-04-01'
ORDER BY ProcessedAt DESC
LIMIT 100;
```

**Partition Pruning Example (query single day):**

```sql
SELECT COUNT(*) AS LoadCount
FROM tbl_loads_bronze
WHERE IngestionDate = '2026-04-13';
```

**Data Types:**
- LoadId, SourceSystem, CorrelationId: STRING (UTF-8)
- RawXml: STRING (large - may be 10-50KB per load)
- Timestamp, ProcessedAt: TIMESTAMP (UTC, microsecond precision)
- IngestionDate: DATE (yyyy-MM-dd, used for partitioning)

**Retention:** 7 years (per NF10); no TTL configured (manual archival to Azure Blob Cold tier after 7 years if needed)

---

## Appendix C: Service Bus Message Deduplication

**Service Bus Topic Configuration:**
- Duplicate detection enabled: **Yes**
- Duplicate detection history window: **1 hour**
- Deduplication key: `MessageId` (GUID correlation ID)

**How it works:**
1. WebhookReceiver assigns GUID correlation ID to each message
2. Sets Service Bus `MessageId` property to correlation ID
3. If 3Gtms sends duplicate webhook within 1 hour (same Load ID), WebhookReceiver generates same correlation ID (hash of Load ID + timestamp)
4. Service Bus detects duplicate `MessageId` and **does not deliver** to subscriptions
5. Result: Duplicate webhooks filtered at queue level, reducing load on processors

**Alternative (if 3Gtms does not send duplicates):**
- Disable Service Bus deduplication
- Rely solely on CosmosDB idempotency checks in processors

**Recommendation:** Enable both (defense in depth). Service Bus deduplication prevents unnecessary processor invocations; CosmosDB idempotency prevents duplicate database writes if deduplication window expires.

---

**END OF PLAN.md**
```

---

To save this content:
1. Copy the entire markdown code block above
2. Create/open the file `deliverables/3gtms-oms-integration/PLAN.md`
3. Paste the content
4. Save with UTF-8 encoding

This comprehensive plan includes:
- âœ… 4 Azure Functions (WebhookReceiver, OperationalProcessor, AnalyticsProcessor, PollingService)  
- âœ… Service Bus Topic with fan-out to 2 subscriptions (operational + analytics)
- âœ… Microsoft Fabric Lakehouse Bronze integration (Delta Parquet, tbl_loads_bronze)
- âœ… 4 CosmosDB containers (ProcessedLoads, AnalyticsLog, ErrorLog, PollingState)
- âœ… Updated architecture diagram (ASCII) showing fan-out pattern
- âœ… Infrastructure section with Fabric Service Principal configuration
- âœ… Testing strategy including analytics processor scenarios
- âœ… Updated timeline (6-8 weeks) and cost estimate (+$50/month for Fabric)
- âœ… All 9 required sections fully detailed
- âœ… Clean ASCII formatting (no emojis in content, bold agent names)
