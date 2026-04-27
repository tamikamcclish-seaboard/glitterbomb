using ThreeGtmsOms.Domain.Models;

namespace ThreeGtmsOms.Domain.Interfaces;

/// <summary>
/// Service for parsing 3GTMS XML load messages.
/// TODO: Implement actual parsing logic once XSD schemas are received.
/// See PLAN.md Section 1.5 for XML parsing strategy (LINQ to XML -> XSD validation).
/// </summary>
public interface IXmlParser
{
    /// <summary>
    /// Parses complete load message XML into domain model.
    /// </summary>
    /// <param name="xmlContent">Raw XML content from 3GTMS</param>
    /// <returns>Parsed load message with all fields populated</returns>
    Task<LoadMessage> ParseAsync(string xmlContent);
    
    /// <summary>
    /// Parses only metadata from XML (lightweight operation for analytics).
    /// Extracts LoadId, Timestamp, CarrierScac without full parsing.
    /// </summary>
    /// <param name="xmlContent">Raw XML content from 3GTMS</param>
    /// <returns>Load metadata</returns>
    Task<LoadMetadata> ParseMetadataAsync(string xmlContent);
    
    /// <summary>
    /// Validates XML against 3GTMS XSD schema (when available).
    /// </summary>
    /// <param name="xmlContent">Raw XML content</param>
    /// <returns>True if valid, false otherwise</returns>
    bool ValidateXml(string xmlContent);
}

/// <summary>
/// Service for transforming 3GTMS load data to OMS staging schema.
/// TODO: Complete transformation mappings once DB2 schema details are confirmed.
/// See PLAN.md Section 1.6 and 1.9 for transformation logic and business rules.
/// </summary>
public interface ILoadTransformer
{
    /// <summary>
    /// Transforms parsed load message to OMS staging data format.
    /// Applies business rules (status mapping, weight aggregation, etc.).
    /// </summary>
    /// <param name="loadMessage">Parsed load message from 3GTMS</param>
    /// <returns>Staging data ready for DB2 insert</returns>
    StagingData Transform(LoadMessage loadMessage);
}

/// <summary>
/// Service for writing load data to IBM i DB2 staging tables.
/// TODO: Implement actual DB2 connection and writes once connection details are provided.
/// See PLAN.md Section 1.6 for DB2 write logic and staging table mappings.
/// </summary>
public interface IDb2Writer
{
    /// <summary>
    /// Writes transformed load data to all 5 IBM i DB2 staging tables.
    /// Uses transaction to ensure atomicity (all or nothing).
    /// </summary>
    /// <param name="stagingData">Transformed data ready for insert</param>
    Task WriteLoadDataAsync(StagingData stagingData);
    
    /// <summary>
    /// Tests DB2 connection health.
    /// </summary>
    /// <returns>True if connection succeeds</returns>
    Task<bool> TestConnectionAsync();
}

/// <summary>
/// Service for writing raw load XML to Microsoft Fabric Lakehouse Bronze tier.
/// TODO: Configure Fabric connection details (workspace, lakehouse, API token).
/// See PLAN.md Section 1.4.3 and 2.3 for Fabric integration details.
/// </summary>
public interface IFabricLakehouseClient
{
    /// <summary>
    /// Writes bronze load record to Fabric Delta table.
    /// Partitions by year/month/day automatically.
    /// </summary>
    /// <param name="tableName">Target table (e.g., "tbl_loads_bronze")</param>
    /// <param name="record">Bronze record with raw XML</param>
    /// <returns>Fabric file path where data was written</returns>
    Task<string> WriteToBronzeAsync(string tableName, BronzeLoadRecord record);
    
    /// <summary>
    /// Tests Fabric API connection and authentication.
    /// </summary>
    /// <returns>True if connection succeeds</returns>
    Task<bool> TestConnectionAsync();
}

/// <summary>
/// Service for idempotency tracking in CosmosDB.
/// Separate containers for operational and analytics paths.
/// See PLAN.md Section 1.7 for CosmosDB schema.
/// </summary>
public interface IIdempotencyService
{
    // Operational path (ProcessedLoads container)
    Task<bool> OperationalLoadExistsAsync(string loadId, DateTime timestamp);
    Task RecordOperationalLoadAsync(string loadId, DateTime timestamp, string correlationId, string source = "webhook");
    
    // Analytics path (AnalyticsLog container)
    Task<bool> AnalyticsLoadExistsAsync(string loadId, DateTime timestamp);
    Task RecordAnalyticsLoadAsync(string loadId, DateTime timestamp, string correlationId, string fabricPath, string source = "webhook");
    
    // Error logging (ErrorLog container)
    Task RecordErrorAsync(string loadId, string correlationId, string errorType, string errorMessage, string processor, string? stackTrace = null);
    
    // Polling state (PollingState container)
    Task<DateTime> GetLastPollTimestampAsync();
    Task UpdateLastPollTimestampAsync(DateTime timestamp);
}

/// <summary>
/// Service for publishing messages to Service Bus Topic.
/// See PLAN.md Section 1.8 for topic configuration (fan-out to 2 subscriptions).
/// </summary>
public interface IServiceBusPublisher
{
    /// <summary>
    /// Publishes load XML message to Service Bus Topic.
    /// Message will fan-out to both operational and analytics subscriptions.
    /// </summary>
    /// <param name="topicName">Topic name (e.g., "load-messages")</param>
    /// <param name="xmlContent">Raw XML content</param>
    /// <param name="correlationId">Correlation ID for distributed tracing</param>
    Task PublishLoadMessageAsync(string topicName, string xmlContent, string correlationId);
}

/// <summary>
/// Client for calling 3GTMS REST API (polling reconciliation).
/// TODO: Configure 3GTMS API endpoint and OAuth credentials once provided.
/// See PLAN.md Section 1.4.4 for polling service logic.
/// </summary>
public interface IThreeGtmsApiClient
{
    /// <summary>
    /// Gets loads updated since a specific timestamp.
    /// Handles pagination automatically.
    /// </summary>
    /// <param name="since">Timestamp to query from</param>
    /// <returns>List of updated loads with full XML content</returns>
    Task<List<LoadMessage>> GetLoadsUpdatedSinceAsync(DateTime since);
    
    /// <summary>
    /// Authenticates and refreshes OAuth token.
    /// </summary>
    Task<bool> AuthenticateAsync();
}

/// <summary>
/// Service for retrieving secrets from Azure Key Vault.
/// See PLAN.md Section 2.5 for secret configuration.
/// </summary>
public interface IKeyVaultClient
{
    Task<string> GetSecretAsync(string secretName);
}
