namespace UsdaReportManagement.Api.Models;

/// <summary>
/// Optional request body for triggering a Fabric notebook job.
/// All properties are optional — the notebook defaults to today's date if not specified.
/// </summary>
public record TriggerReportRequest(
    /// <summary>Start date for data ingestion (YYYY-MM-DD). Defaults to today.</summary>
    string? StartDate = null,
    /// <summary>End date for data ingestion (YYYY-MM-DD). Defaults to today.</summary>
    string? EndDate = null
);
