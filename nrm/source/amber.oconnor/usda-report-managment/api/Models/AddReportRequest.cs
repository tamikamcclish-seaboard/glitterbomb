namespace UsdaReportManagement.Api.Models;

public record AddReportRequest(
    string ReportName,
    string ReportProgram,
    string UsdaCategory,
    string SourceUrl,
    string? Description,
    string Frequency,
    DateOnly DataStartDate,
    /// <summary>Optional USDA report code (e.g., LM_CT150, LM_HG201). Auto-generated if not provided.</summary>
    string? SlugId = null
);
