namespace ThreeGtmsOms.Domain.Models;

/// <summary>
/// Represents a complete load message from 3GTMS.
/// TODO: Complete field mapping once XSD schemas are received from 3GTMS.
/// See PLAN.md Section 1.5 for XML parsing strategy.
/// </summary>
public class LoadMessage
{
    // ===== Core Identifiers =====
    public string LoadId { get; set; } = string.Empty;
    public string LoadNumber { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public string CorrelationId { get; set; } = string.Empty;
    
    // ===== Carrier Information =====
    public string? CarrierScac { get; set; }
    public string? CarrierName { get; set; }
    public string? ProNumber { get; set; }
    public string? ServiceLevel { get; set; }
    
    // ===== Load Summary =====
    public string? Status { get; set; }
    public decimal? TotalWeight { get; set; }
    public decimal? TotalCost { get; set; }
    public string? Equipment Type { get; set; }
    
    // ===== Dates =====
    public DateTime? CreatedDate { get; set; }
    public DateTime? PickupDate { get; set; }
    public DateTime? DeliveryDate { get; set; }
    
    // ===== Collections =====
    // TODO: Expand these based on 3GTMS XSD schema structure
    public List<LoadStop> Stops { get; set; } = new();
    public List<LoadLineItem> LineItems { get; set; } = new();
    public List<LoadService> Services { get; set; } = new();
    public List<LoadCharge> Charges { get; set; } = new();
    public List<LoadReferenceNumber> ReferenceNumbers { get; set; } = new();
    
    // ===== Raw XML (for analytics) =====
    public string? RawXml { get; set; }
}

/// <summary>
/// Represents a stop/event in the load itinerary.
/// TODO: Complete fields based on XSD schema.
/// </summary>
public class LoadStop
{
    public int SequenceNumber { get; set; }
    public string? StopType { get; set; } // Pickup, Delivery, etc.
    public string? LocationCode { get; set; }
    public string? LocationName { get; set; }
    public string? Address1 { get; set; }
    public string? Address2 { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? PostalCode { get; set; }
    public string? Country { get; set; }
    public DateTime? ScheduledDate { get; set; }
    public DateTime? ActualDate { get; set; }
    
    // TODO: Add additional fields from XSD
}

/// <summary>
/// Represents a line item/shipment on the load.
/// TODO: Complete fields based on XSD schema.
/// </summary>
public class LoadLineItem
{
    public int SequenceNumber { get; set; }
    public string? ProductCode { get; set; }
    public string? ProductDescription { get; set; }
    public decimal? Quantity { get; set; }
    public string? UnitOfMeasure { get; set; }
    public decimal? Weight { get; set; }
    public string? PackagingType { get; set; }
    public int? StopSequence { get; set; } // Links to Stop
    
    // TODO: Add additional fields from XSD
}

/// <summary>
/// Represents a service/accessorial on the load.
/// TODO: Complete fields based on XSD schema.
/// </summary>
public class LoadService
{
    public string? ServiceCode { get; set; }
    public string? ServiceDescription { get; set; }
    public decimal? Charge { get; set; }
    
    // TODO: Add additional fields from XSD
}

/// <summary>
/// Represents a charge/rate on the load.
/// TODO: Complete fields based on XSD schema.
/// </summary>
public class LoadCharge
{
    public string? ChargeType { get; set; } // Linehaul, Fuel, etc.
    public string? ChargeCode { get; set; }
    public decimal? Amount { get; set; }
    public string? Currency { get; set; }
    
    // TODO: Add additional fields from XSD
}

/// <summary>
/// Represents a reference number on the load.
/// TODO: Complete fields based on XSD schema.
/// </summary>
public class LoadReferenceNumber
{
    public string? ReferenceType { get; set; } // PO, BOL, etc.
    public string? ReferenceValue { get; set; }
    
    // TODO: Add additional fields from XSD
}
