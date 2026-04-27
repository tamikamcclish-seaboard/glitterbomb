namespace ThreeGtmsOms.Domain.Models;

/// <summary>
/// Lightweight metadata extracted from load XML for analytics processing.
/// Used by AnalyticsProcessor to avoid full parsing when only metadata is needed.
/// </summary>
public class LoadMetadata
{
    public string LoadId { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public string? CarrierScac { get; set; }
    public string Source { get; set; } = "webhook"; // or "polling"
}

/// <summary>
/// Record for writing to Fabric Lakehouse Bronze tier.
/// See PLAN.md Section 1.4.3 for schema details.
/// </summary>
public class BronzeLoadRecord
{
    public string LoadId { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public string SourceSystem { get; set; } = "3GTMS";
    public string RawXml { get; set; } = string.Empty;
    public DateTime ProcessedAt { get; set; }
    public string CorrelationId { get; set; } = string.Empty;
}

/// <summary>
/// Transformed load data ready for writing to IBM i DB2 staging tables.
/// TODO: Complete field mappings once DB2 connection details and exact schema are confirmed.
/// See PLAN.md Section 1.6 for staging table schema.
/// </summary>
public class StagingData
{
    // Header (MG_Load_General)
    public LoadGeneral Header { get; set; } = new();
    
    // Events/Stops (MG_Load_Event)
    public List<LoadEvent> Events { get; set; } = new();
    
    // Shipments/Line Items (MG_Load_Event_Shipment)
    public List<LoadEventShipment> Shipments { get; set; } = new();
    
    // Services (MG_Load_Service)
    public List<LoadServiceRecord> Services { get; set; } = new();
    
    // Charges (MG_Load_Invoice_Charge)
    public List<LoadInvoiceCharge> Charges { get; set; } = new();
}

/// <summary>
/// Maps to MG_Load_General staging table.
/// TODO: Complete field mappings based on actual DB2 schema from DBA.
/// </summary>
public class LoadGeneral
{
    public string? LoadId { get; set; }
    public string? LoadNumber { get; set; }
    public string? CarrierScac { get; set; }
    public string? ProNumber { get; set; }
    public string? ServiceLevel { get; set; }
    public decimal? TotalWeight { get; set; }
    public decimal? TotalCost { get; set; }
    public string? StatusCode { get; set; }
    public DateTime? CreatedDate { get; set; }
    
    // TODO: Add remaining fields from current Informatica schema
}

/// <summary>
/// Maps to MG_Load_Event staging table.
/// TODO: Complete field mappings.
/// </summary>
public class LoadEvent
{
    public string? LoadId { get; set; }
    public int EventSequence { get; set; }
    public string? EventType { get; set; }
    public string? LocationCode { get; set; }
    public DateTime? ScheduledDate { get; set; }
    public DateTime? ActualDate { get; set; }
    
    // TODO: Add remaining fields
}

/// <summary>
/// Maps to MG_Load_Event_Shipment staging table.
/// TODO: Complete field mappings.
/// </summary>
public class LoadEventShipment
{
    public string? LoadId { get; set; }
    public int ItemSequence { get; set; }
    public int? EventSequence { get; set; } // Foreign key to LoadEvent
    public string? ProductCode { get; set; }
    public decimal? Quantity { get; set; }
    public decimal? Weight { get; set; }
    
    // TODO: Add remaining fields
}

/// <summary>
/// Maps to MG_Load_Service staging table.
/// TODO: Complete field mappings.
/// </summary>
public class LoadServiceRecord
{
    public string? LoadId { get; set; }
    public string? ServiceCode { get; set; }
    public string? ServiceDescription { get; set; }
    public decimal? Charge { get; set; }
    
    // TODO: Add remaining fields
}

/// <summary>
/// Maps to MG_Load_Invoice_Charge staging table.
/// TODO: Complete field mappings.
/// </summary>
public class LoadInvoiceCharge
{
    public string? LoadId { get; set; }
    public string? ChargeType { get; set; }
    public string? ChargeCode { get; set; }
    public decimal? Amount { get; set; }
    
    // TODO: Add remaining fields
}
