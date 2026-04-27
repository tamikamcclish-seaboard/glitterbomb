namespace UsdaReportManagement.Api.Models;

public class UsdaReport
{
    public Guid ReportId { get; set; }
    public string ReportName { get; set; } = string.Empty;
    public string ReportProgram { get; set; } = string.Empty; // MPR | MARS
    public string UsdaCategory { get; set; } = string.Empty;
    public string SourceUrl { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Frequency { get; set; } = string.Empty;
    public DateOnly DataStartDate { get; set; }
    public string Status { get; set; } = "Active"; // Active | Inactive
    public DateTimeOffset AddedDate { get; set; }
    public string AddedByUpn { get; set; } = string.Empty;
    public string AddedByDisplayName { get; set; } = string.Empty;
    public string SlugId { get; set; } = string.Empty;
    public string SlugNumber { get; set; } = string.Empty;
    public string? BrowserUrl { get; set; }

    public ReportInactivation? Inactivation { get; set; }
}
